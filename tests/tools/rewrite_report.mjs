// Turn a rewrite-log.json into a readable results file: every card, every candidate, every check.
// node tests/tools/rewrite_report.mjs <rewrite-log.json> <out.md> "<title>"
import fs from 'node:fs';
const [logFile, out, title] = process.argv.slice(2);
const L = JSON.parse(fs.readFileSync(logFile, 'utf8'));
const o = [`# ${title}`, '', `Log: ${logFile}. Cost $${L.cost_usd.toFixed(4)}, ${L.stats.reduce((n, x) => n + x.calls, 0)} calls, ${L.stats.reduce((n, x) => n + x.cacheHits, 0)} cache hits.${L.stopped ? ` Stopped: ${L.stopped}` : ''}`, ''];
const got = L.entries.filter((e) => e.chosen).length;
o.push(`Cards with wording: ${got} of ${L.entries.length}.`, '');
for (const e of L.entries) {
  o.push(`## ${e.document} ${e.card} — ${e.primary_rule} (${e.kind}; ${e.element} on ${e.channel}${e.source_on_page ? '; source on the page' : ''})`, '', `Original: ${e.original}`, '');
  if (e.source) o.push(`Source text sent: ${e.source.replace(/\n/g, ' / ')}`, '');
  o.push(`Result: ${e.status}`, '');
  for (const c of e.candidates) {
    o.push(`- Candidate ${c.n}${c.n === e.chosen ? ' (chosen)' : ''}: ${c.text}`);
    for (const x of c.code_checks) if (x.ok !== null) o.push(`  - ${x.ok ? 'ok' : 'FAIL'} ${x.check}: ${x.said}`);
    if (c.claim_check) o.push(`  - New claim (Sonnet, decides): ${c.claim_check.ok ? 'pass' : 'FAIL'} — ${c.claim_check.said}`);
    if (c.claim_check_compare) o.push(`  - New claim (Haiku, comparison): ${c.claim_check_compare.ok ? 'pass' : 'FAIL'} — ${c.claim_check_compare.said}${c.claim_check && c.claim_check.ok !== c.claim_check_compare.ok ? ' **(differs from Sonnet)**' : ''}`);
    if (c.reaudit) o.push(`  - Re-audit: ${c.reaudit.ok ? 'pass' : 'FAIL'} — ${c.reaudit.said}`);
    if (c.voice) o.push(`  - Voice: ${c.voice.said}`);
  }
  o.push('');
}
fs.writeFileSync(out, o.join('\n') + '\n');
