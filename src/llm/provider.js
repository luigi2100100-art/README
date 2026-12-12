// The single module every model call goes through. Provider and model details
// come only from config/llm.json and the environment (LLM_PROVIDER + key).
//
//   const llm = createLLM();
//   const r = await llm.call('check', { system, user, schema });
//   if (r.ok) use(r.data) else markNeedsDecision(r.reason)
//
// Guarantees: schema-validated output only (provider JSON mode is a helper,
// our Ajv validation is the gate); up to N validation retries with the error
// fed back; rate limiting; transport retries with backoff; a disk cache keyed
// by input hash; per-run call and cost caps that stop the run.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import Anthropic from '@anthropic-ai/sdk';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const CONFIG_PATH = path.join(ROOT, 'config', 'llm.json');

export class LimitReached extends Error {
  constructor(kind, detail) { super(`Run stopped: ${kind}. ${detail}`); this.kind = kind; }
}
class TransportError extends Error {
  constructor(message, { status, retryAfterMs, retryable, dailyQuota } = {}) {
    super(message); this.status = status; this.retryAfterMs = retryAfterMs; this.retryable = retryable; this.dailyQuota = dailyQuota;
  }
}

export function loadConfig(p = CONFIG_PATH) { return JSON.parse(fs.readFileSync(p, 'utf8')); }

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const stable = (v) => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((key) => [key, x[key]])) : x));

/** Strip keywords providers often reject; our own validation still uses the full schema. */
export function providerSchema(schema, extra = [], { maxMinItems = Infinity } = {}) {
  const drop = new Set(['$id', '$schema', 'pattern', 'format', 'title', ...extra]);
  // Anthropic accepts minItems of 0 or 1 only: a larger value is sent as 1 (our own validation still requires the full count).
  const walk = (v) => (Array.isArray(v) ? v.map(walk) : v && typeof v === 'object'
    ? Object.fromEntries(Object.entries(v).filter(([k]) => !drop.has(k)).map(([k, x]) => [k, k === 'minItems' && typeof x === 'number' ? Math.min(x, maxMinItems) : walk(x)])) : v);
  return walk(schema);
}

export const ANTHROPIC_UNSUPPORTED = ['minimum', 'maximum', 'exclusiveMinimum', 'exclusiveMaximum', 'multipleOf', 'minLength', 'maxLength', 'maxItems'];

function parseJson(text) {
  const t = String(text ?? '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  return JSON.parse(t);
}

// ---------------------------------------------------------------- adapters
// Each returns { text, usage: { input, output } } or throws TransportError.

const ADAPTERS = {
  gemini: (p, fetchImpl) => async ({ model, task, system, user, schema, maxTokens }) => {
    const key = process.env[p.key_env];
    let res;
    try {
      res = await fetchImpl(p.endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': key, 'Api-Revision': p.api_revision },
        body: JSON.stringify({
          model, system_instruction: system, input: user, store: false,
          response_format: { type: 'text', mime_type: 'application/json', schema: providerSchema(schema) },
          generation_config: { thinking_level: p.thinking_level?.[task] || 'low', max_output_tokens: maxTokens },
        }),
      });
    } catch (e) { throw new TransportError(`network error: ${e.message}`, { retryable: true }); }
    const body = await res.text();
    if (!res.ok) {
      const ra = res.headers.get('retry-after');
      const delay = /"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/.exec(body)?.[1];
      throw new TransportError(`HTTP ${res.status}: ${body.slice(0, 300)}`, {
        status: res.status,
        retryable: res.status === 429 || res.status >= 500,
        retryAfterMs: ra ? Number(ra) * 1000 : delay ? Number(delay) * 1000 : undefined,
        dailyQuota: res.status === 429 && /per ?day|PerDay|daily/i.test(body),
      });
    }
    const data = JSON.parse(body);
    const outputs = (data.steps || []).filter((s) => s.type === 'model_output');
    const last = outputs[outputs.length - 1];
    const text = (last?.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('');
    const u = data.usage || {};
    return { text, usage: { input: u.total_input_tokens || 0, output: (u.total_output_tokens || 0) + (u.total_thought_tokens || 0) } };
  },

  anthropic: (p) => {
    let client;
    return async ({ model, task, system, user, schema, maxTokens }) => {
      client ||= new Anthropic({ apiKey: process.env[p.key_env], maxRetries: 0 });
      let msg;
      try {
        msg = await client.messages.create({
          model, max_tokens: maxTokens, system,
          messages: [{ role: 'user', content: user }],
          // Claude's structured output rejects numeric and length limits; our Ajv check still enforces them.
          output_config: { format: { type: 'json_schema', schema: providerSchema(schema, ANTHROPIC_UNSUPPORTED, { maxMinItems: 1 }) }, effort: p.effort?.[task] || 'low' },
        });
      } catch (e) {
        if (e instanceof Anthropic.RateLimitError) {
          const ra = e.headers?.get?.('retry-after');
          throw new TransportError(`rate limited: ${e.message}`, { status: 429, retryable: Boolean(ra), retryAfterMs: ra ? Number(ra) * 1000 : undefined, dailyQuota: !ra });
        }
        if (e instanceof Anthropic.APIError && e.status >= 500) throw new TransportError(`server error ${e.status}`, { status: e.status, retryable: true });
        if (e instanceof Anthropic.APIConnectionError) throw new TransportError(`network error: ${e.message}`, { retryable: true });
        if (e instanceof Anthropic.APIError) throw new TransportError(`API error ${e.status}: ${e.message}`, { status: e.status, retryable: false });
        throw e;
      }
      if (msg.stop_reason === 'refusal') throw new TransportError('model declined the request', { retryable: false });
      const text = msg.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
      return { text, usage: { input: msg.usage?.input_tokens || 0, output: msg.usage?.output_tokens || 0 } };
    };
  },
};

/**
 * Create the model client for one run.
 * options: env, config, send (inject a fake adapter for tests), sleep, now, cacheDir, fetchImpl,
 *   useModelOf: e.g. { check: 'rewrite' } runs the check task on the model configured for
 *   rewrites (for a one-off comparison; model names still come only from config/llm.json).
 */
export function createLLM(options = {}) {
  const env = options.env || process.env;
  const base = options.config || loadConfig();
  // maxCostUsd lowers the per-run cost cap for one run (an owner's budget); it can never raise it.
  const config = options.maxCostUsd == null ? base : { ...base, limits: { ...base.limits, max_cost_usd_per_run: Math.min(base.limits.max_cost_usd_per_run, Number(options.maxCostUsd)) } };
  const provider = (env.LLM_PROVIDER || config.default_provider || '').toLowerCase();
  const p = config.providers[provider];
  if (!p) throw new Error(`Unknown LLM_PROVIDER "${provider}". Use one of: ${Object.keys(config.providers).join(', ')}.`);
  if (!options.send && !env[p.key_env]) throw new Error(`${p.key_env} is not set. Add the ${p.label} key as described in "Switching providers" (CLAUDE.md).`);
  const models = { ...p.models };
  for (const [task, role] of Object.entries(options.useModelOf || {})) {
    if (!p.models[task] || !p.models[role]) throw new Error(`useModelOf: unknown task "${task}" or role "${role}"`);
    models[task] = p.models[role];
  }
  const send = options.send || ADAPTERS[provider](p, options.fetchImpl || fetch);
  const sleep = options.sleep || ((ms) => new Promise((r) => setTimeout(r, ms)));
  const now = options.now || (() => Date.now());
  const cacheDir = options.cacheDir === null ? null : path.resolve(ROOT, options.cacheDir || config.cache_dir);
  const ajv = new Ajv({ allErrors: true, strict: false });
  const compiled = new Map();
  const minInterval = 60000 / (p.rate_limit?.requests_per_minute || 10);
  let lastCall = 0;
  const stats = { calls: 0, cacheHits: 0, validationRetries: 0, transportRetries: 0, failedValidation: 0, inputTokens: 0, outputTokens: 0, costUsd: 0 };

  // Pricing is either one flat { input, output } for the provider, or keyed by model name.
  const priceFor = (model) => {
    const pr = p.pricing_per_million_usd || {};
    if (typeof pr.input === 'number') return pr;
    if (!pr[model]) throw new Error(`No price for model "${model}" in config/llm.json (providers.${provider}.pricing_per_million_usd).`);
    return pr[model];
  };
  for (const m of Object.values(p.models)) priceFor(m);
  const costOf = (u, model) => { const pr = priceFor(model); return (u.input * pr.input + u.output * pr.output) / 1e6; };

  async function network(req) {
    if (stats.calls >= config.limits.max_calls_per_run) {
      throw new LimitReached('call cap reached', `The run used ${stats.calls} model calls (cap ${config.limits.max_calls_per_run}). Cached results are kept; run again to continue.`);
    }
    if (stats.costUsd >= config.limits.max_cost_usd_per_run) {
      throw new LimitReached('cost cap reached', `Estimated cost $${stats.costUsd.toFixed(4)} (cap $${config.limits.max_cost_usd_per_run}).`);
    }
    for (let attempt = 0; ; attempt++) {
      const wait = lastCall + minInterval - now();
      if (wait > 0) await sleep(wait);
      lastCall = now();
      stats.calls++;
      try {
        const out = await send(req);
        stats.inputTokens += out.usage.input; stats.outputTokens += out.usage.output; stats.costUsd += costOf(out.usage, req.model);
        return out;
      } catch (e) {
        if (!(e instanceof TransportError)) throw e;
        if (e.dailyQuota) throw new LimitReached('provider quota reached', `${p.label} reported a quota limit (${e.message.slice(0, 300)}). Cached results are kept; run again after the quota resets.`);
        if (e.retryable && attempt >= config.transport_retries) {
          throw new LimitReached('provider unavailable', `${p.label} kept failing (${e.message.slice(0, 160)}) after ${attempt + 1} attempts. Cached results are kept; run again later.`);
        }
        if (!e.retryable) throw e;
        stats.transportRetries++;
        const backoff = e.retryAfterMs ?? Math.min(60000, 2000 * 2 ** attempt) + Math.floor(Math.random() * 500);
        await sleep(backoff);
      }
    }
  }

  function cacheFileFor(task, { system, user, schema, cacheTag = '' }) {
    if (!cacheDir) return null;
    const base = { provider, model: models[task], task, system, user, schema, temperature: config.temperature[task],
      thinking: p.thinking_level?.[task] ?? p.effort?.[task] ?? null, cacheTag };
    return path.join(cacheDir, `${sha(stable(base))}.json`);
  }
  const isCached = (task, req) => { const f = cacheFileFor(task, req); return Boolean(f && fs.existsSync(f)); };

  /**
   * One model call returning schema-valid JSON, or { ok:false } (caller marks
   * the item "Needs decision"). Never returns unvalidated output.
   */
  async function call(task, { system, user, schema, cacheTag = '' }) {
    if (!['check', 'rewrite', 'adjudicate', 'verify'].includes(task)) throw new Error(`unknown task ${task}`);
    const model = models[task];
    const key = stable({ schema });
    if (!compiled.has(key)) compiled.set(key, ajv.compile(schema));
    const validate = compiled.get(key);
    const cacheFile = cacheFileFor(task, { system, user, schema, cacheTag });
    if (cacheFile && fs.existsSync(cacheFile)) {
      const hit = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
      if (validate(hit.data)) { stats.cacheHits++; return { ok: true, data: hit.data, cached: true, model, attempts: 0 }; }
    }
    let prompt = user;
    let lastError = '';
    for (let attempt = 0; attempt <= config.validation_retries; attempt++) {
      if (attempt > 0) {
        stats.validationRetries++;
        prompt = `${user}\n\nYour previous answer was rejected by the validator: ${lastError}\nReturn only JSON that matches the schema exactly.`;
      }
      const out = await network({ model, task, system, user: prompt, schema, maxTokens: config.max_output_tokens[task] });
      let data;
      try { data = parseJson(out.text); } catch (e) { lastError = `not valid JSON (${e.message})`; continue; }
      if (!validate(data)) { lastError = ajv.errorsText(validate.errors, { separator: '; ' }).slice(0, 600); continue; }
      if (cacheFile) {
        fs.mkdirSync(cacheDir, { recursive: true });
        fs.writeFileSync(cacheFile, JSON.stringify({ provider, model, task, data }, null, 1) + '\n');
      }
      return { ok: true, data, cached: false, model, attempts: attempt + 1 };
    }
    stats.failedValidation++;
    return { ok: false, reason: `output failed validation ${config.validation_retries + 1} times: ${lastError}`, model };
  }

  function metadata() {
    return {
      provider, provider_label: p.label, models: { ...models },
      temperature_configured: config.temperature, temperature_sent: p.supports_temperature ? config.temperature : null,
      temperature_note: p.temperature_note, reasoning_setting: p.thinking_level || p.effort || null,
      limits: config.limits, validation_retries: config.validation_retries,
    };
  }

  return { provider, label: p.label, notice: p.run_notice, models: { ...models }, call, isCached, stats, metadata, config };
}
