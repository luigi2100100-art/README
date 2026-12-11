// Cost estimate for Stage 4 adjudication from saved detection runs (no model calls).
// node tests/tools/adjudication_plan.mjs [--cache <dir>] <run folder> ...
// Builds the exact adjudication request for every candidate in each saved run and
// counts how many are new (not in the given cache) and their prompt size.
import fs from 'node:fs';
import path from 'node:path';
import { loadRulebook } from '../../src/rulebook.js';
import { createLLM, loadConfig } from '../../src/llm/provider.js';
import { candidateGroups, adjudicationRequest } from '../../src/detect/adjudicate.js';
import { loadDoc } from '../../src/detect/run.js';

const args = process.argv.slice(2);
const ci = args.indexOf('--cache');
const cacheDir = ci >= 0 ? args.splice(ci, 2)[1] : undefined;
const rb = loadRulebook();
const cfg = loadConfig();
const llm = createLLM({ env: { ...process.env, LLM_PROVIDER: process.env.LLM_PROVIDER || 'anthropic' }, cacheDir, send: async () => { throw new Error('no calls'); } });
const price = cfg.providers[llm.provider].pricing_per_million_usd[llm.models.adjudicate] || cfg.providers[llm.provider].pricing_per_million_usd;
let total = { docs: 0, candidates: 0, shown: 0, wal: 0, cached: 0, chars: 0 };
for (const dir of args) {
  const run = JSON.parse(fs.readFileSync(path.join(dir, 'run.json'), 'utf8'));
  for (const r of run.results) {
    const doc = loadDoc(r.file);
    const groups = candidateGroups(r.result);
    total.docs++;
    for (const g of groups) {
      const b = adjudicationRequest(doc, rb, g, r.channel);
      if (!b) continue;
      total.candidates++;
      if (g.findings.some((f) => f.state === 'shown')) total.shown++; else total.wal++;
      if (llm.isCached('adjudicate', b.req)) total.cached++;
      else total.chars += b.req.system.length + b.req.user.length + JSON.stringify(b.req.schema).length;
    }
  }
}
const calls = total.candidates - total.cached;
const inTok = total.chars / 3.5 + 300 * calls; // ~3.5 characters per token, plus per-call overhead
const outTok = 220 * calls;
const cost = (inTok * price.input + outTok * price.output) / 1e6;
console.log(JSON.stringify({ model: llm.models.adjudicate, ...total, new_calls: calls, est_input_tokens: Math.round(inTok), est_output_tokens: outTok,
  est_cost_usd: +cost.toFixed(4), est_cost_with_30pct_retries: +(cost * 1.3).toFixed(4), per_doc: +(cost * 1.3 / total.docs).toFixed(4) }));
