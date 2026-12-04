// Fix planning + per-edit verification for one document (no model calls in
// this part). An edit that fails verification is dropped and its issue
// becomes Needs decision, with the reason; the other edits are re-verified and kept.
import { planFixes } from './plan.js';
import { auditEntry, verifyPerEdit } from '../verify.js';
import { requiredStatements } from '../rulebook.js';

/** The run's date and time, to the second (the form Word uses). One value for tracked changes and the audit log. */
export const runTimestamp = (d = new Date()) => d.toISOString().replace(/\.\d+Z$/, 'Z');

export function fixDocument(doc, detection, { rb, product = null, channel = 'landing_page', extraProtected = [], mismatches = [], date = runTimestamp() } = {}) {
  const requiredTexts = requiredStatements(rb).map((r) => r.text);
  const plan = planFixes(doc, detection, { rb, product, channel, requiredTexts, extraProtected, mismatches });
  const auditLog = plan.edits.map((e) => auditEntry(e, date));
  const v = verifyPerEdit({ original: doc, edits: plan.edits, auditLog, product, requiredTexts, extraProtected, date });
  for (const d of v.dropped) {
    const issue = plan.issues.find((i) => i.edit_id === d.edit.id);
    if (!issue) continue;
    issue.state = 'needs_decision';
    issue.reasons.push(`the edit failed verification: ${d.problems.join('; ')}`);
    issue.options = [
      { label: { D1: 'Delete the sentence', D2: 'Delete the phrase', I1: 'Add the FDA statement as the last paragraph' }[d.edit.edit_type] || 'Apply the change', recommended: true, risk: 'Removes the claim; the automatic edit did not pass the checks, so review it.', preview: issue.preview },
      { label: 'Keep as is', recommended: false, risk: `The ${issue.citation_ids.join(' / ')} issue stays on the page (${issue.severity} severity).` },
    ];
    delete issue.edit_id;
    delete issue.edit_type;
  }
  // SPEC Stage 7.6 re-audit (re-run detection on the edited text) needs model calls; until then every Fixed item says so.
  for (const i of plan.issues) if (i.state === 'fixed') i.reaudit = 'pending: needs model calls (SPEC Stage 7, check 6)';
  const keptLog = auditLog.filter((a) => v.kept.some((e) => e.id === a.edit_id));
  const issues = plan.issues;
  const summary = {
    issues: issues.length,
    fixed: issues.filter((i) => i.state === 'fixed').length,
    needs_decision: issues.filter((i) => i.state === 'needs_decision').length,
    left_untouched: issues.filter((i) => i.state === 'left_untouched').length,
    worth_a_look: plan.summary.worth_a_look,
    edits_dropped_by_verification: v.dropped.length,
    file_level_failure: !v.ok && v.fileProblems.length > 0,
  };
  return { issues, edits: v.kept, auditLog: keptLog, out: v.ok && v.kept.length ? v.out : null, verification: { ok: v.ok, checks: v.checks, dropped: v.dropped, fileProblems: v.fileProblems }, summary };
}
