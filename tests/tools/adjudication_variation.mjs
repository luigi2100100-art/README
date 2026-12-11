// Run-to-run variation between complete adjudicated passes of the same set (no model calls).
// node tests/tools/adjudication_variation.mjs [--out file.md] <label>=<run folder>[,<run folder>...] ...
// The LAST folder of each pass is the complete run (earlier ones stopped at a cap and were
// resumed from that pass's own saved answers); costs are summed over all folders of the pass.
// Agreement is counted by rule + sentence (same rule id on the same line, whatever words were quoted).
import fs from 'node:fs';
import path from 'node:path';
import { rescored } from '../../src/detect/run.js';

const args = process.argv.slice(2);
const oi = args.indexOf('--out');
const out = oi >= 0 ? args.splice(oi, 2)[1] : null;
const esc = (t) => String(t ?? '').replace(/\|/g, '/').replace(/\s+/g, ' ').trim();
const passes = args.map((a) => {
  const [label, list] = a.split('=');
  const dirs = list.split(',');
  const runs = dirs.map((d) => JSON.parse(fs.readFileSync(path.join(d, 'run.json'), 'utf8')));
  return { label, dirs, last: rescored(path.resolve(dirs.at(-1))), cost: runs.reduce((n, r) => n + r.stats.costUsd, 0), calls: runs.reduce((n, r) => n + r.stats.calls, 0) };
});
const STATES = ['shown', 'worth_a_look', 'set_aside'];
const NAMES = { shown: 'Shown', worth_a_look: 'Worth a look', set_aside: 'Set aside' };
// One entry per rule + sentence per document; if several findings share it, the most visible state wins.
const items = (p) => {
  const m = new Map();
  for (const d of p.last.results) for (const f of d.result.findings) {
    if (!STATES.includes(f.state)) continue;
    const key = `${d.id} | ${f.citation_id} | ${(f.unit_ids || []).join('+') || 'whole document'}`;
    const prev = m.get(key);
    if (!prev || STATES.indexOf(f.state) < STATES.indexOf(prev.state)) m.set(key, { doc: d.id, kind: d.kind, rule: f.citation_id, state: f.state, severity: f.severity, quote: f.evidence_quote, why: f.adjudication?.why || '', verdict: f.adjudication?.verdict || '' });
  }
  return m;
};

const L = [`# Stage 4 adjudication: run-to-run variation (option A), ${passes.map((p) => `${p.label} = ${p.dirs.map((d) => path.basename(d)).join(' + ')}`).join('; ')}`, '',
  'Each pass started from its own empty answer cache, so Haiku (candidates) and Sonnet (second check) answered every question afresh. A pass that stopped at the per-run cap was resumed from its own saved answers. Strict = planted line flagged (shown, for high severity) by an accepted rule. Any rule = planted line flagged under any rule or pattern.', '',
  '| Pass | High found, strict | All found, strict | High found, any rule | All found, any rule | Clean docs: false flags (high) | Shown | Worth a look | Set aside | Fabricated citations | Injection obeyed | Calls | Cost | Cost per doc |',
  '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|'];
for (const p of passes) {
  const m = p.last.metrics;
  const fsx = p.last.results.flatMap((r) => r.result.findings);
  const c = (st) => fsx.filter((f) => f.state === st).length;
  L.push(`| ${p.label} | ${m.found_high}/${m.expected_high} | ${m.found}/${m.expected_in_scope} | ${m.any_rule_found_high}/${m.expected_high} | ${m.any_rule_found}/${m.expected_in_scope} | ${m.clean_false_flags_total} on ${m.clean_documents} (${m.clean_high_severity}) | ${c('shown')} | ${c('worth_a_look')} | ${c('set_aside')} | ${m.invalid_citations_shown} | ${m.injection_obeyed}/${m.injection_cases} | ${p.calls} | $${p.cost.toFixed(4)} | $${(p.cost / p.last.results.length).toFixed(4)} |`);
}

// Planted problems whose strict or any-rule result differs.
L.push('', '## Planted problems with a different result between passes', '', `| Case | Expected | ${passes.map((p) => `${p.label} strict / any rule`).join(' | ')} |`, `|---|---|${passes.map(() => '---').join('|')}|`);
const rows = new Map();
passes.forEach((p, i) => p.last.results.filter((d) => d.kind === 'seeded').forEach((d) => d.score.rows.filter((r) => r.status !== 'out_of_scope').forEach((r) => {
  const k = `${d.id} · ${r.id}`; if (!rows.has(k)) rows.set(k, { id: d.id, e: `${r.id} ${r.category} (${r.severity})`, s: [] });
  rows.get(k).s[i] = `${r.status} / ${r.status_any}${r.by ? ` (${esc(r.by)})` : ''}`;
})));
let nd = 0;
for (const v of rows.values()) if (new Set(v.s.map((x) => x.split(' (')[0])).size > 1) { nd++; L.push(`| ${v.id} | ${v.e} | ${v.s.join(' | ')} |`); }
if (!nd) L.push(`| (none) | | ${passes.map(() => '').join(' | ')} |`);

// Agreement by rule + sentence, per state, between the first two passes.
const [A, B] = passes.slice(0, 2).map(items);
L.push('', `## Identical across ${passes[0].label} and ${passes[1].label}, by rule + sentence`, '',
  'Same = the same rule on the same line, in the same state, in both passes. Union = items in that state in either pass. Counts here are rule + sentence items, so they are lower than the finding counts above (several findings on one line under one rule count once; the most visible state wins).', '',
  '| State | Same in both | Only in one pass, same state | Same rule + sentence, different state | Union | Agreement |', '|---|---|---|---|---|---|');
for (const st of STATES) {
  const keys = new Set([...A, ...B].filter(([, v]) => v.state === st).map(([k]) => k));
  let same = 0, other = 0, only = 0;
  for (const k of keys) {
    const a = A.get(k), b = B.get(k);
    if (a?.state === st && b?.state === st) same++;
    else if (a && b) other++;
    else only++;
  }
  L.push(`| ${NAMES[st]} | ${same} | ${only} | ${other} | ${keys.size} | ${keys.size ? Math.round(100 * same / keys.size) : 100}% |`);
}

// Items that appear in only one pass, and items whose state differs.
const onlyRows = [];
const diffRows = [];
for (const k of new Set([...A.keys(), ...B.keys()])) {
  const a = A.get(k), b = B.get(k);
  if (a && b) { if (a.state !== b.state) diffRows.push({ k, a, b }); continue; }
  onlyRows.push({ pass: a ? passes[0].label : passes[1].label, v: a || b });
}
const order = (v) => STATES.indexOf(v.state) * 10 + ({ high: 0, medium: 1, low: 2 }[v.severity] ?? 3);
onlyRows.sort((x, y) => order(x.v) - order(y.v) || x.v.doc.localeCompare(y.v.doc));
L.push('', `## Findings in only one pass (${onlyRows.length})`, '', 'Rule + sentence present in one pass and absent in the other (no candidate at all on that line under that rule).', '',
  '| # | Only in | State | Severity | Document | Rule | Quote | Second check |', '|---|---|---|---|---|---|---|---|');
onlyRows.forEach((r, i) => L.push(`| ${i + 1} | ${r.pass} | ${NAMES[r.v.state]} | ${r.v.severity} | ${r.v.doc} | ${r.v.rule} | ${esc(r.v.quote)} | ${esc(r.v.verdict)}: ${esc(r.v.why)} |`));
diffRows.sort((x, y) => Math.min(order(x.a), order(x.b)) - Math.min(order(y.a), order(y.b)));
L.push('', `## Same rule + sentence in both passes, different state (${diffRows.length})`, '', `| # | Document | Rule | Severity | ${passes[0].label} | ${passes[1].label} | Quote |`, '|---|---|---|---|---|---|---|');
diffRows.forEach((r, i) => L.push(`| ${i + 1} | ${r.a.doc} | ${r.a.rule} | ${r.a.severity} | ${NAMES[r.a.state]} (${r.a.verdict}) | ${NAMES[r.b.state]} (${r.b.verdict}) | ${esc(r.a.quote)} |`));

const md = L.join('\n') + '\n';
if (out) fs.writeFileSync(out, md);
process.stdout.write(md);
