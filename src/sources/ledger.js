// Step 8 part 3 (code only, no model calls): the claim ledger and the source-quote check (SPEC 3.4).
// Every entry carries a quote that must appear word for word in the stored text of the named source file and version:
// only spacing and typographic quotes are normalised, the quote is at least 4 words (or 2-3 words that are a whole
// table cell or paragraph), and it lies within one paragraph.
// No quote, no entry. When a source gets a new version, entries that point at it are re-checked against it.
// The ledger is versioned per company; a report records the ledger version used. Bands (part 4) are not built here.
import fs from 'node:fs';
import path from 'node:path';
import { companyDir, readSource, listSources, addSource, SourceError } from './store.js';
import { xlsxFromRows, readTemplateRows, readSheets } from '../facts/load.js';
import { norm } from '../detect/detect.js';
import { linkPassage } from './references.js';

export const CLAIM_TYPES = ['structure_function', 'safety', 'comparative', 'dose', 'population', 'other'];
export const MIN_QUOTE_WORDS = 4;
export const MIN_SHORT_QUOTE_WORDS = 2;
const HEDGES = /\b(may|might|can|could|help|helps|supports?|promotes?|contributes?)\b/gi;
const CITED = /\([^()]*\b(?:19|20)\d{2}[a-z]?\)|\[[A-Z]?\d+(?:\.\d+)?(?::\s*[\d,\s–-]+)?\]|\bet al\.?/;

/** Only spacing (any run of whitespace, no-break spaces included) and typographic quotes are normalised. */
export const normQuote = (t) => String(t ?? '').replace(/[‘’‛′]/g, "'").replace(/[“”‟″]/g, '"').replace(/[\s   ]+/g, ' ').trim();
/** The key a page claim is remembered by (the same in src/sources/bands.js). */
export const claimNorm = (t) => norm(normQuote(t)).replace(/[.!?;:,]+$/, '').trim();
/** A paragraph or quote without outer quotation marks and end punctuation, lower case: for "the whole cell" checks. */
export const wholeText = (t) => normQuote(t).replace(/^["'“‘]\s*/, '').replace(/\s*["'”’]$/, '').replace(/[.;:,!]+$/, '').replace(/\s*["'”’]$/, '').trim().toLowerCase();
/** A cell holding several wordings separated by " / " (owner, 2026-12-12): each part counts as a whole wording. */
export const SPLIT_WORDINGS = /\s+\/\s+/;
/** The whole wordings of a paragraph or cell: the whole text, and each " / " part when there are several. */
export const wholeParts = (t) => { const parts = normQuote(t).split(SPLIT_WORDINGS); return [wholeText(t), ...(parts.length > 1 ? parts.map(wholeText) : [])]; };
const wordCount = (t) => (normQuote(t).match(/[A-Za-z0-9][A-Za-z0-9'’-]*/g) || []).length;

/**
 * The source-quote check. Returns { ok, said, location?, paragraph? }. A source of another company is "not found".
 */
export function quoteCheck(root, company, { source_id, version = null, quote, location = null }) {
  const q = normQuote(quote);
  if (!q) return { ok: false, said: 'no quote' };
  const n = wordCount(q);
  if (n < MIN_SHORT_QUOTE_WORDS) return { ok: false, said: `the quote has ${n} word(s); at least ${MIN_QUOTE_WORDS} are needed (or ${MIN_SHORT_QUOTE_WORDS}-${MIN_QUOTE_WORDS - 1} words that are a whole table cell or paragraph)` };
  let src;
  try { src = readSource(root, company, source_id, version); } catch (e) { if (e instanceof SourceError) return { ok: false, said: e.message }; throw e; }
  // A short quote (2-3 words) counts only when it is the whole table cell or the whole paragraph, or one whole part of a
  // " / " cell (owner, 2026-12-12).
  const fits = (x) => (n >= MIN_QUOTE_WORDS ? normQuote(x.text).includes(q) : wholeParts(x.text).includes(wholeText(q)));
  // With a location (a draft knows the paragraph it came from), the quote must be in that paragraph; the location
  // recorded is that paragraph, never the first place the same words appear (owner, 2026-12-12).
  if (location) {
    const at = src.paragraphs.find((x) => x.location === location);
    if (!at) return { ok: false, said: `${src.name} (version ${src.version}) has no ${location}` };
    if (!fits(at)) return { ok: false, said: n >= MIN_QUOTE_WORDS ? `the quote is not in ${src.name} (version ${src.version}), ${location}, word for word` : `a ${n}-word quote must be the whole of ${location}` };
    return { ok: true, said: `found in ${src.name}, version ${src.version}, ${at.location}`, location: at.location, paragraph: at.text, source: src };
  }
  const p = src.paragraphs.find(fits);
  if (!p) {
    if (n < MIN_QUOTE_WORDS) return { ok: false, said: `the quote has ${n} word(s); at least ${MIN_QUOTE_WORDS} are needed unless it is a whole table cell or paragraph of ${src.name} (version ${src.version}), and it is not` };
    const across = normQuote(src.paragraphs.map((x) => x.text).join(' ')).includes(q);
    return { ok: false, said: across ? `the quote runs across two paragraphs of ${src.name} (version ${src.version}); quote within one paragraph` : `the quote is not in ${src.name} (version ${src.version}) word for word` };
  }
  return { ok: true, said: `found in ${src.name}, version ${src.version}, ${p.location}`, location: p.location, paragraph: p.text, source: src };
}

function ledgerFile(root, company) { return path.join(companyDir(root, company), 'ledger.json'); }
function readLedger(root, company) {
  const f = ledgerFile(root, company);
  if (!fs.existsSync(f)) return { company: String(company).trim(), version: 0, entries: [], history: [] };
  return JSON.parse(fs.readFileSync(f, 'utf8'));
}
function writeLedger(root, company, l) {
  const f = ledgerFile(root, company);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const tmp = `${f}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(l, null, 1) + '\n');
  fs.renameSync(tmp, f);
}
const strengthOf = (src, paragraph) => (src.kind === 'label' ? 'label_fact' : CITED.test(paragraph) ? 'cited_study' : 'marketing_copy_only');

/**
 * Add one ledger entry. The quote check must pass, or nothing is added (SourceError with the reason).
 * entry: { claim_text, source_id, source_quote, version?, location?, claim_type?, population?, dose_or_condition?, notes? }
 * location: the paragraph the quote is from (a draft sheet's "Where in the source"); without it, the first paragraph holding it.
 */
export function addEntry(root, company, entry, { who, at, batch = false }) {
  if (!who || !String(who).trim()) throw new SourceError('who added the entry is needed');
  if (!String(entry.claim_text || '').trim()) throw new SourceError('the claim wording is needed');
  if (entry.claim_type && !CLAIM_TYPES.includes(entry.claim_type)) throw new SourceError(`claim type must be one of: ${CLAIM_TYPES.join(', ')}`);
  const chk = quoteCheck(root, company, { source_id: entry.source_id, version: entry.version ?? null, quote: entry.source_quote, location: entry.location || null });
  if (!chk.ok) throw new SourceError(`No quote, no entry: ${chk.said}.`);
  const l = readLedger(root, company);
  const rec = {
    id: `L${String(l.entries.length + 1).padStart(3, '0')}`,
    claim_text: String(entry.claim_text).trim(), claim_type: entry.claim_type || null,
    population: entry.population || null, dose_or_condition: entry.dose_or_condition || null,
    hedge_words: [...new Set((String(entry.claim_text).match(HEDGES) || []).map((w) => w.toLowerCase()))],
    source_id: chk.source.source_id, source_name: chk.source.name, source_version: chk.source.version, source_sha256: chk.source.sha256,
    source_quote: normQuote(entry.source_quote), source_location: chk.location, source_paragraph: chk.paragraph, source_strength: strengthOf(chk.source, chk.paragraph),
    // The brief's labels next to the quote and the references behind them (Part C). Notes are kept, never checked.
    links: linkPassage(chk.source, { location: chk.location, text: chk.paragraph }), notes: String(entry.notes || '').trim() || null,
    status: 'active', added_by: String(who).trim(), added_at: at,
    history: [{ event: `added; quote found in version ${chk.source.version}${entry.event ? `; ${entry.event}` : ''}`, at, who: String(who).trim() }],
  };
  l.entries.push(rec);
  if (!batch) {
    l.version += 1;
    l.history.push({ version: l.version, event: `added ${rec.id}`, at, who: rec.added_by });
  }
  writeLedger(root, company, l);
  return structuredClone(rec);
}

/** Active entries (the only ones any check may use) and the ledger version. */
export function listEntries(root, company, { all = false } = {}) {
  const l = readLedger(root, company);
  return { version: l.version, entries: l.entries.filter((e) => all || e.status === 'active').map((e) => structuredClone(e)) };
}

/**
 * Re-check every active entry against the latest version of its source (run when a source changes).
 * Found again: the entry moves to the new version. Not found: the entry stops being used ("quote_not_found"),
 * with the reason; it is never deleted, and never moved by hand.
 */
export function recheckLedger(root, company, { at, who = 'source check' }) {
  const l = readLedger(root, company);
  const changes = [];
  for (const e of l.entries.filter((x) => x.status === 'active')) {
    const latest = listSources(root, company).find((s) => s.id === e.source_id)?.versions.at(-1)?.version;
    // The stored version itself is checked too, so a changed or missing file is caught.
    const target = latest ?? e.source_version;
    const chk = quoteCheck(root, company, { source_id: e.source_id, version: target, quote: e.source_quote });
    if (chk.ok && target === e.source_version) continue;
    if (chk.ok) {
      e.history.push({ event: `quote found in version ${target}; moved from version ${e.source_version}`, at, who });
      Object.assign(e, { source_version: target, source_sha256: chk.source.sha256, source_location: chk.location, source_paragraph: chk.paragraph,
        links: linkPassage(chk.source, { location: chk.location, text: chk.paragraph }) });
      changes.push({ id: e.id, result: 'moved', version: target });
    } else {
      e.status = 'quote_not_found';
      e.history.push({ event: `stopped: ${chk.said}. No quote, no entry: add the quote from the new version, or remove the claim`, at, who });
      changes.push({ id: e.id, result: 'stopped', reason: chk.said });
    }
  }
  if (changes.length) {
    l.version += 1;
    l.history.push({ version: l.version, event: `re-check: ${changes.map((c) => `${c.id} ${c.result}`).join(', ')}`, at, who });
    writeLedger(root, company, l);
  }
  return { version: l.version, changes };
}

/** Add a source file and, when it is a new version, re-check the ledger entries at once. */
export function addSourceAndRecheck(root, company, file, opts) {
  const r = addSource(root, company, { ...file, ...opts });
  const recheck = r.new_version ? recheckLedger(root, company, { at: opts.at }) : null;
  return { ...r, recheck };
}

// ------------------------------------------------------------ the optional Claim Sheet spreadsheet

export const CLAIM_SHEET_HELP = [
  ['Claim', 'Source file', 'Quote from the source', 'Who it is for', 'Dose or condition', 'Claim type', 'Notes'],
  ['One claim per row, as you want to say it.', 'The file name, as stored (see "sources list").', 'At least 4 words, copied exactly from one paragraph of that file.', 'Optional. Only the group the claim is limited to, e.g. "trained adults". Leave empty, or write "General adult population", when it is for any adult.', 'Optional. Only the dose or condition the claim depends on, e.g. "3-5 g a day".', `Optional: ${CLAIM_TYPES.join(', ')}.`, 'Optional. Anything else you want to remember. Never checked and never compared with your pages.'],
];
// A draft sheet (Part A) adds this column; then only rows marked Accept or Edit are imported.
export const DECISION_HEADER = 'Your decision (Accept, Edit or Reject)';
export const SHEET_DECISIONS = ['accept', 'edit', 'reject'];
/** The blank Claim Sheet. With `files`, the help row lists the stored file names to copy into "Source file". */
export const claimSheetXlsx = ({ files = [] } = {}) => {
  const help = [...CLAIM_SHEET_HELP[1]];
  if (files.length) help[1] = `${help[1]} Stored: ${files.join('; ')}`;
  return xlsxFromRows([CLAIM_SHEET_HELP[0], help], 'Claim Sheet', [40, 34, 60, 28, 22, 20, 40]);
};

/** Column positions by header name (older 6-column sheets work too). */
function sheetColumns(header) {
  const h = header.map((x) => String(x ?? '').trim().toLowerCase());
  const at = (name) => h.indexOf(name.toLowerCase());
  if (at('Claim') < 0) return { claim: 0, file: 1, quote: 2, population: 3, dose: 4, type: 5, notes: 6, decision: -1, where: -1 };
  const [claim, file, quote, population, dose, type, notes] = CLAIM_SHEET_HELP[0].map(at);
  return { claim, file, quote, population, dose, type, notes, decision: at(DECISION_HEADER), where: at(WHERE_HEADER), kind: at(KIND_HEADER) };
}
// A draft sheet's extra columns: where the quote is in the source (kept on import), and a hint (never checked).
export const WHERE_HEADER = 'Where in the source';
export const HINT_HEADER = 'Close to licensed wording';
// The draft sheet's second tab: research statements, not licensed wording. An empty decision there counts as Reject.
export const RESEARCH_TAB = 'Research statements';
export const RESEARCH_LABEL = 'Research statement, not licensed wording';
export const CLAIMS_TAB = 'From a claims table';
// The client sheet holds the claims tab and, from the research statements, only those with a "close to licensed
// wording" hint (owner, 2026-12-12). The full research tab goes to a separate review file, not for import; it is put
// in the client sheet only with --include-research. Research rows are imported only from these two tabs.
export const NEAR_TAB = 'Close to licensed wording';
export const REVIEW_TAB = 'Research review - not imported';
export const KIND_HEADER = 'Kind of draft';
const RESEARCH_TABS = [NEAR_TAB, RESEARCH_TAB];

/**
 * Check each row of a filled-in Claim Sheet, writing nothing: the same checks the import makes.
 * Notes are kept but never checked. In a draft sheet (with the decision column) only rows marked Accept or Edit count.
 * replace: the sheet will become a new version of the whole ledger, so rows already in the ledger are not duplicates.
 * Returns { rows: [{ row, claim, accepted, reason, source, location, decision }] }.
 */
export function checkClaimSheet(root, company, bytes, { product = null, replace = false } = {}) {
  // Every tab is read (a draft sheet has "From a claims table" and "Research statements"); a plain sheet has one.
  const sheets = readSheets(bytes);
  const sources = listSources(root, company, { product });
  const existing = replace ? [] : listEntries(root, company).entries;
  const seen = new Map();
  const out = [];
  for (const sheet of sheets) {
  const rows = sheet.rows;
  const col = sheetColumns(rows[0] || []);
  const research = RESEARCH_TABS.includes(sheet.name);
  const review = sheet.name === REVIEW_TAB;
  for (const [k, row] of rows.entries()) {
    const cell = (i) => (i >= 0 && i != null ? String(row[i] ?? '').trim() : '');
    const [claim, file, quote, population, dose, type, notes, decision, where, kind] = ['claim', 'file', 'quote', 'population', 'dose', 'type', 'notes', 'decision', 'where', 'kind'].map((c) => cell(col[c]));
    if (k === 0 || claim === CLAIM_SHEET_HELP[1][0] || (!claim && !file && !quote)) continue;
    const d = decision.toLowerCase();
    const r = { row: k + 1, ...(sheets.length > 1 ? { tab: sheet.name } : {}), claim, accepted: false, reason: '', source: file || null, location: null, decision: col.decision >= 0 ? d || null : null,
      entry: { claim_text: claim, source_quote: quote, location: where || null, population, dose_or_condition: dose, claim_type: type || null, notes, event: d === 'edit' ? 'edited by the client from a draft' : d === 'accept' ? 'accepted by the client from a draft' : null } };
    out.push(r);
    const matches = sources.filter((x) => x.name === file);
    const key = `${claimNorm(claim)}|${normQuote(quote).toLowerCase()}`;
    // The review file's research tab is never imported, and a research statement on any other tab than the two
    // research tabs is refused, whatever its decision says.
    if (review) { r.reason = `the "${REVIEW_TAB}" tab is for review only: never imported`; continue; }
    if (kind === RESEARCH_LABEL && !research) { r.reason = `a research statement on the "${sheet.name}" tab: research statements are imported only from the "${NEAR_TAB}" or "${RESEARCH_TAB}" tab`; continue; }
    if (col.decision >= 0 && d === 'reject') { r.reason = 'you marked it Reject; not added'; r.rejected_by_you = true; continue; }
    // Research statements are Reject unless the client writes Accept or Edit; nothing there is preselected.
    if (research && col.decision >= 0 && !d) { r.reason = 'research statement with no decision: counts as Reject; not added'; r.rejected_by_you = true; continue; }
    if (col.decision >= 0 && !SHEET_DECISIONS.includes(d)) r.reason = d ? `the decision must be Accept, Edit or Reject (it says "${decision}")` : 'no decision yet: write Accept, Edit or Reject';
    else if (!claim) r.reason = 'the claim cell is empty';
    else if (type && !CLAIM_TYPES.includes(type)) r.reason = `claim type must be one of: ${CLAIM_TYPES.join(', ')}`;
    else if (!file) r.reason = 'the source file cell is empty';
    else if (matches.length !== 1) r.reason = matches.length ? `"${file}" matches more than one stored source; add a product` : `no stored source named "${file}" for this company (stored: ${sources.map((x) => x.name).join('; ') || 'none'})`;
    else if (!quote) r.reason = 'the quote cell is empty. No quote, no entry';
    else if (seen.has(key)) r.reason = `same claim and quote as row ${seen.get(key)}`;
    else {
      const dup = existing.find((e) => `${claimNorm(e.claim_text)}|${e.source_quote.toLowerCase()}` === key);
      const chk = quoteCheck(root, company, { source_id: matches[0].id, version: null, quote, location: where || null });
      if (dup) r.reason = `already in the ledger as ${dup.id}`;
      else if (!chk.ok) r.reason = `No quote, no entry: ${chk.said}`;
      else Object.assign(r, { accepted: true, reason: `quote found word for word in ${chk.source.name} version ${chk.source.version}, ${chk.location}`, source_id: matches[0].id, location: chk.location });
    }
    if (r.accepted) seen.set(key, `${r.tab ? `${r.tab} ` : ''}${r.row}`);
  }
  }
  return { rows: out };
}

/**
 * Import a filled-in Claim Sheet: only the rows that pass checkClaimSheet are added; the result lists both.
 * replace: the sheet becomes a new version of the whole ledger. Every row must pass (rows you marked Reject aside),
 * or nothing changes. The earlier entries are kept, marked "replaced", and are no longer used; the ledger version
 * goes up by one for the whole import.
 */
export function importClaimSheet(root, company, bytes, { who, at, product = null, replace = false }) {
  if (!who || !String(who).trim()) throw new SourceError('who added the entries is needed');
  const added = [], rejected = [];
  const rows = checkClaimSheet(root, company, bytes, { product, replace }).rows;
  if (replace) {
    const bad = rows.filter((r) => !r.accepted && !r.rejected_by_you);
    if (bad.length) throw new SourceError(`Nothing imported: ${bad.length} row(s) did not pass (${bad.map((r) => `row ${r.row}: ${r.reason}`).join('; ')}). A new ledger version is made only when every row passes.`);
    if (!rows.some((r) => r.accepted)) throw new SourceError('Nothing imported: the sheet has no rows to add.');
    const l = readLedger(root, company);
    const old = l.entries.filter((e) => e.status === 'active');
    for (const e of old) { e.status = 'replaced'; e.history.push({ event: 'replaced by a new ledger version from a Claim Sheet; no longer used', at, who: String(who).trim() }); }
    writeLedger(root, company, l);
    for (const r of rows) if (r.accepted) added.push(addEntry(root, company, { ...r.entry, source_id: r.source_id }, { who, at, batch: true }));
    const l2 = readLedger(root, company);
    l2.version += 1;
    l2.history.push({ version: l2.version, event: `new version from a Claim Sheet: ${old.length} entr${old.length === 1 ? 'y' : 'ies'} replaced${old.length ? ` (${old[0].id}-${old.at(-1).id})` : ''}, ${added.length} added (${added[0].id}-${added.at(-1).id})`, at, who: String(who).trim() });
    writeLedger(root, company, l2);
    for (const r of rows.filter((x) => x.rejected_by_you)) rejected.push({ row: r.row, claim: r.claim, reason: r.reason });
    return { added, rejected, replaced: old.map((e) => e.id), version: l2.version };
  }
  for (const r of rows) {
    if (!r.accepted) { rejected.push({ row: r.row, claim: r.claim, reason: r.reason }); continue; }
    try {
      added.push(addEntry(root, company, { ...r.entry, source_id: r.source_id }, { who, at }));
    } catch (e) { if (e instanceof SourceError) rejected.push({ row: r.row, claim: r.claim, reason: e.message }); else throw e; }
  }
  return { added, rejected };
}

// ------------------------------------------------------------ the client's match decisions (step 8 part 4)

export const MATCH_DECISIONS = ['confirmed', 'rejected', 'accepted'];
/**
 * Record the client's answer on one page claim and one ledger entry, with who and when:
 * "confirmed" (a possible match is the same claim), "rejected" (it is not), or "accepted" (the client checked a
 * "Check this against your source" row against the source). Nothing is ever decided without this record.
 */
export function recordMatch(root, company, { claim, entry_id, decision }, { who, at }) {
  if (!who || !String(who).trim()) throw new SourceError('who made the choice is needed');
  if (!at || Number.isNaN(new Date(at).getTime())) throw new SourceError('a valid date is needed');
  if (!MATCH_DECISIONS.includes(decision)) throw new SourceError(`the answer must be one of: ${MATCH_DECISIONS.join(', ')}`);
  if (!String(claim || '').trim()) throw new SourceError('the page claim is needed');
  const l = readLedger(root, company);
  const e = l.entries.find((x) => x.id === entry_id && x.status === 'active');
  if (!e) throw new SourceError(`ledger entry ${entry_id} was not found for this company`);
  l.match_decisions ||= [];
  const rec = { id: `M${String(l.match_decisions.length + 1).padStart(3, '0')}`, claim: String(claim).trim(),
    claim_norm: claimNorm(claim),
    entry_id, entry_version: e.source_version, decision, who: String(who).trim(), at };
  l.match_decisions.push(rec);
  l.version += 1;
  l.history.push({ version: l.version, event: `${decision} ${entry_id} for "${rec.claim}"`, at, who: rec.who });
  writeLedger(root, company, l);
  return { ...rec };
}
export const listMatchDecisions = (root, company) => structuredClone(readLedger(root, company).match_decisions || []);
