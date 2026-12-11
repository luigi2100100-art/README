// Step 7: the report and the audit log (SPEC section 7, Stage 8). Code only, no model calls.
// Every text written here is ours; document text appears only as quoted lines.
import { citationExists, precedentsFor, staleScopes } from '../rulebook.js';
import { QUALIFIER, norm } from '../detect/detect.js';
import { clean, SOFTEN } from '../fix/plan.js';
import { findChoice, choiceStatus, decisionOf as decisionOfLabel } from '../memory/store.js';
import { plainLabel, plainReason, plainFix, readableDate, contextOf, categoryOf, channelName, DISEASE_CATEGORIES, NOT_RECHECKED } from './plain.js';

export const NOT_LEGAL_ADVICE = 'This report is an automated risk screen. It is not legal advice.';
export const RULES_ONLY_BANNER = 'Rules-only mode: claims not checked against your sources. Upload your research brief to add this.';
const SEVERITY_ORDER = { high: 0, medium: 1, low: 2 };

/** What this run did not check (shown on every report). */
export function notChecked({ fixedCount = 0, factsGiven = false } = {}) {
  return [
    'Claims were not checked against your sources (Rules-only mode).',
    factsGiven ? 'Product facts: doses, serving sizes, counts, minimum age, prices and discounts were compared with your product facts. A number is compared only when the words next to it make clear what it is.'
      : 'Context mismatches (a wrong dose, serving, count, age, price or discount) were not checked: no product facts file was given.',
    'Ingredient lists and warnings are not compared with your product facts or your label.',
    'Video and image content: text or claims inside images, video frames, on-screen graphics and audio are not read; only the document text is checked.',
    'Built-in paid-partnership tags and other platform labels: they are added by the platform, so whether one is shown, and how visibly, is not checked.',
    ...(fixedCount ? ['Automatic fixes are not re-checked yet: the edited text was not read again for new problems, and no check was run that the meaning stayed the same.'] : []),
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
  if (/^Keep as is$/.test(label)) return `The problem stays on the page (${issue.severity} severity).`;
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
      Object.assign(o, { examples, rewrite: null, rewrite_status: 'not written yet' });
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
  const why = main ? firstSentence(main.rule_summary) : pats[0] ? firstSentence(pats[0].description) : 'This wording matches a known problem pattern.';
  const pre = precedentsFor(rb, { ruleIds: issue.citation_ids, category: issue.category })[0] || null;
  const kind = pre?.agency === 'FTC' ? 'FTC case' : `${pre?.agency || ''} warning letter`;
  return {
    why: clean(why),
    precedent: pre ? { id: pre.id, sentence: `Similar language was cited in an ${kind} (${pre.company}, ${readableDate(pre.case_date)}).`, url: pre.source_url } : null,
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
export function buildReport({ doc, detection, fix, rb, product = null, channel, documentName, run = {}, requiredTexts = [], at, clientRules = [], company = null, voice = null, mismatches = null }) {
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
  // The whole sentence with the phrase marked, and the nearest heading (owner request 2026-12-04).
  const lineOf = (i) => {
    const f = detection.findings.find((x) => i.finding_ids.includes(x.id) && x.evidence_quote === i.quote) || detection.findings.find((x) => i.finding_ids.includes(x.id));
    return { issue_id: i.id, quote: i.quote, ...contextOf(doc, unitOf(i), i.quote || '', f?.offset ?? null), internal_location: i.location };
  };

  // Decision cards: one per claim (same rules + same wording = one card with all its locations),
  // and one grouped card for several decisions on the same footer line.
  // Earlier "Keep as is" choices the client asked us to remember (SPEC section 8). Applied only while valid:
  // same company, same wording and rule, at most 12 months old, and the rule not reviewed since.
  const keptEarlier = [];
  const askAgain = new Map();
  const earlier = new Map();
  for (const i of issues.filter((x) => x.state === 'needs_decision')) {
    const match = findChoice(clientRules, i, { company });
    if (!match) continue;
    const st = choiceStatus(match, { at, rb });
    const ref = match.id ? ` (reference ${match.id})` : '';
    if (st.status === 'expired') { askAgain.set(i.id, `Your earlier choice on this line (${readableDate(st.date)})${ref} is more than 12 months old, so we ask again.`); continue; }
    if (st.status === 'rule_reviewed') { askAgain.set(i.id, `The rule was reviewed on ${readableDate(st.reviewed)}, after your earlier choice on this line (${readableDate(st.date)})${ref}, so we ask again.`); continue; }
    if (!st.applies) continue;
    if (match.decision === 'keep') {
      // Keeping changes no text, so an earlier "Keep as is" is applied: the line is listed, not asked again.
      i.state = 'kept_earlier';
      keptEarlier.push({ issue_id: i.id, choice_id: match.id || null, label: plainLabel(i, rb), rule_ids: i.citation_ids, severity: i.severity, ...lineOf(i), decided_on: match.date, who: match.who || 'client',
        note: `Kept because of your earlier choice on ${readableDate(st.date)}${match.who ? ` by ${match.who}` : ''}.${match.id ? ` To undo it, ask for choice ${match.id} to be undone; it will then be asked again.` : ''}` });
    } else {
      // Any other earlier choice would change the text, so it is never applied automatically:
      // the card is shown with that choice pre-selected (closed list, SPEC Stage 5).
      earlier.set(i.id, match);
    }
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
    const prior = members.map((m) => earlier.get(m.id)).find(Boolean) || null;
    let preselected = options.findIndex((o) => o.recommended);
    if (prior) {
      if (prior.approved_wording) {
        options.splice(options.length - 1, 0, { label: `Use your approved wording: “${prior.approved_wording}”`, approved_wording: prior.approved_wording, recommended: false,
          risk: 'The wording you approved earlier. It replaces the line only after you confirm it here; it is not re-checked automatically yet.', remember_default: true });
      }
      const same = options.findIndex((o) => (prior.approved_wording ? o.approved_wording === prior.approved_wording : o.label === prior.option_label));
      const byDecision = options.findIndex((o) => !o.approved_wording && decisionOfLabel(o.label) === prior.decision);
      preselected = same >= 0 ? same : byDecision >= 0 ? byDecision : preselected;
    }
    return {
      id: `D${++n}`, number: n, label: footer ? 'Several problems on one footer line' : plainLabel(lead, rb), category: categoryOf(lead, rb), grouped: footer, group_reason: footer ? `${members.length} findings point to the same footer line; one decision covers them all.` : null,
      severity: members.some((m) => m.severity === 'high') ? 'high' : lead.severity,
      issue_ids: members.map((m) => m.id), rule_ids: [...new Set(members.flatMap((m) => m.citation_ids))],
      lines: members.map(lineOf),
      why, precedent,
      reasons: [...new Set([...members.map((m) => askAgain.get(m.id)).filter(Boolean), ...members.flatMap((m) => m.reasons).map(plainReason)])].map((x) => cap(clean(x))),
      contradiction: null,
      preselected,
      earlier_choice: prior ? { choice_id: prior.id || null, decision: prior.decision, option_label: prior.option_label || null, approved_wording: prior.approved_wording || null, date: prior.date, who: prior.who || null,
        note: `You chose “${options[preselected].label.replace(/^Use your approved wording: .*/, 'your approved wording')}” for this line on ${readableDate(String(prior.date).slice(0, 10))}${prior.who ? ` (${prior.who})` : ''}. It is pre-selected; nothing in your document changes until you confirm it.` } : null,
      options, remember_choice: options.find((o) => o.recommended).remember_default,
      softening_pending: options.some((o) => o.recommended && o.rewrite === null),
      confidence: Math.max(...members.map((m) => m.confidence || 0)),
    };
  }).sort((a, b) => (SEVERITY_ORDER[a.severity] ?? 3) - (SEVERITY_ORDER[b.severity] ?? 3));

  const fixed = issues.filter((i) => i.state === 'fixed').map((i) => {
    const e = fix.edits.find((x) => x.issue_id === i.id);
    const { why } = whyOf(i, rb);
    return { issue_id: i.id, edit_id: e?.id, edit_type: i.edit_type, label: plainLabel(i, rb), rule_ids: i.citation_ids, ...lineOf(i), where: i.edit_type === 'I1' ? 'End of the document' : lineOf(i).where,
      before: i.edit_type === 'I1' ? '' : e?.before, after: e?.after ?? '', what: plainFix(i.edit_type), why, status: NOT_RECHECKED, reaudit: i.reaudit };
  });
  // The required FDA statement is not an issue (owner request 2026-12-04). A finding on it is never counted;
  // when it says the statement contradicts a claim, the contradiction is described on that claim's card.
  const onStatement = issues.filter((i) => i.on_required_statement);
  const statementNotes = [];
  for (const i of onStatement) {
    const contradicts = categoryOf(i, rb) === 'disclaimer_no_cure';
    const targets = contradicts ? cards.filter((c) => DISEASE_CATEGORIES.has(c.category) || c.rule_ids.some((id) => SOFTEN.has(id))) : [];
    for (const c of targets) {
      c.contradiction = {
        statement: i.quote, issue_id: i.id,
        note: `Your FDA statement says the product is not intended to diagnose, treat, cure, or prevent any disease, but this line claims it does. The two contradict each other. Changing this line removes the contradiction; the statement itself stays as it is.`,
      };
    }
    statementNotes.push({ issue_id: i.id, rule_ids: i.citation_ids, quote: i.quote, ...lineOf(i), cards: targets.map((c) => c.id),
      note: targets.length ? `This flag is about the claims on decision${targets.length > 1 ? 's' : ''} ${targets.map((c) => c.number).join(', ')}; the contradiction is described there.`
        : contradicts ? 'A check found that your FDA statement may contradict a claim on the page, but no matching claim was found. The statement stays as it is.'
          : 'Your required FDA statement is never changed and is not counted as an issue.' });
  }
  const untouched = issues.filter((i) => i.state === 'left_untouched' && !i.on_required_statement).map((i) => ({ issue_id: i.id, label: plainLabel(i, rb), rule_ids: i.citation_ids, ...lineOf(i), reason: cap(clean(plainReason(i.reasons[0] || ''))) }));
  const worthALook = detection.findings.filter((f) => f.state === 'worth_a_look').map((f) => {
    const u = doc.units.find((x) => (f.unit_ids || [])[0] === x.id);
    return { finding_id: f.id, label: plainLabel({ citation_ids: [f.citation_id], category: f.category }, rb), rule_id: f.citation_id, quote: f.evidence_quote, ...contextOf(doc, u, f.evidence_quote || '', f.offset), internal_location: f.location, confidence: f.confidence,
      ...(f.adjudication && f.adjudication.verdict !== 'unverified' ? { second_check: { verdict: f.adjudication.verdict, why: f.adjudication.why } } : {}) };
  });
  // Stage 4: medium/low candidates the second check rejected. Not shown as issues; listed collapsed and kept in the record.
  const setAside = detection.findings.filter((f) => f.state === 'set_aside').map((f) => {
    const u = doc.units.find((x) => (f.unit_ids || [])[0] === x.id);
    return { finding_id: f.id, label: plainLabel({ citation_ids: [f.citation_id], category: f.category }, rb), rule_id: f.citation_id, severity: f.severity, quote: f.evidence_quote, ...contextOf(doc, u, f.evidence_quote || '', f.offset), internal_location: f.location, second_check: { verdict: 'reject', why: f.adjudication.why, evidence_quote: f.adjudication.evidence_quote } };
  });
  // Every candidate the second check saw, whatever the outcome (audit record).
  const secondCheckLog = detection.findings.filter((f) => f.adjudication).map((f) => ({ finding_id: f.id, quote: f.evidence_quote, location: f.location, severity: f.severity, ...f.adjudication, state_after: f.state }));
  // Context mismatches (step 8, consistency pass): code compared the page with the product facts. Never auto-fixed.
  // Same report gate: the quote must be in the document and the rule (FTC-FACT-01) in the rulebook.
  const contextMismatches = (mismatches || []).filter((m) => {
    const ok = doc.canonicalText.includes(m.quote) && citationExists(rb, 'FTC-FACT-01');
    if (!ok) gateDropped++;
    return ok;
  }).map((m) => ({
    id: m.id, kind: m.kind, category: m.category, label: plainLabel({ citation_ids: [], category: m.category }, rb), rule_ids: ['FTC-FACT-01'], quote: m.quote,
    ...contextOf(doc, doc.units.find((u) => u.id === m.unit_id), m.quote, m.offset), internal_location: m.location,
    page_value: m.page_value, fact: m.fact, fact_value: m.fact_value, note: m.note,
    options: [
      { label: 'Correct the page to match your product facts', recommended: true, risk: 'Check the label first: the page may be right and the facts file out of date.' },
      { label: 'The page is right: update the product facts', recommended: false, risk: 'The label and every other page must say the same.' },
      { label: 'Keep as is', recommended: false, risk: 'The page and the label disagree; buyers and regulators may notice.' },
    ],
  }));
  const docWords = doc.blocks.reduce((s, b) => s + words(b.text), 0);
  const counts = { fixed: fixed.length, decisions: cards.length, left_untouched: untouched.length, context_mismatches: contextMismatches.length };
  const issueCount = fixed.length + decisions.length + untouched.length + keptEarlier.length + contextMismatches.length;
  const cm = contextMismatches.length;
  return {
    meta: {
      document: documentName, format: doc.format, channel, channel_name: channelName(channel), product: product?.product_name || null,
      mode: RULES_ONLY_BANNER, rulebook_version: rb.version, rulebook_reviewed: rb.manifest?.last_reviewed || null,
      provider: run.provider || null, models: run.models || null, detection_run: run.run_id || null, generated_at: at, generated_readable: readableDate(at), rulebook_reviewed_readable: readableDate(rb.manifest?.last_reviewed),
      not_legal_advice: NOT_LEGAL_ADVICE, stale_rules: staleScopes(rb, new Date(at)).map((s) => s.message),
    },
    summary_line: `${issueCount} issue${issueCount === 1 ? '' : 's'}: ${counts.fixed} fixed automatically, ${decisions.length} need${decisions.length === 1 ? 's' : ''} your decision${cards.length !== decisions.length ? ` (${cards.length} card${cards.length === 1 ? '' : 's'})` : ''}, ${counts.left_untouched} left untouched${cm ? `, ${cm} fact${cm === 1 ? '' : 's'} that do${cm === 1 ? 'es' : ''} not match your product` : ''}${keptEarlier.length ? `, ${keptEarlier.length} kept because of your earlier choice` : ''}.`,
    counts: { ...counts, earlier_choice_cards: cards.filter((c) => c.earlier_choice).length, statement_findings: onStatement.length, kept_earlier: keptEarlier.length, decision_issues: decisions.length, worth_a_look: worthALook.length, set_aside: setAside.length, words: docWords, decisions_per_1000_words: docWords ? +(1000 * cards.length / docWords).toFixed(1) : 0, report_gate_dropped: gateDropped, file_level_failure: fix.summary.file_level_failure },
    decisions: cards, fixed, left_untouched: untouched, statement_notes: statementNotes, kept_earlier: keptEarlier, context_mismatches: contextMismatches, worth_a_look: worthALook, set_aside: setAside, second_check_log: secondCheckLog,
    not_checked: notChecked({ fixedCount: fixed.length, factsGiven: mismatches !== null && Boolean(product) }),
    voice: voice ? { fingerprint: voice.fingerprint, protected: voice.protected } : null,
    files: fix.out ? ['edited document (tracked changes in Word)', 'audit log (JSON and CSV)', 'report (web page)'] : ['audit log (JSON and CSV)', 'report (web page)'],
    audit_log: auditLog({ issues, fix, cards, at, keptEarlier, contextMismatches, where: (i) => (i.state === 'fixed' && i.edit_type === 'I1' ? 'End of the document' : lineOf(i).where) }),
  };
}

/**
 * The audit log (SPEC section 7, files 2): one entry per issue, append-only.
 * Fields: id, location, before, after, rule or precedent, reason, state, who decided, at.
 */
export function auditLog({ issues, fix, cards, at, keptEarlier = [], contextMismatches = [], where = (i) => i.location }) {
  const out = [];
  let n = 0;
  for (const i of issues) {
    const e = fix.edits.find((x) => x.issue_id === i.id);
    const card = cards.find((c) => c.issue_ids.includes(i.id) || c.contradiction?.issue_id === i.id);
    out.push({
      id: `A${String(++n).padStart(3, '0')}`, issue_id: i.id, finding_ids: i.finding_ids, edit_id: e?.id || null,
      location: where(i), internal_location: i.location, edit_type: i.edit_type || null, before: e ? e.before : i.quote, after: e ? e.after : '',
      rule_or_precedent: i.citation_ids.join(' '),
      reason: clean(i.state === 'fixed' ? `${plainFix(i.edit_type)} ${NOT_RECHECKED}.` : i.state === 'kept_earlier' ? 'Kept because of your earlier choice.'
        : i.on_required_statement && card ? `${plainReason(i.reasons[0])} The contradiction is described on decision ${card.number}.` : plainReason(i.reasons[0] || '')),
      state: { fixed: 'Fixed', needs_decision: 'Needs decision', left_untouched: 'Left untouched', kept_earlier: 'Kept (earlier choice)' }[i.state],
      who_decided: i.state === 'fixed' ? 'tool (automatic fix)' : i.state === 'left_untouched' ? 'tool (left untouched)'
        : i.state === 'kept_earlier' ? (() => { const k = keptEarlier.find((x) => x.issue_id === i.id); return `${k.who} (earlier choice, ${k.decided_on.slice(0, 10)})`; })()
        : `awaiting your decision${card ? ` (decision ${card.number})` : ''}`,
      at,
    });
  }
  for (const m of contextMismatches) {
    out.push({ id: `A${String(++n).padStart(3, '0')}`, issue_id: m.id, finding_ids: [], edit_id: null, location: m.where, internal_location: m.internal_location, edit_type: null,
      before: m.quote, after: '', rule_or_precedent: 'FTC-FACT-01', reason: clean(`${m.note} Never changed automatically.`), state: 'Context mismatch', who_decided: 'awaiting your decision', at });
  }
  return out;
}

const CSV_FIELDS = ['id', 'issue_id', 'edit_id', 'location', 'before', 'after', 'rule_or_precedent', 'reason', 'state', 'who_decided', 'at'];
export function auditCsv(entries) {
  const q = (v) => { const s = String(v ?? ''); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return [CSV_FIELDS.join(','), ...entries.map((e) => CSV_FIELDS.map((k) => q(e[k])).join(','))].join('\r\n') + '\r\n';
}
