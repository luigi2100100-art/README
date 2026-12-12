// Step 7 over saved detection runs: fix planning + verification + report + audit log per document. No model calls.
import fs from 'node:fs';
import path from 'node:path';
import { loadRulebook, requiredStatements } from '../rulebook.js';
import { loadDoc, productFacts, testSetItems } from '../detect/run.js';
import { restate } from '../detect/adjudicate.js';
import { fixDocument, runTimestamp } from '../fix/index.js';
import { buildReport, auditCsv } from './build.js';
import { reportHtml } from './html.js';
import { voiceProfile } from '../voice/index.js';
import { consistencyPass } from '../facts/consistency.js';
import { sourcesSnapshot } from '../sources/store.js';
import { listEntries, listMatchDecisions } from '../sources/ledger.js';

/** Source files with the versions used, and the ledger version (one company only). */
export function sourcesRecord(root, company) {
  const snap = sourcesSnapshot(root, company);
  const ledger = listEntries(root, company);
  return { ...snap, ledger_version: ledger.version, ledger_entries: ledger.entries.length, entries: ledger.entries, decisions: listMatchDecisions(root, company) };
}
import { loadClientProtected } from '../voice/protected-store.js';
import { listChoices, alwaysKeep } from '../memory/store.js';

export function reportRuns(runDirs, { outRoot, at = runTimestamp(), clientRules = [], company = null, store = null, choicesStore = null, sourcesRoot = null } = {}) {
  // The company's stored sources and ledger versions, recorded on every report (step 8 parts 2-3).
  const sources = company && sourcesRoot ? sourcesRecord(sourcesRoot, company) : null;
  // Stored client choices for this company (step 10), plus any remembered-choices list passed in.
  const stored = choicesStore && company ? listChoices(choicesStore, company) : [];
  const rules = [...clientRules, ...stored];
  const rb = loadRulebook();
  const requiredTexts = requiredStatements(rb).map((r) => r.text);
  const items = new Map(testSetItems({ set: 'all' }).map((i) => [i.id, i]));
  const rows = [];
  const seen = new Set();
  for (const dir of runDirs) {
    const run = JSON.parse(fs.readFileSync(path.join(dir, 'run.json'), 'utf8'));
    for (const r of run.results) {
      if (seen.has(r.id)) continue;
      seen.add(r.id);
      const item = items.get(r.id) || r;
      const doc = loadDoc(r.file);
      const product = productFacts(item.product);
      // Severity and states follow the current rules on the saved model answers (no model calls).
      r.result = restate(doc, structuredClone(r.result), rb, { product });
      // Client-protected text (remembered per company) applies to fixes and to the voice profile.
      const extraProtected = [...new Set([...(store && company ? loadClientProtected(store, company).map((p) => p.text) : []), ...alwaysKeep(stored)])];
      const mismatches = product ? consistencyPass(doc, product) : null;
      const fix = fixDocument(doc, r.result, { rb, product, channel: item.channel, date: at, extraProtected, mismatches: mismatches || [] });
      const voice = voiceProfile(doc, r.result, { product, requiredTexts, extraProtected });
      const rep = buildReport({ doc, detection: r.result, fix, rb, product, channel: item.channel, documentName: r.kind === 'clean' ? path.basename(r.file) : `${r.id} (${path.basename(r.file)})`, requiredTexts, at, clientRules: rules, company, voice, mismatches, sources,
        run: { run_id: run.run_id, provider: run.llm?.provider_label, models: run.llm?.models } });
      const slug = r.id.replace(/^clean:/, 'clean-').replace(/[^\w.-]+/g, '_').slice(0, 80);
      if (outRoot) {
        const d = path.join(outRoot, slug);
        fs.mkdirSync(d, { recursive: true });
        fs.writeFileSync(path.join(d, 'report.html'), reportHtml(rep));
        fs.writeFileSync(path.join(d, 'report.json'), JSON.stringify(rep, null, 1) + '\n');
        fs.writeFileSync(path.join(d, 'audit-log.json'), JSON.stringify(rep.audit_log, null, 1) + '\n');
        fs.writeFileSync(path.join(d, 'audit-log.csv'), auditCsv(rep.audit_log));
        fs.writeFileSync(path.join(d, 'fingerprint.json'), JSON.stringify(voice.fingerprint, null, 1) + '\n');
        fs.writeFileSync(path.join(d, 'protected-spans.json'), JSON.stringify({ ...voice.protected, spans: voice.spans }, null, 1) + '\n');
        if (fix.out) fs.writeFileSync(path.join(d, `edited.${doc.format}`), fix.out.bytes ?? fix.out.text);
      }
      rows.push({ set: r.set || 'original', id: r.id, slug, channel: item.channel, report: rep });
    }
  }
  return rows;
}

const esc = (t) => String(t ?? '').replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();

export function decisionsTable(rows, { runDirs, at }) {
  const L = ['# Step 7 reports: decisions per document (code only, no model calls)', ''];
  L.push(`Generated ${at} from the saved detection output of ${runDirs.map((d) => path.basename(d)).join(', ')}. Each document has a web-page report, a JSON report and an audit log (JSON and CSV); fixed documents also have the edited file. Target (SPEC 7): 8 or fewer decisions per 1,000 words.`, '');
  const t = (k) => rows.reduce((n, r) => n + r.report.counts[k], 0);
  L.push(`**Totals:** ${rows.length} documents · ${t('fixed')} fixed automatically · ${t('decisions')} decision cards (covering ${t('decision_issues')} issues) · ${t('left_untouched')} left untouched · ${t('context_mismatches')} context mismatches · ${t('kept_earlier')} kept because of an earlier choice · ${t('worth_a_look')} worth a look · ${t('report_gate_dropped')} dropped by the report gate · ${rows.filter((r) => r.report.counts.decisions_per_1000_words > 8).length} documents over 8 decisions per 1,000 words.`, '');
  L.push('| Set | Document | Words | Fixed | Decision cards | Issues in cards | Grouped cards | Left untouched | Context mismatches | Kept (earlier choice) | Decisions / 1,000 words | Summary line |', '|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const r of rows) {
    const c = r.report.counts;
    L.push(`| ${r.set} | ${esc(r.id)} | ${c.words} | ${c.fixed} | ${c.decisions} | ${c.decision_issues} | ${r.report.decisions.filter((d) => d.grouped).length} | ${c.left_untouched} | ${c.context_mismatches} | ${c.kept_earlier} | ${c.decisions_per_1000_words} | ${esc(r.report.summary_line)} |`);
  }
  L.push('', '## Decision cards', '', '| Document | Card | Severity | Rules | Line(s) | Options (recommended in bold) |', '|---|---|---|---|---|---|');
  for (const r of rows) for (const d of r.report.decisions) {
    L.push(`| ${esc(r.id)} | ${d.id}${d.grouped ? ' (grouped)' : ''} | ${d.severity} | ${esc(d.rule_ids.join(', '))} | ${esc(d.lines.map((l) => l.quote || '(whole document)').join(' / ')).slice(0, 120)} | ${esc(d.options.map((o) => (o.recommended ? `**${o.label}**` : o.label)).join('; '))} |`);
  }
  const lu = rows.flatMap((r) => r.report.left_untouched.map((u) => ({ id: r.id, ...u })));
  L.push('', '## Left untouched', '', ...(lu.length ? ['| Document | Line | Reason |', '|---|---|---|', ...lu.map((u) => `| ${esc(u.id)} | ${esc(u.quote).slice(0, 90)} | ${esc(u.reason)} |`)] : ['None.']));
  const cm = rows.flatMap((r) => r.report.context_mismatches.map((c) => ({ id: r.id, ...c })));
  L.push('', '## Context mismatches (consistency pass, code only, never auto-fixed)', '', ...(cm.length ? ['| Document | Line | The page says | Product facts say |', '|---|---|---|---|', ...cm.map((c) => `| ${esc(c.id)} | ${esc(c.quote)} | ${esc(c.page_value)} | ${esc(c.fact_value)} (${esc(c.fact)}) |`)] : ['None.']));
  L.push('', '## Not checked (on every report)', '', ...rows[0].report.not_checked.map((x) => `- ${x}`), '');
  return L.join('\n');
}
