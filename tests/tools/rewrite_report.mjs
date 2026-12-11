// Turn a rewrite-log.json into a readable results file: every card, every candidate, every check.
// node tests/tools/rewrite_report.mjs <rewrite-log.json> <out.md> "<title>"
import fs from 'node:fs';
const [logFile, out, title] = process.argv.slice(2);
const L = JSON.parse(fs.readFileSync(logFile, 'utf8'));
const o = [`# ${title}`, '', `Log: ${logFile}. Cost $${L.cost_usd.toFixed(4)}, ${L.stats.reduce((n, x) => n + x.calls, 0)} calls, ${L.stats.reduce((n, x) => n + x.cacheHits, 0)} cache hits.${L.stopped ? ` Stopped: ${L.stopped}` : ''}`, ''];
const got = L.entries.filter((e) => e.chosen).length;
const cc = L.entries.flatMap((e) => e.candidates.filter((c) => c.claim_check?.runs));
o.push(`Cards with wording: ${got} of ${L.entries.length}.`, '');
if (cc.length) o.push(`Sonnet new-claim check: ${cc.length} candidates checked twice; the two runs disagreed on ${cc.filter((c) => !c.claim_check.agree).length}. Haiku differed from the Sonnet decision on ${cc.filter((c) => c.claim_check_compare && c.claim_check_compare.ok !== c.claim_check.ok).length}.`, '');
o.push('Calls by model: ' + L.stats.map((x) => `${x.models.verify === x.models.check ? 'comparison client (Haiku verify)' : 'main client'}: ${x.calls} fresh calls, ${x.cacheHits} cache hits, $${x.costUsd.toFixed(4)}, ${x.validationRetries} format retries`).join('; '), '');
for (const e of L.entries) {
  o.push(`## ${e.document} ${e.card} — ${e.primary_rule} (${e.kind}; ${e.element} on ${e.channel}${e.source_on_page ? '; source on the page' : ''})`, '', `Original: ${e.original}`, '');
  if (e.source) o.push(`Source text sent: ${e.source.replace(/\n/g, ' / ')}`, '');
  o.push(`Result: ${e.status}`, '');
  for (const c of e.candidates) {
    o.push(`- Candidate ${c.n}${c.n === e.chosen ? ' (chosen)' : ''}: ${c.text}`);
    for (const x of c.code_checks) if (x.ok !== null) o.push(`  - ${x.ok ? 'ok' : 'FAIL'} ${x.check}: ${x.said}`);
    if (c.claim_check?.runs) {
      c.claim_check.runs.forEach((r, k) => o.push(`  - New claim, Sonnet run ${k + 1}: ${r.ok ? 'pass' : 'FAIL'} — ${r.said}`));
      o.push(`  - New claim decision: ${c.claim_check.ok ? 'pass' : 'FAIL'}${c.claim_check.agree ? ' (both runs agree)' : ' (**the two runs disagree**)'}`);
    } else if (c.claim_check) o.push(`  - New claim (Sonnet, decides): ${c.claim_check.ok ? 'pass' : 'FAIL'} — ${c.claim_check.said}`);
    if (c.claim_check_compare) o.push(`  - New claim (Haiku, log only): ${c.claim_check_compare.ok ? 'pass' : 'FAIL'} — ${c.claim_check_compare.said}${c.claim_check && c.claim_check.ok !== c.claim_check_compare.ok ? ' **(differs from the Sonnet decision)**' : ''}`);
    if (c.reaudit) o.push(`  - Re-audit: ${c.reaudit.ok ? 'pass' : 'FAIL'} — ${c.reaudit.said}`);
    if (c.voice) o.push(`  - Voice: ${c.voice.said}`);
  }
  o.push('');
}
fs.writeFileSync(out, o.join('\n') + '\n');
