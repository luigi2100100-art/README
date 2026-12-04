// Step 7: the report and the audit log (SPEC section 7, Stage 8). Code only, no model calls.
// Every text written here is ours; document text appears only as quoted lines.
import { citationExists, precedentsFor, staleScopes } from '../rulebook.js';
import { QUALIFIER, norm } from '../detect/detect.js';
import { clean, SOFTEN } from '../fix/plan.js';

export const NOT_LEGAL_ADVICE = 'This report is an automated risk screen. It is not legal advice.';
export const RULES_ONLY_BANNER = 'Rules-only mode: claims not checked against your sources. Upload your research brief to add this.';
const SEVERITY_ORDER = { high: 0, medium: 1, low: 2 };

/** What this run did not check (shown on every report). */
export function notChecked({ fixedCount = 0 } = {}) {
  return [
    'Claims were not checked against your sources (Rules-only mode). The claim ledger comes in step 8.',
    'Context mismatches (wrong dose, wrong age, wrong price against your product facts) are not checked until the consistency pass (step 8).',
    'Video and image content: text or claims inside images, video frames, on-screen graphics and audio are not read; only the document text is checked.',
    'Built-in paid-partnership tags and other platform labels: they are added by the platform, so whether one is shown, and how visibly, is not checked.',
    ...(fixedCount ? ['Automatic fixes were not re-checked by the detection passes (re-audit needs model calls), and no new-claim or meaning check was run on them.'] : []),
    'Softened wording for "soften" options is not written yet; the card shows the rule\'s examples instead.',
  ];
}

const words = (s) => (String(s).match(/[A-Za-z0-9][A-Za-z0-9'’-]*/g) || []).length;
const firstSentence = (s) => { const m = /^(.*?[.!?])(\s|$)/.exec(String(s).trim()); const t = (m ? m[1] : String(s)).trim(); return t.length > 220 ? `${t.slice(0, 217).replace(/\s+\S*$/, '')}…` : t; };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Split a rule's fix pattern into separate choices ("A, or B" / "A; otherwise B" / "Flag for a decision: a, b or c"). */
export function choicesOf(pattern) {
  let t = String(pattern).trim().replace(/\.$/, '');
  const flag = /^Flag for a decision:\s*/i.test(t);
  t = t.replace(/^Flag for a decision:\s*/i, '').replace(/^Group into one decision;\s*/i, '');
  let parts = t.split(/,\s*or\s+|;\s*otherwise\s+/i);
  if (flag && parts.length === 1 && !/\bnext to\b/.test(t)) parts = t.split(/,\s*|\s+or\s+/);
  return parts.map((x) => cap(x.trim().replace(/^ask the company to /i, '').replace(/\bremove it\b/i, 'remove the line'))).filter(Boolean);
}

function riskOf(label, issue) {
  if (/^Keep as is$/.test(label)) return `The ${issue.citation_ids.join(' / ')} issue stays on the page (${issue.severity} severity).`;
  if (/^(Delete|Remove|Drop)/i.test(label)) return 'Removes the claim from the page; check that the section still reads well.';
  if (/structure\/function|^Replace|soften/i.test(label)) return 'Keeps the point in milder wording; the new wording must match your evidence.';
  if (/rename|slug|hashtag/i.test(label)) return 'Reaches beyond this page (packaging, links, social handles).';
  if (/confirm|substantiate|evidence/i.test(label)) return 'Needs proof on file; if it cannot be shown, the line has to go.';
  if (/^(Add|Move|State|Bring|Group|Change)/i.test(label)) return 'Changes the page layout or wording; review the result.';
  return 'Changes the wording; check that the point you want to make survives.';
}

/** Options for a card: the governing rule's fix patterns (split into choices), at most 2, then "Keep as is". Exactly one recommended. */
export function cardOptions(issue, rb) {
  const ruleIds = issue.citation_ids.filter((id) => rb.ruleById[id] && !(issue.patterns_following || []).includes(id));
  const source = ruleIds.length ? ruleIds.map((id) => rb.ruleById[id]) : issue.citation_ids.map((id) => rb.patterns.find((p) => p.id === id)).filter(Boolean);
  const labels = [];
  for (const r of source) for (const fp of r.fix_patterns || (r.usual_fix ? [r.usual_fix] : [])) for (const c of choicesOf(fp)) if (labels.length < 2 && !labels.includes(clean(c))) labels.push(clean(c));
  if (!labels.length) labels.push('Change the line');
  const opts = labels.map((label) => ({ label, recommended: false, risk: clean(riskOf(label, issue)) }));
  // Carry what the planner already prepared: a deletion preview, the soften examples.
  const planned = issue.options || [];
  const del = planned.find((o) => o.preview);
  const soft = planned.find((o) => o.examples);
  for (const o of opts) {
    if (del && /^(Delete|Remove)/i.test(o.label)) o.preview = del.preview;
    if (/structure\/function|^Replace/i.test(o.label)) {
      const examples = soft?.examples || ruleIds.flatMap((id) => (rb.ruleById[id].compliant_examples || []).slice(0, 2)).map(clean);
      Object.assign(o, { examples, rewrite: null, rewrite_status: 'the softened wording is written in the model part of step 6 (not built yet)' });
    }
  }
  // One recommended option, chosen by code.
  // Disease and cure claims: soften is recommended (owner decision 2026-12-04). Delete-only with a ready deletion: delete.
  const pick = issue.citation_ids.some((id) => SOFTEN.has(id)) ? opts.find((o) => /structure\/function|^Replace/i.test(o.label))
    : del ? opts.find((o) => /^(Delete|Remove)/i.test(o.label)) : null;
  (pick || opts[0]).recommended = true;
  const all = opts.concat({ label: 'Keep as is', recommended: false, risk: clean(riskOf('Keep as is', issue)) });
  // "Remember my choice" starts off when the choice is to keep a high-severity line (owner decision 2026-12-04).
  for (const o of all) o.remember_default = !(o.label === 'Keep as is' && issue.severity === 'high');
  return all;
}

function whyOf(issue, rb) {
  const rules = issue.citation_ids.map((id) => rb.ruleById[id]).filter(Boolean);
  const pats = issue.citation_ids.map((id) => rb.patterns.find((p) => p.id === id)).filter(Boolean);
  const main = rules[0];
  const why = main ? `${firstSentence(main.rule_summary)} (${main.id})` : pats[0] ? `${firstSentence(pats[0].description)} (${pats[0].id})` : issue.citation_ids.join(', ');
  const pre = precedentsFor(rb, { ruleIds: issue.citation_ids, category: issue.category })[0] || null;
  const kind = pre?.agency === 'FTC' ? 'FTC case' : `${pre?.agency || ''} warning letter`;
  return {
    why: clean(why),
    precedent: pre ? { id: pre.id, sentence: `Similar language was cited in an ${kind} (${pre.company}, ${pre.case_date}).`, url: pre.source_url } : null,
  };
}

/** A footer line: the required statement's paragraph, a footer part, or fine print near the end. */
function isFooterLine(doc, block, requiredTexts) {
  if (!block) return false;
  if (/footer/i.test(`${block.area || ''} ${block.location || ''}`)) return true;
  if (requiredTexts.some((t) => t.split(/(?<=\.)\s+/).some((s) => block.text.includes(s)))) return true;
  const i = doc.blocks.indexOf(block);
  return i >= Math.floor(doc.blocks.length * 0.8) && QUALIFIER.test(block.text);
}

/**
 * Build the report for one document.
 * @returns report object (also the source of the HTML page and the audit log).
 */
export function buildReport({ doc, detection, fix, rb, product = null, channel, documentName, run = {}, requiredTexts = [], at, clientRules = [], company = null }) {
  // Report gate: never show an item whose quote is not in the document or whose ids are not in the rulebook.
  let gateDropped = 0;
  const passes = (i) => {
    const okIds = i.citation_ids.every((id) => citationExists(rb, id));
    const okQuote = !i.quote || doc.canonicalText.includes(i.quote);
    if (!okIds || !okQuote) gateDropped++;
    return okIds && okQuote;
  };
  const issues = fix.issues.filter(passes).map((i) => ({ ...i }));
  const unitOf = (i) => doc.units.find((u) => detection.findings.some((f) => i.finding_ids.includes(f.id) && (f.unit_ids || [])[0] === u.id));
  const blockOf = (i) => { const u = unitOf(i); return u ? doc.blockById[u.blockId] : null; };

  // Decision cards: one per claim (same rules + same wording = one card with all its locations),
  // and one grouped card for several decisions on the same footer line.
  // Earlier "Keep as is" choices the client asked us to remember (SPEC section 8). Applied only while valid:
  // same company, same wording and rule, at most 12 months old, and the rule not reviewed since.
  const keptEarlier = [];
  const askAgain = new Map();
  for (const i of issues.filter((x) => x.state === 'needs_decision')) {
    const match = clientRules.find((c) => c.decision === 'keep' && (!c.company || !company || c.company === company) && norm(c.claim) === norm(i.quote) && (c.rule_ids || []).some((id) => i.citation_ids.includes(id)));
    if (!match) continue;
    const ageDays = (new Date(at) - new Date(match.date)) / 86400000;
    const reviewedSince = (match.rule_ids || []).map((id) => rb.ruleById[id]?.last_reviewed).filter(Boolean).find((d) => d > match.date.slice(0, 10));
    if (ageDays > 365) { askAgain.set(i.id, `Your earlier choice to keep this line (${match.date.slice(0, 10)}) is more than 12 months old, so we ask again.`); continue; }
    if (reviewedSince) { askAgain.set(i.id, `The rule was reviewed on ${reviewedSince}, after your earlier choice to keep this line (${match.date.slice(0, 10)}), so we ask again.`); continue; }
    i.state = 'kept_earlier';
    keptEarlier.push({ issue_id: i.id, rule_ids: i.citation_ids, severity: i.severity, location: i.location, quote: i.quote, decided_on: match.date, who: match.who || 'client',
      note: `Kept because of your earlier choice on ${match.date.slice(0, 10)}. You can undo it (in the web app, step 11).` });
  }
  const decisions = issues.filter((i) => i.state === 'needs_decision');
  const groups = new Map();
  for (const i of decisions) {
    const b = blockOf(i);
    const key = b && isFooterLine(doc, b, requiredTexts) ? `footer:${b.id}` : `claim:${[...i.citation_ids].sort().join('+')}:${norm(i.quote)}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(i);
  }
  let n = 0;
  const cards = [...groups.entries()].map(([key, members]) => {
    members.sort((a, b) => (SEVERITY_ORDER[a.severity] ?? 3) - (SEVERITY_ORDER[b.severity] ?? 3));
    const lead = members[0];
    const footer = key.startsWith('footer:') && members.length > 1;
    const { why, precedent } = whyOf(lead, rb);
    const options = cardOptions({ ...lead, severity: members.some((m) => m.severity === 'high') ? 'high' : lead.severity }, rb);
    return {
      id: `D${++n}`, grouped: footer, group_reason: footer ? `${members.length} findings point to the same footer line; one decision covers them all.` : null,
      severity: members.some((m) => m.severity === 'high') ? 'high' : lead.severity,
      issue_ids: members.map((m) => m.id), rule_ids: [...new Set(members.flatMap((m) => m.citation_ids))],
      lines: members.map((m) => ({ issue_id: m.id, quote: m.quote, location: m.location })),
      why, precedent,
      reasons: [...new Set([...members.map((m) => askAgain.get(m.id)).filter(Boolean), ...members.flatMap((m) => m.reasons)])].map((x) => cap(clean(x))),
      options, remember_choice: options.find((o) => o.recommended).remember_default,
      softening_pending: options.some((o) => o.recommended && o.rewrite === null),
      confidence: Math.max(...members.map((m) => m.confidence || 0)),
    };
  }).sort((a, b) => (SEVERITY_ORDER[a.severity] ?? 3) - (SEVERITY_ORDER[b.severity] ?? 3));

  const fixed = issues.filter((i) => i.state === 'fixed').map((i) => {
    const e = fix.edits.find((x) => x.issue_id === i.id);
    const { why } = whyOf(i, rb);
    return { issue_id: i.id, edit_id: e?.id, edit_type: i.edit_type, rule_ids: i.citation_ids, location: i.location, quote: i.quote, before: i.edit_type === 'I1' ? '' : e?.before, after: e?.after ?? '', why, reaudit: i.reaudit };
  });
  const untouched = issues.filter((i) => i.state === 'left_untouched').map((i) => ({ issue_id: i.id, rule_ids: i.citation_ids, location: i.location, quote: i.quote, reason: cap(clean(i.reasons[0] || '')) }));
  const worthALook = detection.findings.filter((f) => f.state !== 'shown').map((f) => ({ finding_id: f.id, rule_id: f.citation_id, location: f.location, quote: f.evidence_quote, confidence: f.confidence }));
  const docWords = doc.blocks.reduce((s, b) => s + words(b.text), 0);
  const counts = { fixed: fixed.length, decisions: cards.length, left_untouched: untouched.length };
  const issueCount = fixed.length + decisions.length + untouched.length + keptEarlier.length;
  return {
    meta: {
      document: documentName, format: doc.format, channel, product: product?.product_name || null,
      mode: RULES_ONLY_BANNER, rulebook_version: rb.version, rulebook_reviewed: rb.manifest?.last_reviewed || null,
      provider: run.provider || null, models: run.models || null, detection_run: run.run_id || null, generated_at: at,
      not_legal_advice: NOT_LEGAL_ADVICE, stale_rules: staleScopes(rb, new Date(at)).map((s) => s.message),
    },
    summary_line: `${issueCount} issue${issueCount === 1 ? '' : 's'}: ${counts.fixed} fixed automatically, ${decisions.length} need${decisions.length === 1 ? 's' : ''} your decision${cards.length !== decisions.length ? ` (${cards.length} card${cards.length === 1 ? '' : 's'})` : ''}, ${counts.left_untouched} left untouched${keptEarlier.length ? `, ${keptEarlier.length} kept because of your earlier choice` : ''}.`,
    counts: { ...counts, kept_earlier: keptEarlier.length, decision_issues: decisions.length, worth_a_look: worthALook.length, words: docWords, decisions_per_1000_words: docWords ? +(1000 * cards.length / docWords).toFixed(1) : 0, report_gate_dropped: gateDropped, file_level_failure: fix.summary.file_level_failure },
    decisions: cards, fixed, left_untouched: untouched, kept_earlier: keptEarlier, context_mismatches: [], worth_a_look: worthALook,
    not_checked: notChecked({ fixedCount: fixed.length }),
    files: fix.out ? ['edited document (tracked changes in Word)', 'audit log (JSON and CSV)', 'report (web page)'] : ['audit log (JSON and CSV)', 'report (web page)'],
    audit_log: auditLog({ issues, fix, cards, at, keptEarlier }),
  };
}

/**
 * The audit log (SPEC section 7, files 2): one entry per issue, append-only.
 * Fields: id, location, before, after, rule or precedent, reason, state, who decided, at.
 */
export function auditLog({ issues, fix, cards, at, keptEarlier = [] }) {
  const out = [];
  let n = 0;
  for (const i of issues) {
    const e = fix.edits.find((x) => x.issue_id === i.id);
    const card = cards.find((c) => c.issue_ids.includes(i.id));
    out.push({
      id: `A${String(++n).padStart(3, '0')}`, issue_id: i.id, finding_ids: i.finding_ids, edit_id: e?.id || null,
      location: i.location, before: e ? e.before : i.quote, after: e ? e.after : '',
      rule_or_precedent: i.citation_ids.join(' '),
      reason: clean(i.state === 'fixed' ? `auto-fix ${i.edit_type} on the closed list` : i.state === 'kept_earlier' ? 'kept because of the client\'s earlier choice' : i.reasons[0] || ''),
      state: { fixed: 'Fixed', needs_decision: 'Needs decision', left_untouched: 'Left untouched', kept_earlier: 'Kept (earlier choice)' }[i.state],
      who_decided: i.state === 'fixed' ? `tool (auto-fix ${i.edit_type})` : i.state === 'left_untouched' ? 'tool (left untouched)'
        : i.state === 'kept_earlier' ? (() => { const k = keptEarlier.find((x) => x.issue_id === i.id); return `${k.who} (earlier choice, ${k.decided_on.slice(0, 10)})`; })()
        : `awaiting client decision${card ? ` (card ${card.id})` : ''}`,
      at,
    });
  }
  return out;
}

const CSV_FIELDS = ['id', 'issue_id', 'edit_id', 'location', 'before', 'after', 'rule_or_precedent', 'reason', 'state', 'who_decided', 'at'];
export function auditCsv(entries) {
  const q = (v) => { const s = String(v ?? ''); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return [CSV_FIELDS.join(','), ...entries.map((e) => CSV_FIELDS.map((k) => q(e[k])).join(','))].join('\r\n') + '\r\n';
}
