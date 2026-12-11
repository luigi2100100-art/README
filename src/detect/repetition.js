// Repetition and same-claim joins (owner decisions 2026-12-11). Code only, except one question per
// repeated sentence ("is it a health claim?") asked of the adjudication model.
//
// 1. raiseRepetition: a sentence that appears 3 or more times on the page is a repetition finding (PAT-08),
//    raised by code on every line that carries it. There is no per-line model vote; the model's own PAT-08
//    findings on those lines are replaced. If the model says the sentence is not a health claim, the lines are
//    set aside; if its answer fails validation, they stay shown (uncertain means shown).
// 2. joinSameClaim: a line that carries the same claim words as a shown finding joins that finding's card,
//    whatever its own second check said. A disease or drug claim never joins a line of another kind.
import { norm, elementOf } from './detect.js';
import { isDiseaseOrDrug, SOURCE_SIGNS } from './severity.js';
import { REPEAT_SYSTEM, repeatUser, repeatSchema } from './prompts.js';

export const REPEAT_MIN = 3;
export const JOIN_MIN_WORDS = 3;

/** Small words that never identify a claim on their own. */
export const STOP = new Set(['a', 'an', 'the', 'and', 'or', 'of', 'to', 'in', 'on', 'for', 'with', 'your', 'you', 'it', 'is', 'are', 'be', 'may', 'can', 'could', 'might', 'this', 'that', 'our', 'we', 'us', 'its', 'by', 'at', 'as', 'from', 'more', 'help', 'helps', 'support', 'supports']);
export const wordsOf = (t) => (norm(String(t || '')).match(/[a-z0-9'’-]+/g) || []).map((w) => w.replace(/^-+|-+$/g, '')).filter(Boolean);

/**
 * The core of a claim phrase: its words without leading or trailing small words ("it may help you build muscle." -> "build muscle").
 * Null unless at least 2 content words remain, so a short generic phrase never merges two claims.
 */
export function claimCore(p) {
  const w = wordsOf(p);
  while (w.length && STOP.has(w[0])) w.shift();
  while (w.length && STOP.has(w[w.length - 1])) w.pop();
  return w.filter((x) => !STOP.has(x)).length >= 2 ? w.join(' ') : null;
}

const copyUnits = (doc) => doc.units.filter((u) => u.isCopy !== false && u.text.trim());

/**
 * Running copy (owner decision 2026-12-11): only headings, body paragraphs and list items are counted for repetition.
 * Alt text, image captions, table cells and lines labelled as another layer (on-image "Text:", "Alt text:",
 * on-screen or overlay text) restate content that is already in the copy, so they are never counted.
 */
export const RUNNING_ELEMENTS = new Set(['heading', 'body', 'list item']);
export const LAYER_LABEL = /^\s*(?:[-–—•*]\s*)?(?:alt(?:ernative)?[- ]?text|alt|text|on[- ]screen(?: text)?|on[- ]image(?: text)?|image text|overlay(?: text)?|text overlay|super)\s*:/i;
export function isRunningCopy(doc, u) {
  if (!RUNNING_ELEMENTS.has(elementOf(doc, u))) return false;
  const block = doc.blockById?.[u.blockId];
  return !LAYER_LABEL.test(u.text) && !LAYER_LABEL.test(block?.text || '');
}
const padded = (t) => ` ${wordsOf(t).join(' ')} `;
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The exact document text of a word sequence inside a line (punctuation and case between words may differ). */
export function spanOf(text, words) {
  const re = new RegExp(`(?<![A-Za-z0-9'’])${words.split(' ').map(escape).join("[^A-Za-z0-9'’]+")}(?![A-Za-z0-9'’])`, 'i');
  const m = re.exec(text.replace(/[‘’]/g, "'"));
  return m ? { start: m.index, text: text.slice(m.index, m.index + m[0].length) } : null;
}

/**
 * Sentences that appear REPEAT_MIN or more times: a line's whole wording (list marker and end punctuation
 * ignored) found in that many running-copy lines, either as the whole line or inside a longer one. Never counted: required
 * statements, source citations, alt text, captions, table cells, other-layer lines, and (when `claimIds` is given) sentences that no line labelled as a claim carries.
 * Each line belongs to at most one group (the group with the most lines, then the shortest wording).
 */
export function repeatedSentences(doc, requiredTexts = [], claimIds = null) {
  // A series file (Post 1, Post 2, Video 1, Email 2, ...) holds separate pieces a reader sees one at a time:
  // repetition is counted within each piece. Any other file is one page.
  const pieces = new Map();
  for (const u of copyUnits(doc).filter((x) => isRunningCopy(doc, x))) {
    const k = pieceOf(doc, u);
    if (!pieces.has(k)) pieces.set(k, []);
    pieces.get(k).push(u);
  }
  return [...pieces.values()].flatMap((units) => repeatedIn(units, requiredTexts, claimIds));
}

/** The series piece a line belongs to ("Post 3"), or "page" for a file that is not a series. */
export const SERIES_PIECE = /^\s*(post|video|email|e-mail|ad|slide|story|reel|episode|carousel|tweet|message)\s*#?\s*\d+\b/i;
export function pieceOf(doc, u) {
  const section = doc.blockById?.[u.blockId]?.section || '';
  return SERIES_PIECE.test(section) ? `piece:${section.trim().toLowerCase()}` : 'page';
}

function repeatedIn(units, requiredTexts, claimIds) {
  const required = requiredTexts.map(padded);
  const keyUnits = units.filter((u) => !SOURCE_SIGNS.some((sg) => sg.re.test(u.text)) && (!claimIds || claimIds.has(u.id)));
  const keys = [...new Set(keyUnits.map((u) => wordsOf(u.text).join(' ')))]
    .filter((k) => k.split(' ').length >= JOIN_MIN_WORDS && claimCore(k) && !required.some((r) => r.includes(` ${k} `)));
  const cands = keys.map((k) => ({ key: k, units: units.filter((u) => padded(u.text).includes(` ${k} `)) }))
    .filter((g) => g.units.length >= REPEAT_MIN)
    .sort((a, b) => b.units.length - a.units.length || a.key.length - b.key.length);
  const taken = new Set();
  const out = [];
  for (const g of cands) {
    const free = g.units.filter((u) => !taken.has(u.id));
    if (free.length < REPEAT_MIN) continue;
    for (const u of free) taken.add(u.id);
    const first = free.find((u) => wordsOf(u.text).join(' ') === g.key) || free[0];
    out.push({ key: g.key, text: spanOf(first.text, g.key)?.text || first.text.trim(), units: free });
  }
  return out;
}

/** Raise the repetition finding by code (see the file comment). `record` is the Stage 3 gate. */
export async function raiseRepetition(doc, out, { llm, record, requiredTexts = [], claimIds = null }) {
  out.repetition = [];
  const groups = repeatedSentences(doc, requiredTexts, claimIds);
  for (const [k, g] of groups.entries()) {
    const group = `rep:${k + 1}`;
    const ids = new Set(g.units.map((u) => u.id));
    // The model's own repetition findings on these lines are replaced by the code finding.
    out.findings = out.findings.filter((f) => {
      if (f.citation_id !== 'PAT-08' || f.model === 'code' || !(f.unit_ids || []).some((id) => ids.has(id))) return true;
      out.discarded.push({ pass: f.pass, reason: 'replaced by the code repetition check', detail: f.evidence_quote });
      return false;
    });
    // Asked twice (owner decision 2026-12-11): a health claim only if both runs say yes. Any disagreement is logged.
    const runs = [];
    for (const tag of ['repeat-run-1', 'repeat-run-2']) {
      const r = await llm.call('adjudicate', { system: REPEAT_SYSTEM, user: repeatUser(g.text, g.units.length), schema: repeatSchema(), cacheTag: tag });
      const valid = Boolean(r.ok) && typeof r.data?.health_claim === 'boolean';
      runs.push(valid ? { run: tag, health_claim: r.data.health_claim, why: r.data.why, model: r.model || null } : { run: tag, failed: r.reason || 'answer without a yes or no', model: r.model || null });
    }
    const ok = runs.every((x) => !x.failed);
    const agree = ok && runs[0].health_claim === runs[1].health_claim;
    // Both yes: a health claim. Both valid but not both yes: not one. A failed run: unsure, so the lines stay shown.
    const health = ok ? runs.every((x) => x.health_claim) : null;
    if (!ok) out.needsDecision.push({ pass: 'repeat', reason: runs.find((x) => x.failed).failed, unit_ids: [...ids] });
    const yesWhy = runs.find((x) => x.health_claim)?.why, noWhy = runs.find((x) => x.health_claim === false)?.why;
    const note = { group, sentence: g.text, count: g.units.length, unit_ids: [...ids], health_claim: health, agree: ok ? agree : null,
      why: health ? yesWhy : health === false ? noWhy : null, runs, model: runs.find((x) => x.model)?.model || null, checked: ok,
      ...(ok && !agree ? { disagreement: `run 1 said ${runs[0].health_claim ? 'yes' : 'no'}, run 2 said ${runs[1].health_claim ? 'yes' : 'no'}; not both yes, so not treated as a health claim` } : {}) };
    out.repetition.push(note);
    for (const u of g.units) {
      const before = out.findings.length;
      record({ pass: 'code-repeat', citation_id: 'PAT-08', unit_ids: [u.id], evidence_quote: g.text, confidence: 1, model: 'code',
        why: `The same sentence appears ${g.units.length} times on the page; repeating a claim strengthens the impression it gives.` });
      const f = out.findings.length > before ? out.findings[out.findings.length - 1] : null;
      if (!f) continue;
      f.claim_group = group;
      f.repetition = { count: g.units.length, health_claim: health, agree: note.agree, checked: ok };
      // Not a health claim: set aside. Unsure (the answer failed validation): stays shown.
      if (health === false) f.state = 'set_aside';
    }
  }
  return out.repetition;
}

/** Undo the joins made by joinSameClaim (so it can be run again on saved results). */
export function undoJoins(result) {
  result.findings = result.findings.filter((f) => f.pass !== 'code-join');
  for (const f of result.findings) {
    if (f.join) { f.state = f.join.prior_state; delete f.join; }
    if (f.claim_group_from_join) { delete f.claim_group; delete f.claim_group_from_join; }
  }
  return result;
}

/**
 * Lines that carry the same claim join its card (see the file comment). For each shown finding whose quote has a
 * claim core of at least JOIN_MIN_WORDS words, every other line containing that core gets the same finding:
 * an existing one with the same rule is shown (its earlier state is kept for undo), otherwise code adds one.
 * All share a claim_group, which the report uses to put them on one card.
 */
export function joinSameClaim(doc, result) {
  undoJoins(result);
  const units = copyUnits(doc);
  const sources = result.findings.filter((f) => f.state === 'shown' && !f.document_level && f.unit_ids?.length && f.evidence_quote && f.pass !== 'code-repeat');
  let k = 0;
  for (const f of sources) {
    const core = claimCore(f.evidence_quote);
    if (!core || core.split(' ').length < JOIN_MIN_WORDS) continue;
    const kind = isDiseaseOrDrug(f);
    const own = new Set(f.unit_ids);
    for (const u of units) {
      if (own.has(u.id) || !padded(u.text).includes(` ${core} `)) continue;
      const onLine = result.findings.filter((x) => (x.unit_ids || [])[0] === u.id);
      // A disease or drug claim never joins a line of another kind, and the reverse.
      if (onLine.some((x) => x.state === 'shown' && isDiseaseOrDrug(x) !== kind)) continue;
      const group = f.claim_group || `claim:${f.id}`;
      if (!f.claim_group) { f.claim_group = group; f.claim_group_from_join = true; }
      const same = onLine.find((x) => x.citation_id === f.citation_id);
      if (same) {
        if (same.state !== 'shown') { same.join = { prior_state: same.state, joined_to: f.id }; same.state = 'shown'; }
        if (!same.claim_group) { same.claim_group = group; same.claim_group_from_join = true; }
        continue;
      }
      const span = spanOf(u.text, core);
      if (!span) continue;
      result.findings.push({
        id: `${f.id}-J${++k}`, pass: 'code-join', citation_id: f.citation_id, kind: f.kind, category: f.category, severity: f.severity,
        confidence: f.confidence, state: 'shown', why: f.why, why_replaced: false, evidence_quote: span.text, unit_ids: [u.id],
        location: u.location, offset: u.offset + span.start, length: span.text.length, document_level: false, model: 'code',
        joined_to: f.id, claim_group: group, claim_group_from_join: true,
      });
    }
  }
  return result;
}
