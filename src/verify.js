// Stage 7 verification: the code-only checks (SPEC_v2 section 5, Stage 7,
// checks 1, 2, 3, 4 and 7). No model calls. Every check returns
// { name, ok, problems[] }; verifyEdits runs them all and is the gate: if any
// check fails, no edited document may be shown (show the original with the
// findings as comments instead).
//
// An edit is { id, blockId, start, end, before, after, finding_id, number_change? }.
// An audit-log entry is { edit_id, finding_id, blockId, start, end, before, after, at }.
import { validateEdits, intendedBlockList, editedIndexOf, isInsert } from './document.js';
import { roundTrip, writeDocument, intake, parseDocument, EditRefused } from './index.js';

const ws = (s) => String(s).replace(/\s+/g, ' ').trim();
const loose = (s) => ws(s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').toLowerCase();
const result = (name, problems) => ({ name, ok: problems.length === 0, problems });

/** The audit-log entry for an edit. Every change to document text needs one. */
export function auditEntry(edit, at = new Date().toISOString()) {
  if (isInsert(edit)) return { edit_id: edit.id, finding_id: edit.finding_id, kind: edit.kind, afterBlockId: edit.afterBlockId, before: edit.before, after: edit.after, at };
  const entry = { edit_id: edit.id, finding_id: edit.finding_id, blockId: edit.blockId, start: edit.start, end: edit.end, before: edit.before, after: edit.after, at };
  if (edit.deletes_violation) Object.assign(entry, { deletes_violation: true, removed_numbers: numberTokens(edit.before) });
  return entry;
}

// ------------------------------------------------------------ protected spans

// Numbers with their units, prices and percentages ("480 mg", "$34.99", "55%", "2.5 inches").
const UNIT = '(?:%|percent|mg|mcg|µg|g|kg|IU|ml|mL|oz|fl oz|lbs?|pounds?|inches|cm|softgels?|capsules?|tablets?|servings?|scoops?|bottles?|tubs?|days?|weeks?|months?|years?|hours?|minutes?)';
// Digits inside a name (COVID-19, Omega-3, B12, D3) are part of the name, not a number.
const NUMBER = new RegExp(`(?<![A-Za-z0-9])(?<![A-Za-z][-‑–])(?:[$€£]\\s?)?(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?(?:\\s?${UNIT}\\b|%)?`, 'g');
const URL = /\bhttps?:\/\/[^\s)<>"]+|\bwww\.[^\s)<>"]+|\b[\w-]+\.(?:com|org|net|gov|us|io|co)\b(?:\/[^\s)<>"]*)?/g;
const QUOTED = /“[^”]{3,}”|"[^"]{3,}"/g;
const ATTRIBUTION = /according to|\bsaid\b|\bsays\b|\breports?\b|\(\s*[A-Z][^()]*\d{4}[a-z]?\s*\)/;

/** Number tokens in a text, as written ("1,200 mg", "$4.95", "55%"). */
export function numberTokens(text) {
  return (String(text).match(NUMBER) || []).map((t) => ws(t));
}

const singular = (u) => String(u || '').toLowerCase().replace(/^(inches)$/, 'inch').replace(/(es|s)$/, (m, x, i, w) => (w === 'mg' || w.length <= 2 ? m : '')).replace(/^grams?$/, 'g');
function parseToken(t) {
  const m = /^([$€£])?\s?([\d,]+(?:\.\d+)?)\s?(.*)$/.exec(t);
  if (!m) return null;
  return { currency: m[1] || null, value: Number(m[2].replace(/,/g, '')), unit: m[3] ? singular(m[3]) : null };
}

/**
 * Numbers that state a product fact (dose, serving, servings, total count, age, price).
 * Returns [{ value, units: Set|null, currency, fact }].
 */
export function productFactNumbers(product) {
  if (!product) return [];
  const out = [];
  for (const i of product.ingredients || []) if (i.amount != null) out.push({ value: Number(i.amount), units: new Set([singular(i.unit)]), fact: `dose of ${i.name}` });
  const serving = [...String(product.serving_size || '').matchAll(/(\d+(?:\.\d+)?)\s*(?:level\s+)?([A-Za-z]+)/g)].map((m) => ({ value: Number(m[1]), unit: singular(m[2]) }));
  for (const sv of serving) out.push({ value: sv.value, units: new Set([sv.unit]), fact: 'serving size' });
  if (product.servings_per_container) {
    out.push({ value: product.servings_per_container, units: new Set(['serving']), fact: 'servings per container' });
    if (serving[0]) out.push({ value: serving[0].value * product.servings_per_container, units: new Set([serving[0].unit]), fact: 'count per container' });
  }
  if (product.target_age_min) out.push({ value: product.target_age_min, units: new Set(['year', '+']), fact: 'minimum age' });
  for (const k of ['price', 'price_usd']) if (product[k] != null) out.push({ value: Number(product[k]), units: null, currency: '$', fact: 'price' });
  return out;
}

/** The product fact a number token states, if any. A bare number matches any fact with the same value. */
export function factOf(token, facts) {
  const t = parseToken(token);
  if (!t) return null;
  return facts.find((f) => f.value === t.value && (f.currency ? t.currency === f.currency : !t.currency) && (!t.unit || (f.units && f.units.has(t.unit)))) || null;
}

/**
 * Protected spans (SPEC 4.3), found automatically: brand and product names,
 * ingredient names, numbers and units, prices and percentages, required
 * statements, URLs, and quotations attributed to a source. `extra` holds
 * strings the client asked to protect. Returns [{ blockId, start, end, text, kind }].
 */
/**
 * Legal footer (SPEC 4.3, step 9): a paragraph in a footer part, or a legal notice line
 * (copyright, trademark notice, terms/privacy links, unsubscribe and postal-address lines)
 * in the last part of the document. Claims in fine print are not legal footers.
 */
const LEGAL_LINE = /©|\(c\)\s*\d{4}|\bcopyright\b|\ball rights reserved\b|\b(?:is a |are )?(?:registered )?trademarks? of\b|\bterms (?:of (?:use|service)|and conditions)\b|\bprivacy (?:policy|notice)\b|\bunsubscribe\b|\bmanage (?:your )?(?:email )?preferences\b|\byou (?:are )?receiv(?:e|ing) this (?:email|message)\b/i;
export function isLegalFooter(doc, b) {
  if (!b.text.trim()) return false;
  if (/footer/i.test(`${b.area || ''} ${b.section || ''}`) && /^\(.*\)$/.test(b.section || '')) return true;
  const i = doc.blocks.indexOf(b);
  return i >= Math.floor(doc.blocks.length * 0.7) && LEGAL_LINE.test(b.text) && b.text.length <= 400;
}

export function protectedSpans(doc, { product = null, requiredTexts = [], extra = [] } = {}) {
  const spans = [];
  const add = (b, start, end, kind) => { if (end > start) spans.push({ blockId: b.id, start, end, text: b.text.slice(start, end), kind }); };
  const literal = [];
  const facts = productFactNumbers(product);
  if (product?.product_name) {
    literal.push([product.product_name, 'product name'], [product.product_name.split(/\s+/)[0], 'brand name']);
    for (const i of product.ingredients || []) literal.push([i.name.replace(/\s*\(.*\)$/, ''), 'ingredient name']);
    for (const o of product.other_ingredients || []) literal.push([o.replace(/\s*\(.*\)$/, ''), 'ingredient name']);
  }
  for (const x of extra) literal.push([x, 'client-protected']);
  // Required statements are protected sentence by sentence, so a statement split over two paragraphs is still covered.
  const reqSentences = requiredTexts.flatMap((t) => t.split(/(?<=\.)\s+/)).filter((t) => t.length > 10);
  for (const b of doc.blocks) {
    const lower = b.text.toLowerCase();
    for (const [text, kind] of literal) {
      if (!text || text.length < 2) continue;
      const t = text.toLowerCase();
      for (let i = lower.indexOf(t); i !== -1; i = lower.indexOf(t, i + t.length)) {
        const before = lower[i - 1] || ' ';
        const after = lower[i + t.length] || ' ';
        if (/[a-z0-9]/.test(before) || /[a-z0-9]/.test(after)) continue; // whole words only
        add(b, i, i + t.length, kind);
      }
    }
    for (const s of reqSentences) {
      const i = b.text.indexOf(s);
      if (i !== -1) add(b, i, i + s.length, 'required statement');
    }
    for (const m of b.text.matchAll(NUMBER)) add(b, m.index, m.index + m[0].length, factOf(ws(m[0]), facts) ? 'product fact' : 'number');
    for (const m of b.text.matchAll(URL)) add(b, m.index, m.index + m[0].length, 'URL');
    if (isLegalFooter(doc, b)) add(b, 0, b.text.length, 'legal footer');
    if (ATTRIBUTION.test(b.text)) for (const m of b.text.matchAll(QUOTED)) add(b, m.index, m.index + m[0].length, 'attributed quotation');
  }
  return spans;
}

// ------------------------------------------------------------ the checks

/**
 * Check 1, diff check: compare the original with the edited document. Every
 * changed span must map to a logged edit, and every edit must have an
 * audit-log entry tied to a finding. Any unlogged change fails.
 */
export function diffCheck({ original, edited, edits, auditLog }) {
  const p = [];
  try { validateEdits(original, edits); } catch (e) { p.push(`edit ${e.editId || '?'} is not valid: ${e.message}`); }
  const byId = new Map(auditLog.map((a) => [a.edit_id, a]));
  for (const e of edits) {
    if (!e.finding_id) p.push(`edit ${e.id} has no finding id`);
    const a = byId.get(e.id);
    if (!a) { p.push(`edit ${e.id} has no audit-log entry`); continue; }
    for (const k of auditKeys(e)) if (a[k] !== e[k]) p.push(`edit ${e.id}: audit-log ${k} does not match the edit`);
  }
  const editIds = new Set(edits.map((e) => e.id));
  for (const a of auditLog) if (!editIds.has(a.edit_id)) p.push(`audit-log entry ${a.edit_id} has no matching edit`);
  let want;
  try { want = intendedBlockList(original, edits); } catch (e) { p.push(`edits cannot be applied: ${e.message}`); return result('diff check', p); }
  if (edited.blocks.length !== want.length) {
    p.push(`the edited document has ${edited.blocks.length} paragraphs/cells, expected ${want.length}`);
    return result('diff check', p);
  }
  want.forEach((t, i) => {
    const got = edited.blocks[i].text;
    if (got !== t) p.push(`${edited.blocks[i].location}: text changed without a logged edit (${firstDifference(t, got)})`);
  });
  return result('diff check', p);
}

/** Check 2, protected-span check: no edit touches a protected span, and every protected span is still in the edited text. */
export function protectedSpanCheck({ original, edited, edits, spans }) {
  const p = [];
  for (const e of edits) {
    for (const s of spans.filter((x) => x.blockId === e.blockId)) {
      const overlaps = e.start < s.end && e.end > s.start;
      if (overlaps && !numberMayGo(s, e)) p.push(`edit ${e.id} changes protected ${s.kind} "${s.text}" (${blockLocation(original, s.blockId)})`);
    }
  }
  // Independent of the edit list: each protected span must still be there, shifted by the edits before it.
  const index = editedIndexOf(original, edits);
  for (const s of spans) {
    const touched = edits.some((e) => e.blockId === s.blockId && e.start < s.end && e.end > s.start);
    if (touched) continue; // already reported above, or an intended number change
    const eb = edited.blocks[index.get(s.blockId)];
    if (!eb) { p.push(`protected ${s.kind} "${s.text}" is missing: its paragraph is gone`); continue; }
    const shift = edits.filter((e) => e.blockId === s.blockId && e.end <= s.start).reduce((n, e) => n + e.after.length - (e.end - e.start), 0);
    if (eb.text.slice(s.start + shift, s.end + shift) !== s.text) p.push(`protected ${s.kind} "${s.text}" changed (${blockLocation(original, s.blockId)})`);
  }
  return result('protected-span check', dedupe(p));
}

/**
 * Check 3, required-statement check: each required statement present in the
 * original is still present word for word, and when `mustBePresent` is true
 * (the document makes health claims) it is present at least once.
 */
export function requiredStatementCheck({ original, edited, requiredTexts, mustBePresent = false }) {
  const p = [];
  const count = (doc, t) => { const hay = ws(doc.canonicalText); const n = ws(t); let c = 0; for (let i = hay.indexOf(n); i !== -1; i = hay.indexOf(n, i + n.length)) c++; return c; };
  const countLoose = (doc, t) => { const hay = loose(doc.canonicalText); const n = loose(t); let c = 0; for (let i = hay.indexOf(n); i !== -1; i = hay.indexOf(n, i + n.length)) c++; return c; };
  for (const t of requiredTexts) {
    const before = count(original, t);
    const after = count(edited, t);
    if (after < before) p.push(`required statement removed or altered (${before} before, ${after} after): "${t.slice(0, 80)}…"`);
    else if (after === 0 && mustBePresent) p.push(`required statement missing: "${t.slice(0, 80)}…"`);
    // A new near-copy (differs only in case, quotes or dashes) of any sentence of the statement is not word for word.
    for (const sent of t.split(/(?<=\.)\s+/).filter((x) => x.length > 10)) {
      const nearBefore = countLoose(original, sent) - count(original, sent);
      const nearAfter = countLoose(edited, sent) - count(edited, sent);
      if (nearAfter > nearBefore) p.push(`a near-copy of the required statement is not word for word: "${sent.slice(0, 60)}…"`);
    }
  }
  return result('required-statement check', p);
}

/**
 * Check 4, number check: every number, unit, price and percentage in the
 * original still appears unchanged, and no new one appears, unless a logged
 * edit marked number_change changed it on purpose.
 */
export function numberCheck({ original, edited, edits, product = null }) {
  const p = [];
  const tally = (list) => list.reduce((m, t) => m.set(t, (m.get(t) || 0) + 1), new Map());
  const orig = tally(numberTokens(original.canonicalText));
  const now = tally(numberTokens(edited.canonicalText));
  const intended = edits.filter((e) => e.number_change === true);
  const facts = productFactNumbers(product);
  // A logged deletion of a violating sentence may remove its numbers, but never a product fact.
  const deleted = edits.filter(isViolationDeletion).flatMap((e) => numberTokens(e.before)).filter((t) => !factOf(t, facts));
  const removedOk = tally([...intended.flatMap((e) => numberTokens(e.before)), ...deleted]);
  const addedOk = tally(intended.flatMap((e) => numberTokens(e.after)));
  for (const [t, n] of orig) {
    const m = now.get(t) || 0;
    if (m < n - (removedOk.get(t) || 0)) p.push(`"${t}" appears ${n} time(s) in the original but ${m} in the edited text`);
  }
  for (const [t, m] of now) {
    const n = orig.get(t) || 0;
    if (m > n + (addedOk.get(t) || 0)) p.push(`new number "${t}" in the edited text`);
  }
  return result('number check', p);
}

/** Check 7, format round-trip check: the output opens, unchanged parts are byte-identical, and the text is what the edits intended. */
export function roundTripCheck({ original, edits, out }) {
  const r = roundTrip(original, edits, out);
  return result('format round-trip check', r.problems);
}

/**
 * Run the five code-only checks. `edited` is the output file parsed again.
 * Returns { ok, checks }. ok false means: show no edits.
 */
export function verifyEdits({ original, edited, edits, auditLog, out, product = null, requiredTexts = [], mustBePresent = false, extraProtected = [] }) {
  const spans = protectedSpans(original, { product, requiredTexts, extra: extraProtected });
  const checks = [
    diffCheck({ original, edited, edits, auditLog }),
    protectedSpanCheck({ original, edited, edits, spans }),
    requiredStatementCheck({ original, edited, requiredTexts, mustBePresent }),
    numberCheck({ original, edited, edits, product }),
    roundTripCheck({ original, edits, out }),
  ];
  return { ok: checks.every((c) => c.ok), checks };
}

// ------------------------------------------------------------ per-edit verification

/**
 * Problems that belong to one edit, checked before anything is written:
 * the edit is valid on its own, has a finding id and a matching audit-log
 * entry, touches no protected span, and keeps its numbers.
 */
export function editProblems(original, e, { spans, auditById }) {
  const p = [];
  try { validateEdits(original, [e]); } catch (err) { p.push(`not valid: ${err.reason || err.message}`); return p; }
  if (!e.finding_id) p.push('has no finding id');
  const a = auditById.get(e.id);
  if (!a) p.push('has no audit-log entry');
  else for (const k of auditKeys(e)) if (a[k] !== e[k]) p.push(`audit-log ${k} does not match the edit`);
  for (const s of spans) {
    if (s.blockId !== e.blockId) continue;
    const overlaps = e.end > e.start ? e.start < s.end && e.end > s.start : e.start > s.start && e.start < s.end;
    if (overlaps && !numberMayGo(s, e)) p.push(`changes protected ${s.kind} "${s.text}"`);
  }
  if (e.number_change !== true && !isViolationDeletion(e)) {
    const a1 = numberTokens(e.before).sort().join('|');
    const a2 = numberTokens(e.after).sort().join('|');
    if (a1 !== a2 && numberTokens(e.after).length) p.push(`adds or changes a number (${numberTokens(e.after).join(', ')})`);
    else if (a1 !== a2) p.push(`removes a number (${numberTokens(e.before).join(', ')})`);
  }
  return p;
}

const reparse = (doc, out) => parseDocument(intake({ name: `verified.${doc.format}`, bytes: out.bytes ?? Buffer.from(out.text, 'utf8') }));

function writeAndCheck(original, edits, auditLog, opts) {
  let out;
  try { out = writeDocument(original, edits, { date: opts.date }); } catch (err) {
    if (err instanceof EditRefused) return { refused: err };
    return { ok: false, checks: [result('format round-trip check', [`the writer failed: ${err.message}`])] };
  }
  let edited;
  try { edited = reparse(original, out); } catch (err) {
    return { ok: false, out, checks: [result('format round-trip check', [`the output file does not open: ${err.message}`])] };
  }
  const v = verifyEdits({ original, edited, edits, auditLog, out, ...opts });
  return { ...v, out, edited };
}

/**
 * Verification per edit (owner decision 2026-12-04). An edit that fails a
 * check is dropped (its issue becomes Needs decision, with the reason); the
 * document is then written again with the remaining edits and every check
 * re-runs on the new output. Only file-level problems fail the whole run:
 * then no edits are kept and the original is shown with findings as comments.
 *
 * Returns { ok, kept, dropped: [{ edit, problems }], out, edited, checks, fileProblems }.
 */
export function verifyPerEdit({ original, edits, auditLog, product = null, requiredTexts = [], mustBePresent = false, extraProtected = [], date }) {
  const opts = { product, requiredTexts, mustBePresent, extraProtected, date };
  const spans = protectedSpans(original, { product, requiredTexts, extra: extraProtected });
  const auditById = new Map(auditLog.map((a) => [a.edit_id, a]));
  const dropped = [];
  const fileProblems = [];
  const editIds = new Set(edits.map((e) => e.id));
  for (const a of auditLog) if (!editIds.has(a.edit_id)) fileProblems.push(`audit-log entry ${a.edit_id} has no matching edit`);
  let kept = [];
  for (const e of edits) {
    const p = editProblems(original, e, { spans, auditById });
    if (p.length) dropped.push({ edit: e, problems: p }); else kept.push(e);
  }
  // Two edits that overlap each other: keep the first, drop the later one.
  kept.sort((a, b) => (a.blockId === b.blockId ? a.start - b.start : 0));
  kept = kept.filter((e, i) => {
    const clash = kept.slice(0, i).find((x) => x.blockId === e.blockId && x.start < e.end && e.start < x.end);
    if (clash) dropped.push({ edit: e, problems: [`overlaps edit ${clash.id}`] });
    return !clash;
  });
  if (fileProblems.length) return { ok: false, kept: [], dropped: dropped.concat(kept.map((e) => ({ edit: e, problems: ['file-level failure'] }))), fileProblems, checks: [] };
  const keptLog = () => auditLog.filter((a) => kept.some((e) => e.id === a.edit_id));
  for (let round = 0; round <= edits.length + 1; round++) {
    const r = writeAndCheck(original, kept, keptLog(), opts);
    if (r.refused) { // the writer refused one edit: drop it and write again
      const bad = kept.find((e) => e.id === r.refused.editId);
      if (!bad) { fileProblems.push(r.refused.message); break; }
      dropped.push({ edit: bad, problems: [`the writer refused it: ${r.refused.reason}`] });
      kept = kept.filter((e) => e !== bad);
      continue;
    }
    if (r.ok) return { ok: true, kept, dropped, out: r.out, edited: r.edited, checks: r.checks, fileProblems: [] };
    if (!kept.length) { fileProblems.push(...r.checks.filter((c) => !c.ok).flatMap((c) => c.problems.map((x) => `${c.name}: ${x}`))); break; }
    // Find which edits cause the failure: write each one alone.
    const culprits = [];
    for (const e of kept) {
      const solo = writeAndCheck(original, [e], keptLog().filter((a) => a.edit_id === e.id), opts);
      if (solo.refused || !solo.ok) culprits.push({ edit: e, problems: solo.refused ? [solo.refused.message] : solo.checks.filter((c) => !c.ok).flatMap((c) => c.problems.map((x) => `${c.name}: ${x}`)) });
    }
    if (!culprits.length) { // every edit passes alone but not together: a file-level problem
      fileProblems.push(...r.checks.filter((c) => !c.ok).flatMap((c) => c.problems.map((x) => `${c.name}: ${x}`)));
      break;
    }
    dropped.push(...culprits);
    kept = kept.filter((e) => !culprits.some((c) => c.edit === e));
  }
  return { ok: false, kept: [], dropped: dropped.concat(kept.map((e) => ({ edit: e, problems: ['file-level failure'] }))), fileProblems, checks: [] };
}

// ------------------------------------------------------------ helpers

function firstDifference(a, b) {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return `expected "${a.slice(Math.max(0, i - 15), i + 25)}", found "${b.slice(Math.max(0, i - 15), i + 25)}"`;
}
/** A D1/D2 deletion of a violating sentence or phrase (logged on purpose). */
export const isViolationDeletion = (e) => e.deletes_violation === true && e.after === '' && !e.kind;
/** A plain number (not a product fact) may be removed by a violation deletion, or changed by an owner's number_change. */
function numberMayGo(span, e) {
  return span.kind === 'number' && (e.number_change === true || isViolationDeletion(e));
}
function auditKeys(e) { return isInsert(e) ? ['finding_id', 'kind', 'afterBlockId', 'before', 'after'] : ['finding_id', 'blockId', 'start', 'end', 'before', 'after', ...(e.deletes_violation ? ['deletes_violation'] : [])]; }
function blockLocation(doc, id) { return doc.blocks.find((b) => b.id === id)?.location || id; }
function dedupe(list) { return [...new Set(list)]; }
