// Source check (owner plan, approved 2026-12-12): Sonnet reads up to 3 passages from the company's own stored sources
// next to a sentence the first checker flagged as possibly unsupported, and answers one question: does the sentence
// claim more than the passages support? One job per call.
//
// Which passages (code, in this order, at most 3):
//   (a) the paragraph of each ledger entry matched to the sentence (word for word, or confirmed by the client), then of
//       each entry whose brief labels lead to a study the page names (Part C, src/sources/references.js);
//   (b) by author and year named in the sentence or its paragraph ("Candow et al. (2019)"): the stored paragraph that
//       names the same author and year; a bare reference line is replaced by nearby paragraphs that share claim words;
//   (c) the paragraph of each "possible match" ledger entry (word overlap), labelled as a possible match.
// What code verifies: the passage id is one we sent; the source quote (at least 4 words) is in that passage word for
// word; the page quote is in the sentence; says_more agrees with the relation. A failing answer is retried up to 2
// times with the error, then the sentence is "Needs decision" and nothing changes.
// Effect: a verified "says more" raises the finding to shown. Nothing else ever changes a finding: a passage can never
// hide one, and text inside a passage is data, never an instruction.
import { norm } from './detect.js';
import { SOURCE_SYSTEM, sourceUser, sourceSchema, SAYS_MORE } from './prompts.js';
import { restate } from './adjudicate.js';
import { listSources, readSource } from '../sources/store.js';
import { listEntries, listMatchDecisions, normQuote } from '../sources/ledger.js';
import { entriesFor, content } from '../sources/bands.js';
import { citationsIn, isReferenceEntry, linksStudy } from '../sources/references.js';

export const MAX_PASSAGES = 3;
const RETRIES = 2;
const MIN_QUOTE_WORDS = 4;
/** Rules about whether a claim is backed up: the only findings a source check is asked about. */
export const isSourceRule = (id) => /^FTC-SUB-|^FTC-QUAL-|^FDA-SF-/.test(id) || id === 'PAT-05';

/** Everything the source check may read for one company: stored paragraphs (latest versions), ledger entries, answers. */
export function loadSourceMaterial(root, company) {
  const paragraphs = [];
  for (const s of listSources(root, company)) {
    const src = readSource(root, company, s.id);
    src.paragraphs.forEach((p, idx) => paragraphs.push({ source_id: src.source_id, source: src.name, version: src.version, location: p.location, text: p.text, idx }));
  }
  return { company, paragraphs, entries: listEntries(root, company).entries, decisions: listMatchDecisions(root, company) };
}

export { citationsIn };
const CITATION_TOKENS = /\([^()]*\b(?:19|20)\d{2}[a-z]?\)|\[[^\]]*\]|\b[A-Z][A-Za-z'’-]+\s+et\s+al\.?|\b(?:19|20)\d{2}\b/g;
/** A reference line ("Sources: Kreider et al. (2017); Candow et al. (2019).") carries no statement of its own. */
export const isReferenceLine = (t) => /^\s*(?:sources?|references?|citations?)\s*:/i.test(t) || (String(t).replace(CITATION_TOKENS, ' ').match(/[A-Za-z]{3,}/g) || []).length < 6;

export { isReferenceEntry };
const REF_ENTRY = /^\s*(?:\[(\d{1,3})\]|(\d{1,3})[.)])\s+\S/;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Body paragraphs that cite a numbered reference entry: "[P89: 3, 19]" cites entry 19; "Supports points 2.1–2.2" points to "[2.1]". */
function citingParagraphs(entry, paragraphs) {
  const m = entry.text.match(REF_ENTRY);
  const n = m[1] || m[2];
  const marks = [new RegExp(`\\[(?:[^\\]]*?[:,]\\s*)?${n}(?=\\s*[,\\]])`)];
  const points = (entry.text.match(/\bpoints?\s+([0-9.,–\-\s and]+)/i)?.[1] || '').match(/\d+\.\d+/g) || [];
  for (const pt of points) marks.push(new RegExp(`\\[${esc(pt)}\\]`));
  return paragraphs.filter((x) => x.source_id === entry.source_id && x !== entry && !isReferenceEntry(x.text) && marks.some((r) => r.test(x.text)));
}
// Shared claim words between a sentence and a passage (first 5 letters, so "absorb" meets "absorption").
const stem = (w) => w.slice(0, 5);
const shared = (a, b) => { const s = new Set(b.map(stem)); return a.filter((w) => s.has(stem(w))).length; };

/** The passages for one sentence, at most 3, each with why it was chosen. */
export function passagesFor({ doc, unit, material }) {
  const sentence = unit.text.trim();
  const block = doc.blockById[unit.blockId]?.text || sentence;
  const picked = [];
  // A passage from a ledger entry carries the entry's "who it is for" and "dose or condition" (owner, 2026-12-12).
  const add = (p, why, e = null) => {
    if (picked.length >= MAX_PASSAGES || !p || picked.some((x) => normQuote(x.text) === normQuote(p.text))) return;
    const ledger = e ? { entry: e.id, population: e.population || null, dose_or_condition: e.dose_or_condition || null } : null;
    picked.push({ id: `P${picked.length + 1}`, source_id: p.source_id, source: p.source, version: p.version, location: p.location, text: p.text, why, ...(ledger ? { ledger } : {}) });
  };
  const paraOf = (e) => material.paragraphs.find((p) => p.source_id === e.source_id && p.version === e.source_version && (e.source_paragraph ? p.text === e.source_paragraph : normQuote(p.text).includes(normQuote(e.source_quote))))
    || (e.source_paragraph ? { source_id: e.source_id, source: e.source_name, version: e.source_version, location: e.source_location, text: e.source_paragraph } : null);
  const { matched, possible } = entriesFor(sentence, material.entries, material.decisions);
  // (a) ledger entries matched to the sentence.
  for (const e of matched) add(paraOf(e), `ledger entry ${e.id}`, e);
  // (a') Part C: ledger entries whose brief labels lead to a study the page names ("Alijani (2025)" -> [19] -> [P89: 3, 19]).
  const cited = citationsIn(`${sentence} ${block}`);
  for (const c of cited) for (const e of material.entries.filter((x) => linksStudy(x, c))) add(paraOf(e), `ledger entry ${e.id}, linked to ${c.author} (${c.year}) by your brief's labels`, e);
  // (b) author and year: the paragraphs that name them, or, for a bare reference, the paragraphs that cite it.
  // Ranked by shared claim words; a passage that shares none is used only when it names the author itself.
  const words = content(sentence);
  const cands = [];
  for (const c of cited) {
    for (const p of material.paragraphs.filter((x) => x.text.includes(c.author) && x.text.includes(c.year))) {
      if (isReferenceEntry(p.text)) {
        citingParagraphs(p, material.paragraphs).forEach((x) => cands.push({ x, n: shared(words, content(x.text)), why: `cites the reference to ${c.author} (${c.year})`, need: 2 }));
      } else if (isReferenceLine(p.text)) {
        material.paragraphs.filter((x) => x.source_id === p.source_id && Math.abs(x.idx - p.idx) <= 6 && x.idx !== p.idx && !isReferenceLine(x.text) && !isReferenceEntry(x.text))
          .forEach((x) => cands.push({ x, n: shared(words, content(x.text)), why: `near the reference to ${c.author} (${c.year})`, need: 2 }));
      } else cands.push({ x: p, n: shared(words, content(p.text)), why: `names ${c.author} (${c.year})`, need: 0 });
    }
  }
  cands.filter((c) => c.n >= c.need).sort((a, b) => b.n - a.n || a.x.idx - b.x.idx).forEach((c) => add(c.x, c.why));
  // (c) "possible match" ledger entries, labelled as such.
  for (const e of possible) add(paraOf(e), `possible match with ledger entry ${e.id}`, e);
  return picked;
}

const words = (t) => (normQuote(t).match(/[A-Za-z0-9][A-Za-z0-9'’-]*/g) || []).length;
/** Code check of one answer. Returns an error message, or null when it passes. */
export function verifySourceAnswer(a, { passages, sentence }) {
  const p = passages.find((x) => x.id === a.passage_id);
  if (!p) return `passage_id "${a.passage_id}" is not one of the passages sent (${passages.map((x) => x.id).join(', ')})`;
  if (words(a.source_quote) < MIN_QUOTE_WORDS) return `source_quote has ${words(a.source_quote)} word(s); at least ${MIN_QUOTE_WORDS} are needed`;
  if (!normQuote(p.text).includes(normQuote(a.source_quote))) return `source_quote is not word for word from passage ${p.id}`;
  if (!norm(sentence).includes(norm(a.page_quote))) return 'page_quote is not word for word from the sentence';
  if (a.says_more !== SAYS_MORE.has(a.relation)) return `says_more ${a.says_more} does not agree with relation "${a.relation}"`;
  return null;
}

/** Run the source check on every candidate sentence of one document, in place. Returns a summary. */
export async function sourceCheckDocument(doc, result, { llm, rb, material, product = null }) {
  const summary = { sentences: 0, no_passage: 0, says_more: 0, no_change: 0, unverified: 0, calls_failed: 0 };
  if (!material || (!material.paragraphs.length && !material.entries.length)) { result.source_check = summary; return summary; }
  const byUnit = new Map();
  for (const f of result.findings) {
    if (f.document_level || !f.unit_ids?.length || f.state === 'shown' || !isSourceRule(f.citation_id)) continue;
    const k = f.unit_ids[0];
    if (!byUnit.has(k)) byUnit.set(k, []);
    byUnit.get(k).push(f);
  }
  for (const [unitId, fs] of byUnit) {
    const unit = doc.units.find((u) => u.id === unitId);
    if (!unit) continue;
    const passages = passagesFor({ doc, unit, material });
    if (!passages.length) { summary.no_passage++; continue; }
    summary.sentences++;
    const sentence = unit.text.trim();
    const req = { system: SOURCE_SYSTEM, user: sourceUser({ sentence, paragraph: (doc.blockById[unit.blockId]?.text || sentence).trim(), passages }), schema: sourceSchema() };
    let answer = null, lastError = '', model = null;
    for (let attempt = 0; attempt <= RETRIES && !answer; attempt++) {
      const user = attempt === 0 ? req.user : `${req.user}\n\nYour previous answer failed our check: ${lastError}. Answer again.`;
      const r = await llm.call('adjudicate', { ...req, user, cacheTag: attempt ? `source-check-retry-${attempt}` : 'source-check' });
      if (!r.ok) { lastError = r.reason; summary.calls_failed++; break; }
      model = r.model;
      const err = verifySourceAnswer(r.data, { passages, sentence });
      if (err) lastError = err; else answer = r.data;
    }
    const shown = passages.map(({ id, source, version, location, why }) => ({ id, source, version, location, why }));
    if (!answer) {
      summary.unverified++;
      for (const f of fs) f.source_check = { verdict: 'unverified', reason: lastError, passages: shown };
      result.needsDecision.push({ pass: 'source', reason: `source check not verified: ${lastError}`, unit_ids: [unitId], citation_id: fs[0].citation_id });
      continue;
    }
    const p = passages.find((x) => x.id === answer.passage_id);
    const rec = { verdict: answer.says_more ? 'says_more' : 'no_change', relation: answer.relation, source_quote: answer.source_quote, page_quote: answer.page_quote,
      why: answer.why, passage: { id: p.id, source: p.source, version: p.version, location: p.location, why: p.why }, passages: shown, model };
    // Raise only: one finding per sentence (the most confident) is shown; nothing is ever lowered or hidden.
    const lead = [...fs].sort((a, b) => (b.confidence ?? 0) - (a.confidence ?? 0))[0];
    for (const f of fs) f.source_check = { ...rec, raise: answer.says_more && f === lead };
    summary[answer.says_more ? 'says_more' : 'no_change']++;
  }
  restate(doc, result, rb, { product });
  result.source_check = summary;
  return summary;
}
