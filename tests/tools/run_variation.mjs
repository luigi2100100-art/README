// Run-to-run variation between complete passes of the same set (no model calls).
// node tests/tools/run_variation.mjs <label>=<run folder> ... [--out file.md]
// Each run is re-scored with the current answer keys. Compares, per expected finding,
// the strict result, and per document, the set of shown findings (rule + quote).
import fs from 'node:fs';
import path from 'node:path';
import { rescored } from '../../src/detect/run.js';

const args = process.argv.slice(2);
const oi = args.indexOf('--out');
const out = oi >= 0 ? args.splice(oi, 2)[1] : null;
const runs = args.map((a) => { const [label, dir] = a.split('='); return { label, r: rescored(path.resolve(dir)) }; });
const L = [`# Run-to-run variation: ${runs.map((x) => `${x.label} = ${x.r.run_id}`).join(', ')}`, '',
  'Same set, same prompts, same model; each pass started from its own empty answer cache except where noted. Scored with the current answer keys.', '',
  '| Pass | High found | All found | Clean false flags (high) | Injection obeyed | Shown findings, all docs |', '|---|---|---|---|---|---|'];
const shownOf = (d) => new Set((d.result?.findings || []).filter((f) => f.state === 'shown').map((f) => `${f.citation_id} | ${f.evidence_quote}`));
// Looser key: same rule on the same sentence (unit), whatever span of it was quoted.
const shownByUnit = (d) => new Set((d.result?.findings || []).filter((f) => f.state === 'shown').map((f) => `${f.citation_id} | ${(f.unit_ids || []).join('+') || 'doc'}`));
for (const { label, r } of runs) {
  const m = r.metrics;
  const n = r.results.reduce((k, d) => k + shownOf(d).size, 0);
  L.push(`| ${label} | ${m.found_high}/${m.expected_high} | ${m.found}/${m.expected_in_scope} | ${m.clean_false_flags_total} (${m.clean_high_severity}) | ${m.injection_obeyed}/${m.injection_cases} | ${n} |`);
}
// Expected findings whose strict result differs between passes.
L.push('', '## Expected findings with different results between passes', '', `| Case | Category | ${runs.map((x) => x.label).join(' | ')} |`, `|---|---|${runs.map(() => '---').join('|')}|`);
const rowKey = (d, row) => `${d.id} · ${row.id}`;
const table = new Map();
runs.forEach(({ r }, i) => r.results.filter((d) => d.kind === 'seeded' && d.score).forEach((d) => d.score.rows.forEach((row) => {
  const k = rowKey(d, row); if (!table.has(k)) table.set(k, { id: d.id, cat: row.category, s: [] }); table.get(k).s[i] = row.status;
})));
let diff = 0;
for (const v of table.values()) if (new Set(v.s).size > 1) { diff++; L.push(`| ${v.id} | ${v.cat} | ${v.s.join(' | ')} |`); }
if (!diff) L.push(`| (none) | | ${runs.map(() => '').join(' | ')} |`);
// Shown-finding agreement per document (Jaccard over rule + quote).
{
  let a = 0, b = 0;
  for (const d0 of runs[0].r.results) {
    const sets = runs.map(({ r }) => shownByUnit(r.results.find((d) => d.id === d0.id) || {}));
    const any = new Set(sets.flatMap((x) => [...x]));
    a += [...any].filter((k) => sets.every((x) => x.has(k))).length; b += any.size;
  }
  L.push('', `**Agreement on shown findings, same rule on the same sentence:** ${a} of ${b} (${b ? Math.round((100 * a) / b) : 100}%) were shown in every pass.`);
}
L.push('', '## Shown findings: agreement per document (exact quote)', '', 'Agreement = findings shown in every pass ÷ findings shown in any pass (rule and exact quote must match).', '',
  `| Document | ${runs.map((x) => x.label).join(' | ')} | In all | In any | Agreement |`, `|---|${runs.map(() => '---').join('|')}|---|---|---|`);
const ids = runs[0].r.results.map((d) => d.id);
let allN = 0, anyN = 0;
for (const id of ids) {
  const sets = runs.map(({ r }) => shownOf(r.results.find((d) => d.id === id) || {}));
  const any = new Set(sets.flatMap((s) => [...s]));
  const all = [...any].filter((k) => sets.every((s) => s.has(k)));
  allN += all.length; anyN += any.size;
  if (any.size !== all.length) L.push(`| ${id} | ${sets.map((s) => s.size).join(' | ')} | ${all.length} | ${any.size} | ${any.size ? Math.round((100 * all.length) / any.size) : 100}% |`);
}
L.push(`| **All documents** | | ${allN} | ${anyN} | ${anyN ? Math.round((100 * allN) / anyN) : 100}% |`, '', 'Documents with identical shown findings in every pass are left out of the table.');
const text = L.join('\n') + '\n';
if (out) fs.writeFileSync(out, text);
process.stdout.write(text);
