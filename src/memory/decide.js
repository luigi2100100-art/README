// Step 10: the "Accept all recommended" flow and individual choices, recorded from a report.
// Choices are stored only when "Remember my choice" is on for that card. Recording a choice
// changes no document: the edited file is still produced only by the closed-list auto-fixes.
import { decisionOf, recordChoice, MemoryError } from './store.js';

/**
 * Turn a report plus the client's selection into decisions.
 * @param report     report.json
 * @param selection  { acceptAll: true } and/or per card { D1: 2 } (option index) or { D1: { option: 0, approved_wording: '...' } }
 * @param remember   per card { D1: false } to override the "Remember my choice" box (default: the box as the page shows it)
 */
export function decisionsFrom(report, { acceptAll = false, choose = {}, remember = {} } = {}) {
  const out = [];
  for (const card of report.decisions) {
    const pick = choose[card.id];
    if (pick === undefined && !acceptAll) continue;
    const spec = typeof pick === 'object' && pick !== null ? pick : { option: pick };
    const index = spec.option ?? card.options.findIndex((o) => o.recommended);
    const opt = card.options[index];
    if (!opt) throw new MemoryError(`decision ${card.number}: there is no option ${index + 1}`);
    const wording = spec.approved_wording ? String(spec.approved_wording).trim() : opt.approved_wording || null;
    const decision = wording ? 'replace' : decisionOf(opt.label);
    // The box follows the selected option (off for "Keep as is" on high severity), unless the client set it.
    const keepBox = remember[card.id] ?? opt.remember_default;
    const rulesOf = (issueId) => (report.audit_log.find((e) => e.issue_id === issueId)?.rule_or_precedent || '').split(/\s+/).filter(Boolean);
    out.push({
      card_id: card.id, number: card.number, label: card.label, severity: card.severity, option_index: index, option_label: opt.label,
      decision, approved_wording: wording, remember: Boolean(keepBox), recommended: Boolean(opt.recommended), via: pick === undefined ? 'accept all recommended' : 'chosen',
      lines: card.lines.map((l) => ({ issue_id: l.issue_id, quote: l.quote, rule_ids: rulesOf(l.issue_id) })),
      // One log entry per location (owner decision 2026-12-11). "Keep it once" names the line that stays and each line removed.
      locations: card.lines.map((l) => {
        const action = opt.keep_once ? (card.keep_once?.stays.issue_id === l.issue_id ? 'stays (kept once)' : 'removed (repeat of the kept line)') : decision;
        return { issue_id: l.issue_id, where: l.where, before: l.sentence, action, after: opt.keep_once && action.startsWith('removed') ? '' : null };
      }),
    });
  }
  return out;
}

/** Record the decisions: every decision goes to the decisions log; remembered ones also become client rules. */
export function recordDecisions(store, company, decisions, { who, at, document = null }) {
  if (!who) throw new MemoryError('who made the choices is needed');
  const recorded = [];
  const log = [];
  for (const d of decisions) {
    log.push({ card: d.number, label: d.label, option: d.option_label, decision: d.decision, approved_wording: d.approved_wording, via: d.via, remembered: d.remember, who, at,
      locations: d.locations || [], document_changed: false });
    if (!d.remember) continue;
    for (const l of d.lines) {
      if (!l.quote) continue; // a whole-document issue has no wording to remember
      recorded.push(recordChoice(store, company, {
        type: 'claim', claim: l.quote, rule_ids: l.rule_ids, decision: d.decision, option_label: d.option_label,
        approved_wording: d.approved_wording, date: at, who, source: { document, decision: d.number, issue_id: l.issue_id },
      }));
    }
  }
  return { recorded, log };
}
