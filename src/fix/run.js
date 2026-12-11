// Run fix planning + verification over saved detection runs (no model calls).
import fs from 'node:fs';
import path from 'node:path';
import { loadRulebook } from '../rulebook.js';
import { loadDoc, productFacts, testSetItems } from '../detect/run.js';
import { fixDocument, runTimestamp } from './index.js';
import { restate } from '../detect/adjudicate.js';

export function fixRuns(runDirs, { outDir, date = runTimestamp() } = {}) {
  const rb = loadRulebook();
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
      const res = fixDocument(doc, restate(doc, structuredClone(r.result), rb, { product: productFacts(item.product) }), { rb, product: productFacts(item.product), channel: item.channel, date });
      if (outDir && res.out) {
        fs.mkdirSync(outDir, { recursive: true });
        const name = `${r.id.replace(/^clean:/, 'clean-').replace(/[^\w.-]+/g, '_').slice(0, 80)}.${doc.format}`;
        fs.writeFileSync(path.join(outDir, name), res.out.bytes ?? res.out.text);
      }
      rows.push({ run: run.run_id, set: r.set || 'original', id: r.id, kind: r.kind, channel: item.channel, ...res.summary, issues: res.issues, dropped: res.verification.dropped.map((d) => ({ edit: d.edit.id, problems: d.problems })), fileProblems: res.verification.fileProblems });
    }
  }
  return rows;
}

const esc = (t) => String(t ?? '').replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();

export function fixReport(rows, { runDirs }) {
  const L = ['# Step 6 fix planning and verification (code only, no model calls)', ''];
  L.push(`Source: saved detection output of ${runDirs.map((d) => path.basename(d)).join(', ')}. Auto-fix types built: D1 (delete sentence), D2 (delete phrase), I1 (add the FDA statement as the last paragraph). Softening (H1) is Needs decision until the Claim Sheet (step 8). Patterns that name an auto-fixable rule found on the same sentence follow that rule. Re-audit of fixed items (SPEC Stage 7, check 6) is pending: it needs model calls.`, '');
  const t = (k) => rows.reduce((n, r) => n + r[k], 0);
  L.push(`**Totals:** ${rows.length} documents, ${rows.reduce((n, r) => n + r.issues.length, 0)} issues: **${t('fixed')} auto-fixed**, **${t('needs_decision')} need a decision**, ${t('left_untouched')} left untouched; ${t('worth_a_look')} worth-a-look items (not planned); ${t('edits_dropped_by_verification')} edits dropped by verification; ${rows.filter((r) => r.file_level_failure).length} file-level failures.`, '');
  L.push('## Per document', '', '| Set | Document | Channel | Issues | Auto-fixed | Needs decision | Dropped by verification | File-level failure |', '|---|---|---|---|---|---|---|---|');
  for (const r of rows) L.push(`| ${r.set} | ${esc(r.id)} | ${r.channel} | ${r.issues.length} | ${r.fixed} | ${r.needs_decision} | ${r.edits_dropped_by_verification} | ${r.file_level_failure ? 'yes' : 'no'} |`);
  L.push('', '## Why each issue was or was not auto-fixed', '', '| Document | Issue | Rules | State | Quote | Main reason, or the change made |', '|---|---|---|---|---|---|');
  for (const r of rows) for (const i of r.issues) L.push(`| ${esc(r.id)} | ${i.id} | ${i.citation_ids.join(', ')} | ${i.state}${i.edit_type ? ` (${i.edit_type})` : ''} | ${esc(i.quote).slice(0, 90)} | ${esc(i.reasons[0] || (i.edit_type === 'I1' ? `adds as last paragraph: "${i.preview.after.split('\n\n').pop().slice(0, 90)}…"` : i.preview ? `after: "${i.preview.after.slice(0, 90)}"` : ''))} |`);
  const reasons = {};
  for (const r of rows) for (const i of r.issues) if (i.state !== 'fixed') { const k = (i.reasons[0] || '').replace(/".*?"/g, '"…"').replace(/\d+ times/, 'N times').replace(/is a (\w[\w ]*); it/, 'is a name-like line; it'); reasons[k] = (reasons[k] || 0) + 1; }
  L.push('', '## Main reason for each decision', '', '| Reason | Issues |', '|---|---|');
  for (const [k, v] of Object.entries(reasons).sort((a, b) => b[1] - a[1])) L.push(`| ${esc(k)} | ${v} |`);
  L.push('');
  return L.join('\n');
}
