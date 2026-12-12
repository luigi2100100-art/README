// Step 7: the report and the audit log (SPEC section 7, Stage 8). Code only, no model calls.
// Every text written here is ours; document text appears only as quoted lines.
import { citationExists, precedentsFor, staleScopes } from '../rulebook.js';
import { QUALIFIER, norm } from '../detect/detect.js';
import { clean, SOFTEN } from '../fix/plan.js';
import { findChoice, choiceStatus, decisionOf as decisionOfLabel } from '../memory/store.js';
import { compareWithSources } from '../sources/bands.js';
import { plainLabel, plainReason, plainFix, readableDate, contextOf, categoryOf, channelName, DISEASE_CATEGORIES, NOT_RECHECKED } from './plain.js';
import { isDiseaseOrDrug, SOURCE_SIGNS } from '../detect/severity.js';
import { claimCore, wordsOf } from '../detect/repetition.js';

export const NOT_LEGAL_ADVICE = 'This report is an automated risk screen. It is not legal advice.';
export const SOURCE_RESULT = {
  says_more: 'This sentence says more than your source',
  no_change: 'No difference found by this check. This does not say your source is enough evidence',
  unverified: 'Not checked: the answer could not be verified against your source (Needs decision)',
};
export const SOURCES_BANNER = 'Claims compared with your claim ledger by wording only. A match does not say your source is enough evidence.';
export const RULES_ONLY_BANNER = 'Rules-only mode: claims not checked against your sources. Upload your research brief to add this.';
const SEVERITY_ORDER = { high: 0, medium: 1, low: 2 };

/** What this run did not check (shown on every report). */
// The first option of a context mismatch, by kind (step 8 part 1: ingredients, allergens, warnings).
const FIRST_OPTION = {
  ingredient: 'Remove the ingredient from the page, or add it to your product facts if the label lists it',
  free_from: 'Remove or correct the "free from" line so it matches your label',
  warning: 'Remove or change the line so it agrees with your label warning',
};
export function notChecked({ fixedCount = 0, factsGiven = false, sourcesUsed = false } = {}) {
  return [
    sourcesUsed ? 'Claims and your sources: claims were compared with your claim ledger by wording only, in code. Whether a source is enough evidence for a claim is not judged, and a claim worded differently from your ledger is only offered as a possible match for you to confirm.'
      : 'Claims were not checked against your sources (Rules-only mode).',
    factsGiven ? 'Product facts: doses, serving sizes, counts, minimum age, prices and discounts were compared with your product facts. A number is compared only when the words next to it make clear what it is.'
      : 'Context mismatches (a wrong dose, serving, count, age, price or discount) were not checked: no product facts file was given.',
    factsGiven ? 'Ingredients, allergens and warnings: lines that say the product contains an ingredient, "free from", "no X", vegan or vegetarian lines, and safety lines ("safe for everyone", "no side effects") were compared with the ingredients, allergens and warnings in your product facts. Quoted text, questions and sentences about studies are skipped, and only ingredient names the tool knows are checked.'
      : 'Ingredient lists, allergens and warnings were not compared: no product facts file was given.',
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

/** Testimonial and before/after rules: the line is a customer's own words (owner decision 2026-12-11). */
export const TESTIMONIAL_RULES = new Set(['FTC-TEST-01', 'FTC-BA-01', 'FDA-DIS-04', 'PAT-02']);
const TYPICAL_RESULTS_RULES = new Set(['FTC-TEST-01', 'FTC-BA-01']);

/**
 * Options for a card whose primary rule is about a testimonial or before/after line. Removing the line is recommended;
 * the second option comes from the rule's own fix patterns: keep it with a typical-results disclosure (results rules),
 * or replace it with a testimonial about taste, label or routine (disease testimonials). No rewrite is written for these
 * cards: a customer's words are removed or disclosed, never rewritten.
 */
function testimonialOptions(issue, rb) {
  const primary = issue.citation_ids[0];
  const fix = [rb.ruleById[primary]?.fix_patterns || [], rb.patterns.find((p) => p.id === primary)?.usual_fix || []].flat();
  const fixText = fix.flatMap(choicesOf).map(clean);
  const removal = fixText.find((c) => /^Remove/i.test(c)) || 'Remove the line';
  const second = TYPICAL_RESULTS_RULES.has(primary)
    ? { label: `Keep it with a typical-results disclosure: ${(fixText.find((c) => !/^Remove/i.test(c)) || 'add the generally expected results with evidence').replace(/^./, (x) => x.toLowerCase())}`, typical_results: true,
      risk: 'You need evidence of what people generally achieve, stated clearly next to the testimonial. Without that evidence, remove the line.' }
    : { label: 'Replace it with a testimonial about taste, label or routine', risk: 'Use a real customer statement that names no disease, condition or drug.' };
  const del = (issue.options || []).find((o) => o.preview);
  const opts = [
    { label: `Remove the line (${removal.replace(/^./, (x) => x.toLowerCase())})`, recommended: true, risk: clean(riskOf('Remove', issue)), ...(del ? { preview: del.preview } : {}) },
    { recommended: false, ...second },
    { label: 'Keep as is', recommended: false, risk: clean(riskOf('Keep as is', issue)) },
  ];
  for (const o of opts) o.remember_default = !(o.label === 'Keep as is' && issue.severity === 'high');
  return opts;
}

/** Options for a card: the governing rule's fix patterns (split into choices), at most 2, then "Keep as is". Exactly one recommended. */
export function cardOptions(issue, rb) {
  if (TESTIMONIAL_RULES.has(issue.citation_ids[0])) return testimonialOptions(issue, rb);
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

// Claim phrases (one place for the rule): src/detect/repetition.js.
export { claimCore };

/** Card order for the primary rule: disease or drug first, then severity, then rule type, then a rule before a pattern. */
const TIERS = [
  ['safety_overclaim', 'ingredient_status', 'platform_unapproved_substance', 'fda_approval_claim'],
  ['study_mismatch', 'substantiation_level'],
  ['unsupported_claim', 'structure_function', 'implied_claim', 'testimonial_result', 'before_after', 'traditional_use', 'platform_weight_claims', 'platform_body_image'],
  ['headline_vs_fine_print', 'hidden_subscription_terms', 'endorsement_disclosure', 'expert_endorsement', 'missing_disclaimer', 'disclaimer_placement', 'fake_reviews', 'third_party_literature', 'made_in_usa', 'fake_urgency', 'context_mismatch', 'disclaimer_no_cure', 'platform_age_targeting', 'platform_clickbait', 'platform_restricted_drug_terms'],
  ['repeated_hedged_claim'],
];
export function primaryRank(f, rb) {
  if (isDiseaseOrDrug(f)) return (rb.ruleById[f.citation_id] ? 0 : 1);
  const sev = SEVERITY_ORDER[f.severity] ?? 3;
  const isRule = Boolean(rb.ruleById[f.citation_id]);
  const tier = isRule ? TIERS.findIndex((t) => t.includes(f.category)) : -1;
  // Reading patterns come after every rule type of the same severity.
  return 10 + sev * 100 + (isRule ? (tier < 0 ? TIERS.length : tier) : TIERS.length + 1) * 10;
}

/** The claim lines a disclaimer contradicts: lines the finding names, or claims quoted in its reasons that code finds in the document. */
export function contradictedClaims(doc, unit, findings) {
  const ids = new Set(findings.flatMap((f) => f.related_unit_ids || []));
  for (const f of findings) {
    for (const why of [f.why, f.adjudication?.why]) {
      for (const m of String(why || '').matchAll(/['‘“"]([^'’”"]{15,})['’”"]/g)) {
        const q = norm(m[1]);
        const hit = doc.units.find((u) => u.id !== unit.id && norm(u.text).includes(q));
        if (hit) ids.add(hit.id);
      }
    }
  }
  ids.delete(unit.id);
  return doc.units.filter((u) => ids.has(u.id) && !QUALIFIER.test(u.text));
}

/**
 * Build the report for one document.
 * @returns report object (also the source of the HTML page and the audit log).
 */
export function buildReport({ doc, detection, fix, rb, product = null, channel, documentName, run = {}, requiredTexts = [], at, clientRules = [], company = null, voice = null, mismatches = null, sources = null }) {
  // Report gate: never show an item whose quote is not in the document or whose ids are not in the rulebook.
  let gateDropped = 0;
  const passes = (i) => {
    const okIds = i.citation_ids.every((id) => citationExists(rb, id));
    const okQuote = !i.quote || doc.canonicalText.includes(i.quote);
    if (!okIds || !okQuote) gateDropped++;
    return okIds && okQuote;
  };
  const issues = fix.issues.filter(passes).map((i) => ({ ...i }));
  const unitOf = (i) => i.anchor_unit || doc.units.find((u) => detection.findings.some((f) => i.finding_ids.includes(f.id) && (f.unit_ids || [])[0] === u.id));
  const blockOf = (i) => { const u = unitOf(i); return u ? doc.blockById[u.blockId] : null; };
  // The whole sentence with the phrase marked, and the nearest heading (owner request 2026-12-04).
  const lineOf = (i) => {
    const f = detection.findings.find((x) => i.finding_ids.includes(x.id) && x.evidence_quote === i.quote) || detection.findings.find((x) => i.finding_ids.includes(x.id));
    if (i.anchor_unit) return { issue_id: i.id, quote: i.anchor_quote, ...contextOf(doc, i.anchor_unit, i.anchor_quote, null), internal_location: i.anchor_unit.location };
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
  const findingsOf = (i) => detection.findings.filter((f) => i.finding_ids.includes(f.id));

  // A disclaimer line that contradicts a claim is not its own card (owner decision 2026-12-11): it becomes a note
  // on the card of the claim it contradicts. A disclaimer that contradicts no claim keeps its own card.
  const disclaimerNotes = new Map(); // claim unit id -> [{ issue, line }]
  for (const i of decisions) {
    const u = unitOf(i);
    if (!u || !QUALIFIER.test(u.text)) continue;
    const targets = contradictedClaims(doc, u, findingsOf(i));
    if (!targets.length) continue;
    i.contradicts_units = targets.map((t) => t.id);
  }
  const claimCards = decisions.filter((i) => !i.contradicts_units);
  for (const i of decisions.filter((x) => x.contradicts_units)) {
    const line = lineOf(i);
    const host = claimCards.find((c) => i.contradicts_units.includes(unitOf(c)?.id));
    if (host) { if (!disclaimerNotes.has(host.id)) disclaimerNotes.set(host.id, []); disclaimerNotes.get(host.id).push({ issue: i, line }); continue; }
    // The claim it contradicts has no card yet: the card is about the claim line, with the disclaimer quoted under it.
    const claim = doc.units.find((x) => x.id === i.contradicts_units[0]);
    const anchored = { ...i, anchor_unit: claim, anchor_quote: claim.text.replace(/^[\s\-–—•*]+/, '').trim(), disclaimer_line: line };
    claimCards.push(anchored);
    disclaimerNotes.set(anchored.id, [{ issue: i, line }]);
  }

  // One card per claim (owner decision 2026-12-11): lines merge only when they carry the same claim and the same
  // claim type; a disease or drug claim never merges with another kind. Footer lines keep their own grouped card.
  const claimTypeOf = (i) => (detection.claims || []).find((c) => c.unit_id === unitOf(i)?.id)?.claim_type || null;
  const kindOf = (i) => (findingsOf(i).some(isDiseaseOrDrug) ? 'disease_or_drug' : 'other');
  const phraseOf = (i) => findingsOf(i).map((f) => claimCore(f.evidence_quote)).filter(Boolean).sort((a, b) => a.length - b.length)[0] || null;
  const sentenceNorm = (i) => ` ${wordsOf(unitOf(i)?.text || i.quote || '').join(' ')} `;
  const groups = new Map();
  const parent = new Map(claimCards.map((i) => [i.id, i.id]));
  const find = (x) => (parent.get(x) === x ? x : find(parent.get(x)));
  const footerKey = (i) => { const u = unitOf(i); const b = u ? doc.blockById[u.blockId] : null; return b && isFooterLine(doc, b, requiredTexts) ? `footer:${b.id}` : null; };
  const plain = claimCards.filter((i) => !footerKey(i) && !i.document_level && unitOf(i));
  for (let x = 0; x < plain.length; x++) for (let y = x + 1; y < plain.length; y++) {
    const a = plain[x], b = plain[y];
    if (kindOf(a) !== kindOf(b)) continue;
    // Lines detection joined as the same claim (or the same repeated sentence) share one card, whatever their claim type.
    const ga = new Set(findingsOf(a).map((f) => f.claim_group).filter(Boolean));
    if (findingsOf(b).some((f) => f.claim_group && ga.has(f.claim_group))) { parent.set(find(b.id), find(a.id)); continue; }
    if (claimTypeOf(a) !== claimTypeOf(b)) continue;
    const pa = phraseOf(a), pb = phraseOf(b);
    if ((pa && sentenceNorm(b).includes(` ${pa} `)) || (pb && sentenceNorm(a).includes(` ${pb} `))) parent.set(find(b.id), find(a.id));
  }
  for (const i of claimCards) {
    const key = footerKey(i) || (plain.includes(i) ? `claim:${find(i.id)}` : `issue:${i.id}`);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(i);
  }
  let n = 0;
  const cards = [...groups.entries()].map(([key, members]) => {
    // Every location stays listed, in reading order.
    members.sort((a, b) => (unitOf(a)?.offset ?? 0) - (unitOf(b)?.offset ?? 0));
    // One primary rule: a disease or drug finding first, then the highest severity, then the rule type, then confidence.
    const all = members.flatMap((m) => findingsOf(m).map((f) => ({ f, m })));
    all.sort((a, b) => primaryRank(a.f, rb) - primaryRank(b.f, rb) || (b.f.adjudication?.confidence ?? b.f.confidence ?? 0) - (a.f.adjudication?.confidence ?? a.f.confidence ?? 0));
    const primary = all[0]?.f;
    const others = [...new Set([...all.map((x) => x.f.citation_id), ...members.flatMap((m) => m.citation_ids)])].filter((id) => id !== primary?.citation_id);
    const ruleIds = primary ? [primary.citation_id, ...others] : [...new Set(members.flatMap((m) => m.citation_ids))];
    const lead0 = all[0]?.m || members[0];
    const severity = primary ? (members.some((m) => m.severity === 'high') || primary.severity === 'high' ? 'high' : primary.severity) : (members.some((m) => m.severity === 'high') ? 'high' : lead0.severity);
    const lead = { ...lead0, citation_ids: ruleIds, category: primary?.category || lead0.category, severity };
    const footer = key.startsWith('footer:') && members.length > 1;
    const { why, precedent } = whyOf(lead, rb);
    const options = cardOptions(lead, rb);
    // A repetition card: the code repetition check (one sentence on 3 or more lines) raised it.
    const repetition = all.some((x) => x.f.pass === 'code-repeat' || x.f.citation_id === 'PAT-08');
    // "Keep it once": the same claim on two or more lines (never for a disease or drug claim). The card says which occurrence stays.
    let keepOnce = null;
    if (!footer && members.length >= 2 && primary && !isDiseaseOrDrug(primary) && !TESTIMONIAL_RULES.has(primary.citation_id)) {
      const withSource = members.find((m) => { const u = unitOf(m); return u && SOURCE_SIGNS.some((sg) => sg.re.test(doc.blockById[u.blockId]?.text || '')); });
      const stays = withSource || members[0];
      const stayLine = lineOf(stays);
      keepOnce = {
        stays: { issue_id: stays.id, where: stayLine.where, sentence: stayLine.sentence },
        removed: members.filter((m) => m !== stays).map((m) => { const l = lineOf(m); return { issue_id: m.id, where: l.where, sentence: l.sentence }; }),
        why: withSource ? 'it is the one next to your cited source' : 'it is the first time the claim appears',
      };
      // A repetition card offers "keep once" as the recommended choice (owner decision 2026-12-11); it gets no rewrite.
      const opt = { label: `Keep the claim once, with clear limits: keep the line ${stayLine.where.replace(/^Under/, 'under')} and remove the other ${members.length - 1}`,
        keep_once: true, recommended: repetition, risk: clean(`Removes ${members.length - 1} repeat${members.length > 2 ? 's' : ''} of the claim; the kept line still needs wording your evidence supports.`), remember_default: true };
      const keepAsIs = options.findIndex((o) => o.label === 'Keep as is');
      const nonKeep = options.filter((o) => o.label !== 'Keep as is');
      const drop = nonKeep.length >= 2 ? options.findIndex((o, k) => k > 0 && o.label !== 'Keep as is' && !o.recommended) : -1;
      if (repetition) for (const o of options) o.recommended = false;
      if (drop >= 0) options.splice(drop, 1, opt); else options.splice(keepAsIs, 0, opt);
    }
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
      id: `D${++n}`, number: n, label: footer ? 'Several problems on one footer line' : plainLabel(lead, rb), category: categoryOf(lead, rb), grouped: footer,
      group_reason: footer ? `${members.length} findings point to the same footer line; one decision covers them all.` : members.length > 1 ? `The same claim appears on ${members.length} lines; one decision covers them all.` : null,
      severity, primary_rule: ruleIds[0],
      also_applies: ruleIds.slice(1).map((id) => { const r = rb.ruleById[id] || rb.patterns.find((p) => p.id === id); return { rule_id: id, label: plainLabel({ citation_ids: [id], category: r?.category }, rb), why: clean(firstSentence(r?.rule_summary || r?.description || '')) }; }),
      issue_ids: [...members.map((m) => m.id), ...members.flatMap((m) => (disclaimerNotes.get(m.id) || []).map((d) => d.issue.id))],
      rule_ids: ruleIds,
      lines: members.map(lineOf),
      keep_once: keepOnce,
      repetition,
      contradicting_lines: members.flatMap((m) => (disclaimerNotes.get(m.id) || []).map(({ issue, line }) => ({ issue_id: issue.id, rule_ids: issue.citation_ids, quote: line.quote, sentence: line.sentence, mark: line.mark, where: line.where,
        note: 'This line takes back what the claim on this card says. The two contradict each other; deciding on the claim settles both.' }))),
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
  // A repetition the code check set aside (not a benefit claim) has no second check: its reason is the repetition
  // question's answer. It is listed once per sentence, with every line (owner decision 2026-12-11).
  const setAside = [];
  const repeatEntry = new Map();
  for (const f of detection.findings.filter((x) => x.state === 'set_aside')) {
    const u = doc.units.find((x) => (f.unit_ids || [])[0] === x.id);
    const ctx = contextOf(doc, u, f.evidence_quote || '', f.offset);
    if (f.pass === 'code-repeat' && f.claim_group) {
      const line = { finding_id: f.id, where: ctx.where, sentence: ctx.sentence, internal_location: f.location };
      if (repeatEntry.has(f.claim_group)) { const e = repeatEntry.get(f.claim_group); e.finding_ids.push(f.id); e.lines.push(line); e.repeat_count = e.lines.length; continue; }
      const note = (detection.repetition || []).find((n) => n.group === f.claim_group);
      const e = { finding_id: f.id, finding_ids: [f.id], label: plainLabel({ citation_ids: [f.citation_id], category: f.category }, rb), rule_id: f.citation_id, severity: f.severity, quote: f.evidence_quote, ...ctx, internal_location: f.location,
        repeat_count: 1, lines: [line],
        second_check: { verdict: 'not a benefit claim', why: note?.why || 'The repeated sentence does not promise a benefit to the customer.', ...(note?.disagreement ? { disagreement: note.disagreement } : {}) } };
      repeatEntry.set(f.claim_group, e);
      setAside.push(e);
      continue;
    }
    setAside.push({ finding_id: f.id, label: plainLabel({ citation_ids: [f.citation_id], category: f.category }, rb), rule_id: f.citation_id, severity: f.severity, quote: f.evidence_quote, ...ctx, internal_location: f.location,
      second_check: f.adjudication ? { verdict: 'reject', why: f.adjudication.why, evidence_quote: f.adjudication.evidence_quote } : { verdict: 'none', why: f.why || '' } });
  }
  // Every candidate the second check saw, whatever the outcome (audit record).
  // Step 8 source check: what the company's own source says next to each sentence that was checked (record only;
  // it can only have raised a finding). Wording only: never a statement that the source is enough evidence.
  const sourceCheckLog = detection.findings.filter((f) => f.source_check).map((f) => {
    const u = doc.units.find((x) => (f.unit_ids || [])[0] === x.id);
    const s = f.source_check;
    return { finding_id: f.id, rule_id: f.citation_id, state_after: f.state, ...contextOf(doc, u, f.evidence_quote || '', f.offset), verdict: s.verdict,
      result: s.verdict === 'says_more' ? SOURCE_RESULT.says_more : s.verdict === 'no_change' ? SOURCE_RESULT.no_change : SOURCE_RESULT.unverified,
      relation: s.relation || null, page_quote: s.page_quote || null, source_quote: s.source_quote || null, why: s.why || s.reason || null,
      passage: s.passage || null, passages: s.passages || [] };
  });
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
      { label: FIRST_OPTION[m.kind] || 'Correct the page to match your product facts', recommended: true, risk: 'Check the label first: the page may be right and the facts file out of date.' },
      { label: 'The page is right: update the product facts', recommended: false, risk: 'The label and every other page must say the same.' },
      { label: 'Keep as is', recommended: false, risk: 'The page and the label disagree; buyers and regulators may notice.' },
    ],
  }));
  // Claims and your sources (step 8 part 4): the page's claims compared with the company's ledger, by wording, in code.
  const sourcesUsed = Boolean(sources?.entries?.length);
  const claimsAndSources = sourcesUsed ? compareWithSources({ doc, claims: detection.claims || [], findings: detection.findings || [], entries: sources.entries, decisions: sources.decisions || [], product,
    where: (u) => contextOf(doc, u, '', null).where }).filter((r) => doc.canonicalText.includes(r.claim)) : [];
  const docWords = doc.blocks.reduce((s, b) => s + words(b.text), 0);
  const counts = { fixed: fixed.length, decisions: cards.length, left_untouched: untouched.length, context_mismatches: contextMismatches.length };
  const issueCount = fixed.length + decisions.length + untouched.length + keptEarlier.length + contextMismatches.length;
  const cm = contextMismatches.length;
  return {
    meta: {
      document: documentName, document_sha256: doc.sha256 || null, format: doc.format, channel, channel_name: channelName(channel), product: product?.product_name || null,
      mode: sourcesUsed ? SOURCES_BANNER : RULES_ONLY_BANNER, rulebook_version: rb.version, rulebook_reviewed: rb.manifest?.last_reviewed || null,
      provider: run.provider || null, models: run.models || null, detection_run: run.run_id || null, generated_at: at, generated_readable: readableDate(at), rulebook_reviewed_readable: readableDate(rb.manifest?.last_reviewed),
      not_legal_advice: NOT_LEGAL_ADVICE, stale_rules: staleScopes(rb, new Date(at)).map((s) => s.message),
      // The company's stored sources and ledger, with the versions this report used (step 8 parts 2-3). Not yet used to
      // check claims: the support check and bands come later (part 4), so the report stays in Rules-only mode.
      sources: sources ? { store_version: sources.store_version, ledger_version: sources.ledger_version ?? 0, ledger_entries: sources.ledger_entries ?? 0,
        files: sources.sources.map((s) => ({ id: s.id, name: s.name, kind: s.kind, version: s.version, sha256: s.sha256 })) } : null,
    },
    summary_line: `${issueCount} issue${issueCount === 1 ? '' : 's'}: ${counts.fixed} fixed automatically, ${decisions.length} need${decisions.length === 1 ? 's' : ''} your decision${cards.length !== decisions.length ? ` (${cards.length} card${cards.length === 1 ? '' : 's'})` : ''}, ${counts.left_untouched} left untouched${cm ? `, ${cm} fact${cm === 1 ? '' : 's'} that do${cm === 1 ? 'es' : ''} not match your product` : ''}${keptEarlier.length ? `, ${keptEarlier.length} kept because of your earlier choice` : ''}.`,
    counts: { ...counts, earlier_choice_cards: cards.filter((c) => c.earlier_choice).length, statement_findings: onStatement.length, kept_earlier: keptEarlier.length, decision_issues: decisions.length, worth_a_look: worthALook.length, set_aside: setAside.length, words: docWords, decisions_per_1000_words: docWords ? +(1000 * cards.length / docWords).toFixed(1) : 0, report_gate_dropped: gateDropped, file_level_failure: fix.summary.file_level_failure },
    decisions: cards, fixed, left_untouched: untouched, statement_notes: statementNotes, kept_earlier: keptEarlier, context_mismatches: contextMismatches, worth_a_look: worthALook, set_aside: setAside, second_check_log: secondCheckLog, source_check_log: sourceCheckLog,
    claims_and_sources: claimsAndSources,
    not_checked: notChecked({ fixedCount: fixed.length, factsGiven: mismatches !== null && Boolean(product), sourcesUsed }),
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
