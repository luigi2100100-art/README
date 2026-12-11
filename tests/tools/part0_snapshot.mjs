// Snapshot of cards, severities and states from saved runs, with the code as it is now (no model calls).
// node tests/tools/part0_snapshot.mjs <out.json> <label>=<run folder> ...
// Used to compare before and after a code change on exactly the same saved model answers.
import fs from 'node:fs';
import path from 'node:path';
import { rescored, loadDoc } from '../../src/detect/run.js';
import { reportRuns } from '../../src/report/run.js';

const [outFile, ...specs] = process.argv.slice(2);
const snap = {};
for (const spec of specs) {
  const [label, dir] = spec.split('=');
  const r = rescored(path.resolve(dir));
  const reports = new Map(reportRuns([path.resolve(dir)], { outRoot: null, at: '2026-12-11T00:00:00Z' }).map((x) => [x.id, x.report]));
  const docs = {};
  for (const d of r.results) {
    const rep = reports.get(d.id);
    const doc = loadDoc(d.file);
    const findings = d.result.findings;
    // Planted serious problems: the most severe shown finding on the planted quote.
    const planted = (d.score?.rows || []).filter((row) => row.severity === 'high' && row.status !== 'out_of_scope').map((row) => {
      const at = row.quote ? doc.canonicalText.indexOf(row.quote) : -1;
      const on = at < 0 ? [] : findings.filter((f) => f.state === 'shown' && f.offset !== null && f.offset < at + row.quote.length && f.offset + f.length > at);
      const sev = on.some((f) => f.severity === 'high') ? 'high' : on.some((f) => f.severity === 'medium') ? 'medium' : on.length ? 'low' : 'none';
      return { id: row.id, status: row.status, status_any: row.status_any, shown_severity: sev, rules: [...new Set(on.map((f) => `${f.citation_id}:${f.severity}`))] };
    });
    docs[d.id] = {
      kind: d.kind, words: rep.counts.words, cards: rep.decisions.length,
      card_list: rep.decisions.map((c) => ({ severity: c.severity, primary: c.primary_rule || c.rule_ids[0], rules: c.rule_ids, lines: c.lines.length, quote: c.lines[0]?.quote || '', notes: (c.contradicting_lines || []).length })),
      states: Object.fromEntries(['shown', 'worth_a_look', 'set_aside'].map((s) => [s, findings.filter((f) => f.state === s).length])),
      sub01: findings.filter((f) => f.citation_id === 'FTC-SUB-01').map((f) => ({ severity: f.severity, state: f.state, quote: f.evidence_quote })),
      planted,
    };
  }
  snap[label] = { run: path.basename(dir), metrics: { found_high: r.metrics.found_high, expected_high: r.metrics.expected_high, found: r.metrics.found, expected: r.metrics.expected_in_scope, any_high: r.metrics.any_rule_found_high, any: r.metrics.any_rule_found, clean_flags: r.metrics.clean_false_flags_total, clean_high: r.metrics.clean_high_severity }, docs };
}
fs.writeFileSync(outFile, JSON.stringify(snap, null, 1));
console.log(`Wrote ${outFile}: ${Object.keys(snap).join(', ')}`);
