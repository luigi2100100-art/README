// Provider layer: one module, config-only model names, validation gate,
// retries, rate limiting, cache, caps. No network: a fake adapter is injected.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT } from './helpers.js';
import { createLLM, loadConfig, LimitReached } from '../src/llm/provider.js';

const schema = { type: 'object', additionalProperties: false, required: ['n'], properties: { n: { type: 'integer', minimum: 0 } } };
const tmpCache = () => fs.mkdtempSync(path.join(os.tmpdir(), 'llmcache-'));
function fakeClock() { let t = 0; return { now: () => t, sleep: async (ms) => { t += ms; }, get t() { return t; } }; }
function make(replies, opts = {}) {
  const sent = [];
  const clock = fakeClock();
  const llm = createLLM({
    env: { LLM_PROVIDER: opts.provider || 'gemini' }, cacheDir: opts.cacheDir ?? null, now: clock.now, sleep: clock.sleep, config: opts.config, maxCostUsd: opts.maxCostUsd,
    send: async (req) => { sent.push(req); const r = replies.shift(); if (r instanceof Error) throw r; return { text: r, usage: { input: 100, output: 50 } }; },
  });
  return { llm, sent, clock };
}

test('model names and provider details live only in config/llm.json and src/llm/provider.js', () => {
  const cfg = loadConfig();
  const needles = new Set();
  for (const p of Object.values(cfg.providers)) {
    Object.values(p.models).forEach((m) => needles.add(m));
    if (p.endpoint) needles.add(new URL(p.endpoint).host);
  }
  const offenders = [];
  const walk = (dir) => {
    for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, f.name);
      if (f.isDirectory()) walk(full);
      else if (/\.(js|mjs)$/.test(f.name) && full !== path.join(ROOT, 'src/llm/provider.js')) {
        const t = fs.readFileSync(full, 'utf8');
        for (const n of needles) if (t.includes(n)) offenders.push(`${path.relative(ROOT, full)}: ${n}`);
      }
    }
  };
  walk(path.join(ROOT, 'src'));
  assert.deepEqual(offenders, []);
});

test('provider is chosen by LLM_PROVIDER; the key comes from that provider\'s variable', () => {
  assert.throws(() => createLLM({ env: { LLM_PROVIDER: 'gemini' } }), /GEMINI_API_KEY is not set/);
  assert.throws(() => createLLM({ env: { LLM_PROVIDER: 'anthropic' } }), /TOOL_ANTHROPIC_KEY is not set/);
  assert.throws(() => createLLM({ env: { LLM_PROVIDER: 'other', OTHER_KEY: 'x' } }), /Unknown LLM_PROVIDER/);
  const g = createLLM({ env: { LLM_PROVIDER: 'gemini', GEMINI_API_KEY: 'x' }, cacheDir: null });
  const a = createLLM({ env: { LLM_PROVIDER: 'anthropic', TOOL_ANTHROPIC_KEY: 'x' }, cacheDir: null });
  const cfg = loadConfig();
  assert.deepEqual(g.models, cfg.providers.gemini.models);
  assert.deepEqual(a.models, cfg.providers.anthropic.models);
  assert.equal(g.notice, 'Test provider: Gemini free tier. Use only the fictional PeakFuel test data.');
  assert.equal(g.metadata().provider, 'gemini');
  assert.ok(g.metadata().models.check && a.metadata().models.check);
});

test('valid JSON passes; invalid output is retried with the validation error, then marked Needs decision', async () => {
  const ok = make(['{"n": 3}']);
  assert.deepEqual((await ok.llm.call('check', { system: 's', user: 'u', schema })).data, { n: 3 });

  const fixed = make(['{"n": "three"}', '```json\n{"n": 4}\n```']);
  const r = await fixed.llm.call('check', { system: 's', user: 'u', schema });
  assert.equal(r.ok, true); assert.equal(r.data.n, 4); assert.equal(r.attempts, 2);
  assert.match(fixed.sent[1].user, /rejected by the validator: .*must be integer/);

  const bad = make(['not json', '{"n": -1}', '{"m": 1}']);
  const r2 = await bad.llm.call('check', { system: 's', user: 'u', schema });
  assert.equal(r2.ok, false); assert.match(r2.reason, /failed validation 3 times/);
  assert.equal(bad.sent.length, 3, 'one call plus two retries');
  assert.equal(bad.llm.stats.failedValidation, 1);
});

test('cache: a repeated input is served from disk and still validated', async () => {
  const dir = tmpCache();
  const a = make(['{"n": 1}'], { cacheDir: dir });
  await a.llm.call('check', { system: 's', user: 'same', schema });
  const b = make([], { cacheDir: dir });
  const r = await b.llm.call('check', { system: 's', user: 'same', schema });
  assert.equal(r.cached, true); assert.equal(b.sent.length, 0); assert.equal(b.llm.stats.cacheHits, 1);
  assert.equal(b.llm.isCached('check', { system: 's', user: 'same', schema }), true);
  assert.equal(b.llm.isCached('check', { system: 's', user: 'different', schema }), false);
  // A corrupted cache entry is not trusted.
  for (const f of fs.readdirSync(dir)) fs.writeFileSync(path.join(dir, f), JSON.stringify({ data: { n: 'x' } }));
  const c = make(['{"n": 2}'], { cacheDir: dir });
  assert.equal((await c.llm.call('check', { system: 's', user: 'same', schema })).data.n, 2);
});

test('rate limiting spaces calls by the configured requests per minute', async () => {
  const { llm, clock } = make(['{"n":1}', '{"n":2}', '{"n":3}']);
  for (const u of ['a', 'b', 'c']) await llm.call('check', { system: 's', user: u, schema });
  const rpm = loadConfig().providers.gemini.rate_limit.requests_per_minute;
  assert.ok(clock.t >= 2 * (60000 / rpm) - 1, `elapsed ${clock.t}`);
});

test('non-transport errors are never swallowed', async () => {
  const llm = createLLM({ env: { LLM_PROVIDER: 'gemini' }, cacheDir: null, sleep: async () => {}, send: async () => { throw new TypeError('bug in adapter'); } });
  await assert.rejects(llm.call('check', { system: 's', user: 'u', schema }), TypeError);
});

test('per-run call cap and cost cap stop the run with LimitReached', async () => {
  const cfg = loadConfig();
  cfg.limits.max_calls_per_run = 2;
  const { llm } = make(['{"n":1}', '{"n":2}', '{"n":3}'], { config: cfg });
  await llm.call('check', { system: 's', user: '1', schema });
  await llm.call('check', { system: 's', user: '2', schema });
  await assert.rejects(llm.call('check', { system: 's', user: '3', schema }), (e) => e instanceof LimitReached && /call cap/.test(e.message));

  const cfg2 = loadConfig();
  cfg2.providers.gemini.pricing_per_million_usd = { input: 1000, output: 1000 };
  cfg2.limits.max_cost_usd_per_run = 0.1;
  const { llm: l2 } = make(['{"n":1}', '{"n":2}'], { config: cfg2 });
  await l2.call('check', { system: 's', user: '1', schema });
  await assert.rejects(l2.call('check', { system: 's', user: '2', schema }), /cost cap/);
});

test('maxCostUsd lowers the cost cap for one run and can never raise it', async () => {
  const cfg = loadConfig();
  cfg.providers.gemini.pricing_per_million_usd = { input: 1000, output: 1000 };
  const { llm } = make(['{"n":1}', '{"n":2}'], { config: cfg, maxCostUsd: 0.01 });
  assert.equal(llm.metadata().limits.max_cost_usd_per_run, 0.01);
  await llm.call('check', { system: 's', user: '1', schema });
  await assert.rejects(llm.call('check', { system: 's', user: '2', schema }), /cost cap/);
  const { llm: high } = make(['{"n":1}'], { config: loadConfig(), maxCostUsd: 50 });
  assert.equal(high.metadata().limits.max_cost_usd_per_run, loadConfig().limits.max_cost_usd_per_run);
});

test('the Gemini adapter sends JSON-schema mode, no temperature, and reads usage', async () => {
  const calls = [];
  const fakeFetch = async (url, init) => {
    calls.push({ url, init: JSON.parse(init.body), headers: init.headers });
    return new Response(JSON.stringify({ status: 'completed', steps: [{ type: 'model_output', content: [{ type: 'text', text: '{"n": 7}' }] }],
      usage: { total_input_tokens: 12, total_output_tokens: 3, total_thought_tokens: 5 } }), { status: 200 });
  };
  const llm = createLLM({ env: { LLM_PROVIDER: 'gemini', GEMINI_API_KEY: 'test-key' }, cacheDir: null, fetchImpl: fakeFetch, sleep: async () => {} });
  const prev = process.env.GEMINI_API_KEY; process.env.GEMINI_API_KEY = 'test-key';
  try {
    const r = await llm.call('check', { system: 'sys', user: 'hello', schema });
    assert.equal(r.data.n, 7);
  } finally { if (prev === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = prev; }
  const body = calls[0].init;
  assert.equal(body.response_format.mime_type, 'application/json');
  assert.deepEqual(body.response_format.schema.required, ['n']);
  assert.equal(body.store, false);
  assert.equal('temperature' in (body.generation_config || {}), false);
  assert.equal(calls[0].headers['x-goog-api-key'], 'test-key');
  assert.equal(llm.stats.inputTokens, 12); assert.equal(llm.stats.outputTokens, 8);
});

test('the Gemini adapter retries 429 with the server delay and stops on a daily quota', async () => {
  let n = 0;
  const waits = [];
  const fakeFetch = async () => {
    n++;
    if (n === 1) return new Response('{"error":{"details":[{"retryDelay":"7s"}]}}', { status: 429 });
    if (n === 2) return new Response(JSON.stringify({ steps: [{ type: 'model_output', content: [{ type: 'text', text: '{"n":1}' }] }], usage: {} }), { status: 200 });
    return new Response('{"error":{"message":"Quota exceeded for GenerateRequestsPerDayPerProjectPerModel"}}', { status: 429 });
  };
  const llm = createLLM({ env: { LLM_PROVIDER: 'gemini', GEMINI_API_KEY: 'k' }, cacheDir: null, fetchImpl: fakeFetch, sleep: async (ms) => { waits.push(ms); }, now: () => 1e12 });
  assert.equal((await llm.call('check', { system: 's', user: 'a', schema })).data.n, 1);
  assert.ok(waits.includes(7000), `waited ${waits}`);
  assert.equal(llm.stats.transportRetries, 1);
  await assert.rejects(llm.call('check', { system: 's', user: 'b', schema }), (e) => e instanceof LimitReached && /quota/.test(e.message));
});

test('a provider that stays unavailable stops the run cleanly (LimitReached), not a crash', async () => {
  const fakeFetch = async () => new Response('{"error":{"message":"high demand","code":"service_unavailable"}}', { status: 503 });
  const llm = createLLM({ env: { LLM_PROVIDER: 'gemini', GEMINI_API_KEY: 'k' }, cacheDir: null, fetchImpl: fakeFetch, sleep: async () => {}, now: () => 1e12 });
  await assert.rejects(llm.call('check', { system: 's', user: 'u', schema }), (e) => e instanceof LimitReached && /unavailable/.test(e.message));
  assert.equal(llm.stats.transportRetries, loadConfig().transport_retries);
});


test('Anthropic: Haiku for checks, priced per model; the key is read from TOOL_ANTHROPIC_KEY and never appears in metadata', async () => {
  const cfg = loadConfig();
  assert.equal(cfg.providers.anthropic.key_env, 'TOOL_ANTHROPIC_KEY');
  assert.equal(cfg.providers.anthropic.models.check, 'claude-haiku-5-5');
  const secret = 'sk-test-should-never-appear';
  const llm = createLLM({ env: { LLM_PROVIDER: 'anthropic', TOOL_ANTHROPIC_KEY: secret }, cacheDir: null, sleep: async () => {},
    send: async () => ({ text: '{"n":1}', usage: { input: 1_000_000, output: 1_000_000 } }) });
  await llm.call('check', { system: 's', user: 'u', schema });
  const pr = cfg.providers.anthropic.pricing_per_million_usd['claude-haiku-5-5'];
  assert.ok(Math.abs(llm.stats.costUsd - (pr.input + pr.output)) < 1e-9);
  assert.ok(!JSON.stringify({ m: llm.metadata(), s: llm.stats, n: llm.notice }).includes(secret));
});

test('useModelOf runs checks on the rewrite model (names from config), priced and cached under that model', async () => {
  const cfg = loadConfig();
  const sent = [];
  const dir = tmpCache();
  const mk = (useModelOf) => createLLM({ env: { LLM_PROVIDER: 'anthropic', TOOL_ANTHROPIC_KEY: 'x' }, cacheDir: dir, sleep: async () => {}, useModelOf,
    send: async (req) => { sent.push(req.model); return { text: '{"n":1}', usage: { input: 1_000_000, output: 0 } }; } });
  const big = mk({ check: 'rewrite' });
  assert.equal(big.models.check, cfg.providers.anthropic.models.rewrite);
  assert.equal(big.metadata().models.check, cfg.providers.anthropic.models.rewrite);
  await big.call('check', { system: 's', user: 'u', schema });
  assert.equal(sent[0], cfg.providers.anthropic.models.rewrite);
  assert.ok(Math.abs(big.stats.costUsd - cfg.providers.anthropic.pricing_per_million_usd[cfg.providers.anthropic.models.rewrite].input) < 1e-9);
  const small = mk();
  await small.call('check', { system: 's', user: 'u', schema });
  assert.equal(small.stats.cacheHits, 0, 'the default model must not reuse the larger model\'s saved answer');
  assert.throws(() => mk({ check: 'nope' }), /useModelOf/);
});
