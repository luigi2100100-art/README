// The edited-file step for the client's confirmed choices (SPEC Stages 6-7; owner request 2026-12-11).
// Code only, no model calls. Input: the reviewed document, its report.json and the decisions log (decisions.json).
// Every applied edit goes through the per-edit checks (src/verify.js verifyPerEdit) and gets an audit-log entry;
// an edit that fails is dropped and its line becomes Needs decision with the reason. Only file-level problems
// fail the whole run. A choice is applied only when the decisions log holds it: a choice that is merely
// pre-selected on the card (for example from the company's memory) is never applied.
import { auditEntry, verifyPerEdit, numberTokens } from '../verify.js';
import { requiredStatements } from '../rulebook.js';
import { runTimestamp } from './index.js';
import { separablePhrase } from './plan.js';
import { decisionOf } from '../memory/store.js';
import { FORBIDDEN, splitMarker } from '../rewrite/checks.js';

export class ApplyError extends Error {}

export const STATES = {
  changed: 'Changed by your choice',
  kept: 'Kept by your choice',
  needs_decision: 'Needs decision',
};
const PENDING_RECHECK = 'pending: needs model calls (SPEC Stage 7, checks 5-6: new-claim check and re-audit)';
/** Shown next to every edit applied from wording the client wrote themselves (owner request 2026-12-12). */
export const OWN_WORDING_NOTE = 'Your own wording. Not re-checked yet: our checks for new claims and new problems have not been run on it.';

/** The latest decision per card number (the log is appended to; a later choice replaces an earlier one). */
export function latestDecisions(log) {
  const m = new Map();
  for (const d of log || []) {
    if (!d || d.card == null) continue;
    if (!d.who) throw new ApplyError(`decision ${d.card}: who made the choice is missing, so it cannot be applied`);
    m.set(String(d.card), d);
  }
  return m;
}

/** What a confirmed option does to the text: replace, delete the line, delete the phrase, keep, keep once, or nothing we can do in code. */
export function actionOf(option, decision) {
  const wording = (decision?.approved_wording || '').trim();
  if (wording) return { type: 'replace', wording, own: !(option.rewrite && option.rewrite === wording) };
  if (option.rewrite) return { type: 'replace', wording: option.rewrite, own: false };
  if (option.keep_once) return { type: 'keep_once' };
  if (option.add_source) return { type: 'keep', note: 'Add the source by hand; the line stays as written.' };
  const d = decisionOf(option.label);
  if (d === 'keep') return { type: 'keep' };
  if (/^Confirm the claim is true/i.test(option.label)) return { type: 'keep', note: 'Kept as written; keep proof that it is true on file.' };
  if (d === 'delete') {
    // A label offering two different edits ("remove … or reword …") needs the client's own wording.
    if (/\bor\b/i.test(option.label.replace(/\(.*\)/, ''))) return { type: 'own_edit' };
    return /^(Remove|Delete) the (line|claim)\b/i.test(option.label) ? { type: 'delete_line' } : { type: 'delete_phrase' };
  }
  return { type: 'own_edit' };
}

/** The unit a report line points to: the paragraph at its location, and the sentence with exactly its text. */
export function locateLine(doc, line) {
  if (!line?.sentence || !line.internal_location) return { reason: 'the line has no place in the document (a whole-document issue)' };
  const blocks = doc.blocks.filter((b) => b.location === line.internal_location);
  const units = doc.units.filter((u) => blocks.some((b) => b.id === u.blockId) && u.text.trim() === line.sentence);
  if (units.length !== 1) return { reason: units.length ? 'the line appears more than once at that place' : 'the line was not found where the report says; the document may have changed' };
  return { unit: units[0], block: doc.blockById[units[0].blockId] };
}

const leadOf = (u) => u.text.length - u.text.trimStart().length;

function replaceEdit(unit, wording, line) {
  const start = unit.start + leadOf(unit);
  const before = unit.text.trim();
  // A list marker on the line stays: re-attach it when the wording comes without one.
  const { marker } = splitMarker(before);
  const after = marker && !splitMarker(wording).marker ? marker + wording : wording;
  const problems = [];
  if (/[\r\n]/.test(after)) problems.push('the wording has a line break');
  if (FORBIDDEN.test(after)) problems.push(`the wording uses "${after.match(FORBIDDEN)[0]}", which this tool never writes`);
  const was = numberTokens(before);
  const added = numberTokens(after).filter((n) => { const k = was.indexOf(n); if (k < 0) return true; was.splice(k, 1); return false; });
  if (added.length) problems.push(`the wording adds or changes a number (${added.join(', ')}); numbers are kept unless you change them yourself in the document`);
  const removed = numberTokens(before).filter((n) => !numberTokens(after).includes(n));
  return { problems, edit: { blockId: unit.blockId, start, end: start + before.length, before, after, edit_type: 'R1', ...(removed.length ? { number_change: true } : {}) } };
}

function deleteLineEdit(unit, block) {
  let start = unit.start + leadOf(unit);
  let end = unit.start + unit.text.trimEnd().length;
  const rest = (block.text.slice(0, start) + block.text.slice(end)).replace(/^[\s\-–—•*]+|\s+$/g, '');
  if (!rest) return { problems: ['removing the line would leave an empty paragraph; removing a whole paragraph is not done in code yet, so remove it by hand'] };
  if (/\s/.test(block.text[end] || '')) { while (/\s/.test(block.text[end] || '')) end++; } else { while (start > 0 && /\s/.test(block.text[start - 1])) start--; }
  return { problems: [], edit: { blockId: unit.blockId, start, end, before: block.text.slice(start, end), after: '', edit_type: 'C1', deletes_violation: true } };
}

function deletePhraseEdit(unit, block, line) {
  const sentence = unit.text.trim();
  const [qs, qe] = line.mark || [0, sentence.length];
  if (qs === 0 && qe >= sentence.length) return deleteLineEdit(unit, block);
  const cut = separablePhrase(sentence, qs, qe);
  if (!cut) return { problems: ['cutting only the phrase would leave a broken sentence; give your own wording instead'] };
  const start = unit.start + leadOf(unit) + cut.start;
  const end = unit.start + leadOf(unit) + cut.end;
  return { problems: [], edit: { blockId: unit.blockId, start, end, before: block.text.slice(start, end), after: '', edit_type: 'C2', deletes_violation: true } };
}

/**
 * Apply the confirmed choices to the document.
 * Returns { out, edits, auditLog, outcomes, summary, verification }. out is null when no edit is kept.
 */
export function applyChoices(doc, report, decisionsLog, { rb, product = null, extraProtected = [], date = runTimestamp() } = {}) {
  // File-level guard: the choices belong to the document that was reviewed, byte for byte.
  if (!report?.meta?.document_sha256) throw new ApplyError('this report has no document fingerprint; produce the report again before applying choices');
  if (report.meta.document_sha256 !== doc.sha256) throw new ApplyError('this is not the document that was reviewed (its contents differ); nothing was changed');
  const latest = latestDecisions(decisionsLog);
  const findingOf = (issueId) => (report.audit_log || []).find((a) => a.issue_id === issueId)?.finding_ids?.[0] || null;
  const outcomes = [];
  const planned = []; // { edit, line outcome }
  let n = 0;
  for (const card of report.decisions || []) {
    const d = latest.get(String(card.number));
    const base = { card: card.number, label: card.label, option: d?.option || null, who: d?.who || null, decided_at: d?.at || null, via: d?.via || null };
    const lineOut = (line, state, reason = null, extra = {}) => ({ issue_id: line.issue_id, where: line.where, before: line.sentence, state, reason, ...extra });
    if (!d) {
      const reason = card.earlier_choice
        ? `Your earlier choice (“${card.options[card.preselected]?.label}”) is pre-selected but not applied; confirm it to apply it`
        : 'Not decided yet';
      outcomes.push({ ...base, state: STATES.needs_decision, reason, lines: card.lines.map((l) => lineOut(l, STATES.needs_decision, reason)) });
      continue;
    }
    const option = card.options.find((o) => o.label === d.option);
    if (!option) {
      const reason = 'the chosen option is not on this card; choose again';
      outcomes.push({ ...base, state: STATES.needs_decision, reason, lines: card.lines.map((l) => lineOut(l, STATES.needs_decision, reason)) });
      continue;
    }
    const act = actionOf(option, d);
    const out = { ...base, action: act.type, lines: [] };
    outcomes.push(out);
    if (act.type === 'keep') { out.lines = card.lines.map((l) => lineOut(l, STATES.kept, act.note || null)); continue; }
    if (act.type === 'own_edit') {
      const reason = `this choice is an edit only you can make (new wording, a disclosure or a rename); give your wording with --wording ${card.number}="…", or make the change by hand`;
      out.lines = card.lines.map((l) => lineOut(l, STATES.needs_decision, reason));
      continue;
    }
    // Which lines change.
    let targets = card.lines;
    if (act.type === 'keep_once') {
      const removed = new Set((card.keep_once?.removed || []).map((r) => r.issue_id));
      for (const l of card.lines.filter((x) => !removed.has(x.issue_id))) out.lines.push(lineOut(l, STATES.kept, 'the line kept once'));
      targets = card.lines.filter((x) => removed.has(x.issue_id));
    }
    const wordingFor = act.type === 'replace' ? (act.own ? card.lines[0]?.sentence : option.rewrite_for) : null;
    if (act.type === 'replace' && !wordingFor) {
      const reason = 'the report does not say which sentence the wording was written for; produce the report again';
      out.lines.push(...targets.map((l) => lineOut(l, STATES.needs_decision, reason)));
      continue;
    }
    const seenUnits = new Map(); // unit id -> planned edit
    for (const line of targets) {
      if (act.type === 'replace' && line.sentence !== wordingFor) {
        out.lines.push(lineOut(line, STATES.needs_decision, `the wording was written for a different sentence (“${wordingFor}”); give wording for this line`));
        continue;
      }
      const at = locateLine(doc, line);
      if (!at.unit) { out.lines.push(lineOut(line, STATES.needs_decision, at.reason)); continue; }
      if (seenUnits.has(at.unit.id)) {
        const p = seenUnits.get(at.unit.id);
        const lo = lineOut(line, STATES.changed, 'the same sentence as another line on this card', { edit_id: p.edit.id, after: p.edit.after });
        p.los.push(lo); out.lines.push(lo); continue;
      }
      const r = act.type === 'replace' ? replaceEdit(at.unit, act.wording, line)
        : act.type === 'delete_phrase' ? deletePhraseEdit(at.unit, at.block, line) : deleteLineEdit(at.unit, at.block);
      const findingId = findingOf(line.issue_id);
      if (!findingId) r.problems.push('the report has no finding for this line');
      if (r.problems.length) { out.lines.push(lineOut(line, STATES.needs_decision, `not applied: ${r.problems.join('; ')}`)); continue; }
      const edit = { id: `C${++n}`, ...r.edit, finding_id: findingId, issue_id: line.issue_id };
      const lo = lineOut(line, STATES.changed, null, { edit_id: edit.id, after: edit.after, ...(act.own ? { own_wording: true, note: OWN_WORDING_NOTE } : {}) });
      out.lines.push(lo);
      const p = { edit, los: [lo], decision: d, card, own: Boolean(act.own) };
      seenUnits.set(at.unit.id, p);
      planned.push(p);
    }
  }

  const edits = planned.map((p) => p.edit);
  const requiredTexts = rb ? requiredStatements(rb).map((r) => r.text) : [];
  const auditOf = (p) => ({ ...auditEntry(p.edit, date), issue_id: p.edit.issue_id, card: p.card.number, option: p.decision.option,
    who_decided: p.decision.who, decided_at: p.decision.at, via: p.decision.via, state: STATES.changed, recheck: PENDING_RECHECK,
    ...(p.own ? { own_wording: true, note: OWN_WORDING_NOTE } : {}) });
  const auditLog = planned.map(auditOf);
  const v = edits.length ? verifyPerEdit({ original: doc, edits, auditLog, product, requiredTexts, extraProtected, date })
    : { ok: true, kept: [], dropped: [], out: null, checks: [], fileProblems: [] };
  for (const x of v.dropped) {
    const p = planned.find((q) => q.edit.id === x.edit.id);
    if (!p) continue;
    for (const lo of p.los) {
      Object.assign(lo, { state: STATES.needs_decision, reason: `the edit failed our checks and was dropped: ${x.problems.join('; ')}`, after: null });
      delete lo.edit_id; delete lo.note;
    }
  }
  for (const o of outcomes) {
    if (!o.lines.length) continue;
    const states = new Set(o.lines.map((l) => l.state));
    o.state = states.size === 1 ? [...states][0] : 'Partly applied';
  }
  const keptIds = new Set(v.kept.map((e) => e.id));
  const lines = outcomes.flatMap((o) => o.lines);
  return {
    out: v.ok && v.kept.length ? v.out : null,
    edits: v.kept,
    auditLog: auditLog.filter((a) => keptIds.has(a.edit_id)),
    outcomes,
    summary: {
      cards: outcomes.length,
      lines_changed: lines.filter((l) => l.state === STATES.changed && l.edit_id && keptIds.has(l.edit_id)).length,
      lines_kept: lines.filter((l) => l.state === STATES.kept).length,
      lines_needing_decision: lines.filter((l) => l.state === STATES.needs_decision).length,
      edits_dropped_by_checks: v.dropped.length,
      file_level_failure: !v.ok && v.fileProblems.length > 0,
    },
    verification: { ok: v.ok, checks: v.checks, dropped: v.dropped.map((x) => ({ edit_id: x.edit.id, problems: x.problems })), fileProblems: v.fileProblems },
  };
}
