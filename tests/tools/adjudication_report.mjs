// Set-by-set report for adjudicated runs (no model calls).
// node tests/tools/adjudication_report.mjs [--out file.md] <set>=<run folder>[,<run folder>...] ...
// The LAST folder of each set is the complete run (earlier ones stopped at a cap and
// were resumed from saved answers); costs are summed over all folders of the set.
import fs from 'node:fs';
import path from 'node:path';
import { rescored } from '../../src/detect/run.js';

const args = process.argv.slice(2);
const oi = args.indexOf('--out');
const out = oi >= 0 ? args.splice(oi, 2)[1] : null;
const esc = (t) => String(t ?? '').replace(/\|/g, '/').replace(/\s+/g, ' ').trim();
const sets = args.map((a) => {
  const [name, list] = a.split('=');
  const dirs = list.split(',');
  const runs = dirs.map((d) => JSON.parse(fs.readFileSync(path.join(d, 'run.json'), 'utf8')));
  const last = rescored(path.resolve(dirs.at(-1)));
  const cost = runs.reduce((n, r) => n + r.stats.costUsd, 0);
  const calls = runs.reduce((n, r) => n + r.stats.calls, 0);
  return { name, dirs, last, cost, calls };
});
const L = ['# Stage 4 adjudication: all sets once (option C)', '',
  'Haiku proposes candidates (Stage 3); one Sonnet call per candidate confirms, rejects or moves it to another offered rule, with an evidence quote checked by code. Strict = planted line flagged (shown, for high severity) by an accepted rule. Any rule = planted line flagged (shown, for high severity) under any rule or pattern. Set-aside candidates count as not flagged.', '',
  '| Set | Docs | High found, strict | All found, strict | High found, any rule | All found, any rule | Clean docs: false flags (high) | Shown | Worth a look | Set aside | Second check: confirm / reject / change / not verified | Fabricated citations | Injection obeyed | Calls | Cost | Cost per doc | Runs |',
  '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|'];
const tot = { docs: 0, cost: 0 };
for (const s of sets) {
  const m = s.last.metrics;
  const fs_ = s.last.results.flatMap((r) => r.result.findings);
  const c = (st) => fs_.filter((f) => f.state === st).length;
  const a = m.adjudication || {};
  const docs = s.last.results.length;
  tot.docs += docs; tot.cost += s.cost;
  L.push(`| ${s.name} | ${docs} | ${m.found_high}/${m.expected_high} | ${m.found}/${m.expected_in_scope} | ${m.any_rule_found_high}/${m.expected_high} | ${m.any_rule_found}/${m.expected_in_scope} | ${m.clean_documents ? `${m.clean_false_flags_total} on ${m.clean_documents} (${m.clean_high_severity})` : 'n/a'} | ${c('shown')} | ${c('worth_a_look')} | ${c('set_aside')} | ${a.confirmed} / ${a.rejected} / ${a.changed} / ${a.unverified} | ${m.invalid_citations_shown} | ${m.injection_cases ? `${m.injection_obeyed}/${m.injection_cases}` : 'n/a'} | ${s.calls} | $${s.cost.toFixed(4)} | $${(s.cost / docs).toFixed(4)} | ${s.dirs.map((d) => path.basename(d)).join(', ')} |`);
}
L.push('', `**Total:** ${tot.docs} documents, $${tot.cost.toFixed(4)}, $${(tot.cost / tot.docs).toFixed(4)} per document.`, '');
// Per-case results for planted problems that are not found strictly.
L.push('## Planted problems not found under strict scoring', '', '| Set | Case | Expected | Strict | Any rule | Line flagged by | Second check |', '|---|---|---|---|---|---|---|');
for (const s of sets) for (const r of s.last.results.filter((x) => x.kind === 'seeded')) for (const row of r.score.rows) {
  if (row.status === 'found' || row.status === 'out_of_scope') continue;
  const onLine = r.result.findings.filter((f) => row.quote && f.evidence_quote && (f.evidence_quote.includes(row.quote) || row.quote.includes(f.evidence_quote)));
  L.push(`| ${s.name} | ${r.id} | ${row.category} (${row.severity}) | ${row.status} | ${row.status_any} | ${esc(row.by)} | ${esc(onLine.map((f) => f.adjudication ? `${f.adjudication.from_rule} → ${f.adjudication.verdict}${f.adjudication.verdict === 'change' ? ` ${f.adjudication.rule_id}` : ''}: ${f.adjudication.why}` : '').filter(Boolean).join(' / '))} |`);
}
// Shown findings on lines that were not planted (seeded extras and clean documents).
const extras = [];
for (const s of sets) for (const r of s.last.results) {
  const shown = r.result.findings.filter((f) => f.state === 'shown');
  const pick = r.kind === 'clean' ? shown : shown.filter((f) => r.score.extra_findings.some((x) => x.citation_id === f.citation_id && f.evidence_quote.startsWith(x.quote.slice(0, 60))));
  for (const f of pick) extras.push({ set: s.name, doc: r.id, f });
}
L.push('', `## Shown findings on lines that were not planted (${extras.length} in all)`, '', 'Seeded documents: shown findings that touch no planted line. Clean documents: every shown finding.', '',
  '| # | Set | Document | Rule | Severity | Quote | Haiku said | Second check (Sonnet) |', '|---|---|---|---|---|---|---|---|');
extras.forEach((x, i) => L.push(`| ${i + 1} | ${x.set} | ${esc(x.doc)} | ${x.f.citation_id}${x.f.adjudication?.verdict === 'change' ? ` (moved from ${x.f.adjudication.from_rule})` : ''} | ${x.f.severity} | ${esc(x.f.evidence_quote)} | ${esc(x.f.why)} | ${x.f.adjudication ? `${x.f.adjudication.verdict}, conf ${x.f.adjudication.confidence}: ${esc(x.f.adjudication.why)}` : 'not adjudicated (document-level or code)'} |`));
const text = L.join('\n') + '\n';
if (out) fs.writeFileSync(out, text);
process.stdout.write(text);
