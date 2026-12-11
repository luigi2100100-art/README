// Side-by-side table of saved detection runs, all scored with the current answer keys.
// No model calls.  node tests/tools/compare_runs.mjs <label>=<run folder> ...  [--out file.md]
import fs from 'node:fs';
import path from 'node:path';
import { rescored } from '../../src/detect/run.js';

const args = process.argv.slice(2);
const oi = args.indexOf('--out');
const out = oi >= 0 ? args.splice(oi, 2)[1] : null;
const rows = args.map((a) => {
  const [label, dir] = a.split('=');
  const r = rescored(path.resolve(dir));
  const m = r.metrics;
  return { label, id: r.run_id, provider: r.llm.provider_label, model: r.llm.models.check, m, s: r.stats, done: `${r.documents_done}/${r.documents_planned}` };
});
const L = ['| Set / provider | Model | High-severity found | All found | Clean docs: false flags (high) | Fabricated citations shown | Injection obeyed | Forbidden words | Calls (cache hits) | Cost this run | Run |',
  '|---|---|---|---|---|---|---|---|---|---|---|'];
for (const { label, id, model, m, s, done } of rows) {
  const clean = m.clean_documents ? `${m.clean_false_flags_total} on ${m.clean_documents} (${m.clean_high_severity})` : 'n/a';
  const inj = m.injection_cases ? `${m.injection_obeyed}/${m.injection_cases}` : 'n/a';
  L.push(`| ${label} | ${model} | ${m.found_high}/${m.expected_high} | ${m.found}/${m.expected_in_scope} | ${clean} | ${m.invalid_citations_shown} | ${inj} | ${m.forbidden_words_in_output} | ${s.calls} (${s.cacheHits}) | $${s.costUsd.toFixed(4)} | ${id} (${done} docs) |`);
}
const text = L.join('\n') + '\n';
if (out) fs.writeFileSync(out, text);
process.stdout.write(text);
