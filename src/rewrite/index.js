// Step 6, model part: softened or narrowed wording for decision cards (owner plan approved 2026-12-11).
// Per card: one rewrite call (3 candidates) -> code checks -> new-claim check -> re-audit -> voice check.
// Code picks the first candidate that passes every check; a candidate that fails is dropped, never fixed by hand.
// If none passes, the card has no wording and stays "Needs decision" with its options. Nothing is applied to the
// document here: the wording is shown as an option, and the client decides.
import { intake, parseDocument } from '../index.js';
import { norm, elementOf, detectDocument } from '../detect/detect.js';
import { adjudicateDocument } from '../detect/adjudicate.js';
import { SOURCE_SIGNS } from '../detect/severity.js';
import { REWRITE_SYSTEM, rewriteUser, rewriteSchema, CLAIM_CHECK_SYSTEM, claimCheckUser, claimCheckSchema, claimExamples, VOICE_SYSTEM, voiceUser, voiceSchema } from './prompts.js';
import { candidateChecks, passes, benefitWords, citationsIn, addedWords, fromSource, splitMarker, perceivedEffectAdded, certaintyDropped, lengthRule, lengthText } from './checks.js';
import { claimCore } from '../report/build.js';

/** Which wording a card gets, by its primary rule. Other rules get no rewrite (their options stay as they are). */
export const KIND_BY_RULE = {
  soften: ['FDA-DIS-01', 'FDA-DIS-02', 'FDA-DIS-06', 'FDA-INT-01', 'TT-HC-01', 'META-HW-02', 'PAT-01'],
  narrow: ['FTC-SUB-01', 'FTC-SUB-02', 'FTC-SUB-03', 'FTC-NET-01', 'FTC-DISC-01', 'PAT-04', 'PAT-05', 'PAT-03', 'TT-WM-01'],
  limits: ['FTC-QUAL-01', 'PAT-08'],
};
/** Testimonial and before/after cards get no rewrite at all (owner decision 2026-12-11): a customer's words are removed or disclosed, never rewritten. */
export const NO_REWRITE = new Set(['FTC-TEST-01', 'FTC-BA-01', 'FDA-DIS-04']);
export const kindOf = (ruleId) => NO_REWRITE.has(ruleId) ? null : Object.keys(KIND_BY_RULE).find((k) => KIND_BY_RULE[k].includes(ruleId)) || null;
export const NARROW_NOTE = 'Check that your source covers this wording';
export const SOURCE_NARROW_NOTE = 'Narrower than your original claim. Check that your source covers this wording';
export const ADD_SOURCE_OPTION = 'Keep as is, and add a source that covers it';
/** The option that carries a removal wording (owner decision 2026-12-11). */
export const REMOVE_OPTION = 'Removes the claim. Uses only your own page text';
/** Shown with every suggested wording in the report. */
export const WORDING_LABEL = 'Suggested wording. Review before use';
// Claim types that make a benefit claim: none may remain in a removal wording.
export const BENEFIT_TYPES = new Set(['structure_function', 'disease', 'safety', 'comparative', 'scientific_support', 'testimonial']);
const RETRIES = 2;

/** The document line a card's wording is written for: the line that stays (keep it once), else the first line. */
function targetOf(card, doc) {
  const line = card.keep_once ? card.lines.find((l) => l.issue_id === card.keep_once.stays.issue_id) || card.lines[0] : card.lines[0];
  if (!line?.sentence) return null;
  const want = norm(line.sentence);
  const unit = doc.units.find((u) => norm(u.text.trim()) === want) || doc.units.find((u) => norm(u.text).includes(want));
  return unit ? { line, unit } : null;
}

// A citation inside a sentence: a parenthesis with a year, "Author et al. (year)", or a named position stand.
const CITATION_TEXT = /\([^()]*\b(?:19|20)\d\d[a-z]?\s*\)|\b[A-Z][\w-]+(?: and [A-Z][\w-]+)? et al\.?(?: \((?:19|20)\d\d\))?|\b(?:the )?(?:[A-Z][\w-]+ )+position stand\b/g;
const blockIndex = (doc, u) => doc.blocks.findIndex((b) => b.id === u.blockId);
const cited = (t) => SOURCE_SIGNS.some((s) => s.re.test(t));

/**
 * A source for the claim (Part 6). `near`: a cited paragraph within two paragraphs of the claim (this decides the
 * evidence-first recommendation, as before). `text`: up to 3 whole cited sentences for the rewrite prompt, never cut,
 * so the group and conditions they name (population words) reach the model: sentences that share a word with the claim
 * first, then the nearest ones within three paragraphs. A bare citation without a statement is not a source sentence.
 */
export function sourceNear(doc, unit, claim = unit.text) {
  const i = blockIndex(doc, unit);
  let near = false;
  for (const d of [0, -1, 1, -2, 2]) { const b = doc.blocks[i + d]; if (b && cited(b.text)) near = true; }
  const claimWords = (claimCore(claim) || norm(claim)).split(' ').filter((w) => w.length > 3).map((w) => w.slice(0, Math.max(4, Math.min(6, w.length - 1))));
  const found = doc.units.filter((u) => u.id !== unit.id && cited(u.text))
    .map((u) => ({ u, dist: Math.abs(blockIndex(doc, u) - i), overlap: claimWords.filter((w) => norm(u.text).includes(w)).length,
      statement: (u.text.replace(CITATION_TEXT, ' ').match(/[A-Za-z]{2,}/g) || []).length >= 4 }))
    .filter((x) => x.statement && (x.overlap > 0 || x.dist <= 3))
    .sort((a, b) => (b.overlap > 0) - (a.overlap > 0) || a.dist - b.dist || b.overlap - a.overlap)
    .slice(0, 3)
    .sort((a, b) => a.u.offset - b.u.offset);
  return { near, text: found.length ? found.map((x) => x.u.text.trim()).join('\n') : null, sentences: found.map((x) => x.u.id) };
}

/** A repetition card: one sentence repeated on 3 or more lines (the code repetition check) or the repetition pattern PAT-08. */
export const isRepetitionCard = (card) => Boolean(card.repetition) || (card.rule_ids || []).includes('PAT-08');

/**
 * Whether a source sentence on the page supports the claim (owner decision 2026-12-11): there is a cited source sentence
 * for it, and that sentence names at least one of the claim's benefit words. A claim with no benefit word left to check
 * counts as supported when a source sentence is found.
 */
export function supportOf(doc, unit, quote, product = null) {
  const src = sourceNear(doc, unit, quote);
  if (!src.text) return { src, supported: false, why: 'no source sentence on the page' };
  const benefit = benefitWords(quote, { exclude: [product?.product_name, product?.brand, product?.name].filter(Boolean) });
  if (!benefit.length) return { src, supported: true, why: 'a source sentence is on the page' };
  const missing = fromSource(benefit, src.text);
  return missing.length < benefit.length
    ? { src, supported: true, why: `the source sentences name "${benefit.filter((w) => !missing.includes(w)).join('", "')}"` }
    : { src, supported: false, why: `the source sentences on the page do not name "${benefit.join('", "')}"` };
}

/**
 * Cards that get wording, with what is needed to write it. A substantiation or hedge card whose claim no source sentence
 * on the page supports gets a removal ("remove"), never a hedged or narrowed version of the claim.
 */
export function rewriteTargets(rep, doc, product = null) {
  const out = [];
  for (const card of rep.decisions) {
    const base = kindOf(card.primary_rule || card.rule_ids[0]);
    if (!base || card.grouped) continue;
    // A repetition card (the same claim on several lines) gets no rewrite: it offers "keep once" instead (owner decision 2026-12-11).
    if (isRepetitionCard(card)) continue;
    const t = targetOf(card, doc);
    if (!t) continue;
    if (base === 'soften') { out.push({ card, kind: base, base_kind: base, ...t, source: null, sourceNear: false, support: null }); continue; }
    const sup = supportOf(doc, t.unit, t.line.quote || t.unit.text, product);
    const kind = sup.supported ? base : 'remove';
    out.push({ card, kind, base_kind: base, ...t, source: sup.supported ? sup.src.text : null, sourceNear: Boolean(sup.src.near), support: { supported: sup.supported, why: sup.why } });
  }
  return out;
}

function headingOf(doc, unit) {
  const i = doc.blocks.findIndex((b) => b.id === unit.blockId);
  for (let k = i; k >= 0; k--) if (/^h\d$/.test(doc.blocks[k].kind) && doc.blocks[k].text.trim()) return doc.blocks[k].text.trim();
  return '';
}
const blockOf = (doc, unit) => doc.blockById[unit.blockId];
const editedBlock = (doc, unit, text) => { const b = blockOf(doc, unit); return b.text.slice(0, unit.start) + text + b.text.slice(unit.end); };
const sentenceText = (unit) => unit.text.trim();
/** Replace the sentence but keep its surrounding spaces. */
const replacement = (unit, text) => { const lead = unit.text.length - unit.text.trimStart().length; const tail = unit.text.length - unit.text.trimEnd().length; return unit.text.slice(0, lead) + text + unit.text.slice(unit.text.length - tail); };

/**
 * New-claim check (Part 3): the model lists the claims and how each candidate claim relates to the original; code verifies
 * the quotes and decides. Allowed: the same claim, or a weaker structure/function claim about the same body area.
 * Not allowed: a different body area, population, timing or outcome, or a new claim. On a substantiation card with a
 * source, a group or timing taken word for word from the source is the narrowing the card asks for, so it is allowed.
 */
export async function claimCheck(llm, original, candidate, { kind, doc, rb = null, source = null, run = '' }) {
  let lastError = '';
  const examples = rb ? claimExamples(rb) : [];
  // A promise that the customer will feel, notice or see an effect is a new claim (code, not model judgment; no call needed).
  const felt = perceivedEffectAdded(original, candidate);
  if (felt) return { ok: false, verified: true, said: `new claim: "${felt}" promises the customer will feel or notice an effect`, model: null };
  // Dropping proof or certainty words ("proven", "clinically shown") is weaker, not a change of claim type.
  const certaintyGone = certaintyDropped(original, candidate);
  for (let attempt = 0; attempt <= RETRIES; attempt++) {
    const base = claimCheckUser(original, candidate, examples);
    const user = attempt ? `${base}\n\nYour previous answer failed our check: ${lastError}. Answer again.` : base;
    const r = await llm.call('verify', { system: CLAIM_CHECK_SYSTEM, user, schema: claimCheckSchema(), cacheTag: [run, attempt ? `claim-retry-${attempt}` : ''].filter(Boolean).join('|') });
    if (!r.ok) return { ok: false, verified: false, said: `model output failed validation: ${r.reason}`, model: null };
    const { original_claims: oc, candidate_claims: cc } = r.data;
    const ids = new Set(oc.map((x) => x.id));
    const bad = [...oc.filter((x) => !norm(original).includes(norm(x.quote))).map((x) => `original quote "${x.quote}" is not in the original`),
      ...cc.filter((x) => !norm(candidate).includes(norm(x.quote))).map((x) => `candidate quote "${x.quote}" is not in the candidate`),
      ...cc.filter((x) => x.same_as && !ids.has(x.same_as)).map((x) => `unknown id ${x.same_as}`)];
    if (bad.length) { lastError = bad.join('; '); continue; }
    // A citation copied word for word from the page is not a new claim (Part 6: add a source).
    const copiedSource = (x) => x.claim_type === 'scientific_support' && SOURCE_SIGNS.some((s) => s.re.test(x.quote)) && doc.canonicalText.includes(x.quote.replace(/^[^(]*?(?=\()/, ''));
    const typeOf = Object.fromEntries(oc.map((x) => [x.id, x.claim_type]));
    const problems = [];
    for (const x of cc) {
      // A statement about the evidence always fails (owner decision 2026-12-11).
      if (x.relation === 'statement_about_evidence') { problems.push(`"${x.quote}": statement about the evidence`); continue; }
      if (kind === 'remove') {
        // A removal: no benefit claim may remain, rewritten or new. Other statements (directions, label facts) are allowed;
        // the code check has already confirmed every word is on the page or in the product facts.
        if (BENEFIT_TYPES.has(x.claim_type)) problems.push(`a benefit claim remains: "${x.quote}" (${x.claim_type})`);
        continue;
      }
      if (copiedSource(x)) continue;
      if (!x.same_as || x.relation === 'new') { problems.push(`new claim: "${x.quote}" (${x.claim_type})`); continue; }
      const from = typeOf[x.same_as];
      const typeOk = from === x.claim_type || (kind === 'soften' && from === 'disease' && x.claim_type === 'structure_function')
        || (certaintyGone && from === 'scientific_support' && x.claim_type === 'structure_function');
      if (!typeOk) { problems.push(`"${x.quote}" changes the claim type from ${from} to ${x.claim_type}`); continue; }
      if (['same', 'weaker_same_area'].includes(x.relation)) continue;
      const narrowing = kind === 'narrow' && source && ['different_population', 'different_timing'].includes(x.relation)
        && fromSource(addedWords(original, x.quote), source).length === 0;
      if (!narrowing) problems.push(`"${x.quote}": ${x.relation.replace(/_/g, ' ')}`);
    }
    const rel = cc.map((x) => x.relation).join(', ');
    const okSaid = kind === 'remove' ? `no benefit claim remains (${cc.length} statement${cc.length === 1 ? '' : 's'}${cc.length ? `: ${cc.map((x) => x.claim_type).join(', ')}` : ''})` : `no new claim (${cc.length} claim${cc.length === 1 ? '' : 's'}: ${rel || 'none'})`;
    return { ok: !problems.length, verified: true, said: problems.length ? problems.join('; ') : okSaid, model: r.model, data: r.data };
  }
  return { ok: false, verified: false, said: `answer failed our check after ${RETRIES} retries: ${lastError}`, model: null };
}

/** The deciding new-claim check: two separate runs of the deciding model; the candidate passes only when both pass. */
export async function claimCheckTwice(llm, original, candidate, opts) {
  const a = await claimCheck(llm, original, candidate, { ...opts, run: 'run-1' });
  const b = await claimCheck(llm, original, candidate, { ...opts, run: 'run-2' });
  const agree = a.ok === b.ok;
  return { ok: a.ok && b.ok, verified: a.verified && b.verified, agree, runs: [a, b], model: a.model || b.model,
    said: agree ? a.said : `the two runs disagree, so it does not pass: run 1 ${a.ok ? 'pass' : 'fail'} (${a.said}); run 2 ${b.ok ? 'pass' : 'fail'} (${b.said})` };
}

/** Re-audit (Part 4): the rule and whole-document passes on the rewritten paragraph with its heading and neighbours. */
export async function reaudit(llm, { doc, unit, text, rb, channel, product, primaryRule }) {
  const i = doc.blocks.findIndex((b) => b.id === unit.blockId);
  const md = [];
  const heading = headingOf(doc, unit);
  if (heading && !/^h\d$/.test(doc.blocks[i].kind)) md.push(`## ${heading}`);
  for (const k of [i - 1, i, i + 1]) {
    const b = doc.blocks[k];
    if (!b || !b.text.trim()) continue;
    const t = k === i ? editedBlock(doc, unit, replacement(unit, text)) : b.text;
    md.push(/^h\d$/.test(b.kind) ? `## ${t.trim()}` : t.trim());
  }
  const mini = parseDocument(intake({ name: 'reaudit.md', bytes: Buffer.from(md.join('\n\n') + '\n') }));
  const fullText = doc.canonicalText.slice(0, unit.offset) + replacement(unit, text) + doc.canonicalText.slice(unit.offset + unit.text.length);
  const ctx = { ...mini, canonicalText: fullText };
  const res = await detectDocument(ctx, { llm, rb, channel, product });
  const target = mini.units.find((u) => norm(u.text).includes(norm(text)));
  res.findings = res.findings.filter((f) => target && (f.unit_ids || []).includes(target.id));
  if (res.findings.length) await adjudicateDocument(ctx, res, { llm, rb, channel, product });
  const remaining = res.findings.filter((f) => f.state === 'shown');
  const blocking = remaining.filter((f) => f.severity === 'high' || f.citation_id === primaryRule);
  return {
    ok: !blocking.length && res.needsDecision.length === 0,
    said: blocking.length ? `still flagged: ${blocking.map((f) => `${f.citation_id} (${f.severity}) "${f.evidence_quote}"`).join('; ')}`
      : res.needsDecision.length ? 'the re-check could not finish (a model answer failed validation)'
        : remaining.length ? `no high-severity finding; still noted: ${remaining.map((f) => `${f.citation_id} (${f.severity})`).join(', ')}` : 'no finding on the rewritten sentence',
    findings: res.findings.map((f) => ({ citation_id: f.citation_id, severity: f.severity, state: f.state, quote: f.evidence_quote, verdict: f.adjudication?.verdict || null })),
  };
}

/** Voice check (Part 5): one question; a "yes" never drops the wording, it shows it side by side. */
export async function voiceCheckModel(llm, { doc, unit, text }) {
  const before = blockOf(doc, unit).text.trim();
  const after = editedBlock(doc, unit, replacement(unit, text)).trim();
  const r = await llm.call('check', { system: VOICE_SYSTEM, user: voiceUser(before, after), schema: voiceSchema() });
  if (!r.ok) return { ok: null, noticeable: null, said: `model output failed validation: ${r.reason}` };
  // Our validation accepts a long explanation; the report shows its first 300 characters, the log keeps it whole.
  const why = r.data.why.length > 300 ? `${r.data.why.slice(0, 297).trimEnd()}...` : r.data.why;
  return { ok: true, noticeable: r.data.noticeable, said: r.data.noticeable ? `reads as edited: ${why}` : `reads like the rest: ${why}`, why_full: r.data.why, model: r.model };
}

/**
 * Write wording for the selected cards of one report (in place) and return the log.
 * @param llm        client for rewrite, check (re-audit, voice) and adjudicate
 * @param verifyLLMs { decide, compare? }: the new-claim check clients; "decide" decides, "compare" is run on the same candidates for the report
 */
export async function addRewrites({ rep, doc, rb, product = null, channel, voice, llm, verifyLLMs, cardIds = null }) {
  const fp = voice.fingerprint;
  const style = {
    person: fp.person.main, contractions: fp.contractions.habit === 'avoids' ? 'never use contractions' : 'contractions are used',
    banned: fp.banned_punctuation.map((k) => k.replace('_', ' ')),
  };
  const log = [];
  for (const t of rewriteTargets(rep, doc, product).filter((x) => !cardIds || cardIds.includes(x.card.id))) {
    const { card, kind, unit, source } = t;
    const sourceOnPage = t.sourceNear;
    const rule = rb.ruleById[card.primary_rule] || rb.patterns.find((p) => p.id === card.primary_rule);
    const ruleRec = rule.rule_summary ? rule : { id: rule.id, title: rule.name, rule_summary: rule.description, compliant_examples: [], fix_patterns: [rule.usual_fix] };
    // A leading list marker ("- ", "1. ") is never part of the rewrite: it is stripped before the prompt and the checks
    // and re-attached exactly when the wording is shown or applied.
    const { marker, body: original } = splitMarker(sentenceText(unit));
    const quote = t.line.quote || original;
    const spansIn = voice.spans.filter((s) => s.kind !== 'number' && s.blockId === unit.blockId && s.start >= unit.start && s.end <= unit.end);
    const entry = { card: card.id, number: card.number, primary_rule: card.primary_rule, severity: card.severity, kind, base_kind: t.base_kind, support: t.support, where: t.line.where, element: elementOf(doc, unit), channel, original, marker, source: source || null, source_on_page: sourceOnPage, candidates: [], chosen: null, status: null };
    log.push(entry);
    const benefit = benefitWords(quote, { exclude: [product?.product_name, product?.brand, product?.name].filter(Boolean) });
    // Substantiation card with source sentences: does the source mention the original benefit? If not, the card says so.
    const coverage = kind === 'narrow' && source && benefit.length ? sourceCoverage(benefit, source) : null;
    entry.source_covers_benefit = coverage ? coverage.covered : null;
    // The exact limit the checks will apply, stated in the prompt.
    entry.length_rule = lengthText(lengthRule({ channel, element: entry.element, original, kind, source }));
    const r = await llm.call('rewrite', { system: REWRITE_SYSTEM, user: rewriteUser({ kind, rule: ruleRec, sentence: original, paragraph: blockOf(doc, unit).text.trim(), heading: headingOf(doc, unit), source, protectedTexts: [...new Set([...spansIn.map((s) => s.text), ...citationsIn(original)])], style, length: entry.length_rule, facts: kind === 'remove' ? factsFor(product) : null }), schema: rewriteSchema() });
    entry.rewrite_model = r.model || null;
    if (!r.ok) { entry.status = `no wording: the rewrite answer failed validation (${r.reason})`; attach(card, kind, null, entry, sourceOnPage, coverage, Boolean(source)); continue; }
    for (const [k, c] of r.data.candidates.entries()) {
      const text = splitMarker(c.text.trim()).body; // a marker the model adds is dropped too
      const checks = candidateChecks({ kind, ruleId: card.primary_rule, source, original, candidate: text, doc, unit, spans: voice.spans, fp, product, channel, element: elementOf(doc, unit), benefit });
      entry.candidates.push({ n: k + 1, text, shown: marker + text, what_changed: c.what_changed, code_checks: checks, code_ok: passes(checks) });
    }
    // New-claim check on every candidate that passed the code checks (deciding model, plus the comparison model on the same candidates).
    for (const cand of entry.candidates.filter((x) => x.code_ok)) {
      cand.claim_check = await claimCheckTwice(verifyLLMs.decide, original, cand.text, { kind, doc, rb, source });
      // The comparison model is recorded in the log only; it never decides.
      if (verifyLLMs.compare) cand.claim_check_compare = await claimCheck(verifyLLMs.compare, original, cand.text, { kind, doc, rb, source });
    }
    // The first candidate, in order, that passes the code checks, the new-claim check and the re-audit.
    for (const cand of entry.candidates.filter((x) => x.code_ok && x.claim_check?.ok)) {
      cand.reaudit = await reaudit(llm, { doc, unit, text: cand.shown, rb, channel, product, primaryRule: card.primary_rule });
      if (!cand.reaudit.ok) continue;
      cand.voice = await voiceCheckModel(llm, { doc, unit, text: cand.shown });
      entry.chosen = cand.n;
      break;
    }
    const chosen = entry.candidates.find((x) => x.n === entry.chosen) || null;
    entry.status = chosen ? `candidate ${chosen.n} passed every check` : 'no candidate passed every check: no wording; the card stays a decision with its options';
    attach(card, kind, chosen, entry, sourceOnPage, coverage, Boolean(source));
  }
  return log;
}

/** Product facts as plain lines for a removal prompt (the only words besides the page a removal may use). */
export function factsFor(product) {
  if (!product) return null;
  const lines = [];
  for (const [k, v] of Object.entries(product)) {
    if (v === null || v === undefined || k.startsWith('_') || k === 'about') continue;
    lines.push(`${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`);
  }
  return lines.join('\n').slice(0, 2000);
}

/** Put the wording (or its absence) on the card's option, and apply the evidence-first recommendation (Part 6). */
/** Whether the source sentences mention every benefit word of the original claim (simple word endings allowed). */
export function sourceCoverage(benefit, source) {
  const missing = fromSource(benefit, source);
  return { covered: missing.length === 0, missing };
}

function attach(card, kind, chosen, entry, sourceOnPage, coverage = null, sourceText = false) {
  const opts = card.options;
  if (kind === 'remove') return attachRemoval(card, chosen, entry);
  let opt = kind === 'soften' ? opts.find((o) => /structure\/function|^Replace|^Soften/i.test(o.label))
    : kind === 'limits' ? opts.find((o) => o.keep_once) || opts.find((o) => /clear limits|once/i.test(o.label))
      : opts.find((o) => /narrow|population and condition|evidence (shows|covers)|clear limits/i.test(o.label));
  if (!opt) {
    opt = { label: kind === 'soften' ? 'Use the softened wording' : 'Use the narrowed wording', recommended: false, risk: 'Keeps the point in narrower wording; the wording must match your evidence.', remember_default: true };
    opts.splice(opts.length - 1, 0, opt);
  }
  opt.rewrite = chosen ? (chosen.shown ?? chosen.text) : null;
  // The line the wording was written for (the whole sentence as it stands); the edited-file step replaces only lines with this text.
  opt.rewrite_for = chosen ? (entry.marker || '') + entry.original : null;
  opt.rewrite_status = chosen ? 'written and checked' : 'no wording passed our checks; choose another option or give your own wording';
  opt.wording_label = WORDING_LABEL;
  if (chosen && kind !== 'soften') opt.note = kind === 'narrow' && sourceText ? SOURCE_NARROW_NOTE : NARROW_NOTE;
  if (coverage && !coverage.covered) {
    card.source_coverage = { covered: false, missing: coverage.missing,
      note: `The cited sentences on this page do not mention “${coverage.missing.join('”, “')}”, which your original claim promises. Narrower wording keeps only what they cover; to keep the original claim, add a source that covers it.` };
    if (!opts.some((o) => o.label === ADD_SOURCE_OPTION)) {
      opts.splice(opts.findIndex((o) => o.label === 'Keep as is'), 0, { label: ADD_SOURCE_OPTION, recommended: false, add_source: true,
        risk: 'The claim stays as written until a source that covers it is on the page; without one, the problem stays.', remember_default: true });
    }
  }
  if (chosen?.voice?.noticeable) opt.side_by_side = { before: (entry.marker || '') + entry.original, after: chosen.shown ?? chosen.text, note: 'This line may read as edited. Compare it with the original before you choose it.' };
  delete opt.examples;
  // Evidence first: a claim with a source on the page is narrowed (or given its source), never deleted, by recommendation.
  if (sourceOnPage && kind !== 'soften') {
    const isDelete = (o) => /^(Delete|Remove|Drop)/i.test(o.label);
    const target = chosen ? opt : opts.find((o) => o.recommended && !isDelete(o)) || opts.find((o) => !isDelete(o) && o.label !== 'Keep as is');
    if (target) { for (const o of opts) o.recommended = false; target.recommended = true; }
  }
  card.preselected = card.earlier_choice ? card.preselected : opts.findIndex((o) => o.recommended);
  card.remember_choice = opts.find((o) => o.recommended)?.remember_default ?? card.remember_choice;
  card.softening_pending = false;
  card.rewrite = { kind, status: entry.status, source_on_page: Boolean(sourceOnPage) };
}

/**
 * A removal (owner decision 2026-12-11): no source sentence on the page supports the claim, so the only wording offered
 * removes it. It goes on its own option, labelled as such; no hedged or narrowed wording is attached to any option.
 */
function attachRemoval(card, chosen, entry) {
  const opts = card.options;
  for (const o of opts) { if ('rewrite' in o && o.label !== REMOVE_OPTION) { delete o.rewrite; delete o.rewrite_for; delete o.rewrite_status; delete o.note; } }
  let opt = opts.find((o) => o.label === REMOVE_OPTION);
  if (!opt) {
    opt = { label: REMOVE_OPTION, recommended: false, removes_claim: true,
      risk: 'The claim is gone from this line; the rest of the sentence uses only words already on your page or in your product facts.', remember_default: true };
    opts.splice(Math.max(0, opts.findIndex((o) => o.label === 'Keep as is')), 0, opt);
  }
  opt.rewrite = chosen ? (chosen.shown ?? chosen.text) : null;
  opt.rewrite_for = chosen ? (entry.marker || '') + entry.original : null;
  opt.rewrite_status = chosen ? 'written and checked' : 'no wording passed our checks; choose another option or give your own wording';
  opt.wording_label = WORDING_LABEL;
  if (chosen?.voice?.noticeable) opt.side_by_side = { before: (entry.marker || '') + entry.original, after: chosen.shown ?? chosen.text, note: 'This line may read as edited. Compare it with the original before you choose it.' };
  if (!opts.some((o) => o.label === ADD_SOURCE_OPTION)) {
    opts.splice(opts.findIndex((o) => o.label === 'Keep as is'), 0, { label: ADD_SOURCE_OPTION, recommended: false, add_source: true,
      risk: 'The claim stays as written until a source that covers it is on the page; without one, the problem stays.', remember_default: true });
  }
  // A checked removal is the recommended choice: there is no source to narrow the claim to.
  if (chosen) { for (const o of opts) o.recommended = false; opt.recommended = true; }
  card.no_source_support = { note: `No source sentence on this page supports this claim (${entry.support?.why || 'no source sentence on the page'}). A hedged version is not offered; add a source to keep the claim.` };
  card.preselected = card.earlier_choice ? card.preselected : opts.findIndex((o) => o.recommended);
  card.remember_choice = opts.find((o) => o.recommended)?.remember_default ?? card.remember_choice;
  card.softening_pending = false;
  card.rewrite = { kind: 'remove', status: entry.status, source_on_page: false };
}
