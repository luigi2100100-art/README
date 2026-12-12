// Step 8 part 3 (code only, no model calls): the claim ledger and the source-quote check (SPEC 3.4).
// Every entry carries a quote that must appear word for word in the stored text of the named source file and version:
// only spacing and typographic quotes are normalised, the quote is at least 4 words, and it lies within one paragraph.
// No quote, no entry. When a source gets a new version, entries that point at it are re-checked against it.
// The ledger is versioned per company; a report records the ledger version used. Bands (part 4) are not built here.
import fs from 'node:fs';
import path from 'node:path';
import { companyDir, readSource, listSources, addSource, SourceError } from './store.js';
import { xlsxFromRows, readTemplateRows } from '../facts/load.js';
import { norm } from '../detect/detect.js';

export const CLAIM_TYPES = ['structure_function', 'safety', 'comparative', 'dose', 'population', 'other'];
export const MIN_QUOTE_WORDS = 4;
const HEDGES = /\b(may|might|can|could|help|helps|supports?|promotes?|contributes?)\b/gi;
const CITED = /\([^()]*\b(?:19|20)\d{2}[a-z]?\)|\[[A-Z]?\d+(?:\.\d+)?(?::\s*[\d,\s–-]+)?\]|\bet al\.?/;

/** Only spacing (any run of whitespace, no-break spaces included) and typographic quotes are normalised. */
export const normQuote = (t) => String(t ?? '').replace(/[‘’‛′]/g, "'").replace(/[“”‟″]/g, '"').replace(/[\s   ]+/g, ' ').trim();
/** The key a page claim is remembered by (the same in src/sources/bands.js). */
export const claimNorm = (t) => norm(normQuote(t)).replace(/[.!?;:,]+$/, '').trim();
const wordCount = (t) => (normQuote(t).match(/[A-Za-z0-9][A-Za-z0-9'’-]*/g) || []).length;

/**
 * The source-quote check. Returns { ok, said, location?, paragraph? }. A source of another company is "not found".
 */
export function quoteCheck(root, company, { source_id, version = null, quote }) {
  const q = normQuote(quote);
  if (!q) return { ok: false, said: 'no quote' };
  if (wordCount(q) < MIN_QUOTE_WORDS) return { ok: false, said: `the quote has ${wordCount(q)} word(s); at least ${MIN_QUOTE_WORDS} are needed` };
  let src;
  try { src = readSource(root, company, source_id, version); } catch (e) { if (e instanceof SourceError) return { ok: false, said: e.message }; throw e; }
  const p = src.paragraphs.find((x) => normQuote(x.text).includes(q));
  if (!p) {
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
 * entry: { claim_text, source_id, source_quote, version?, claim_type?, population?, dose_or_condition? }
 */
export function addEntry(root, company, entry, { who, at }) {
  if (!who || !String(who).trim()) throw new SourceError('who added the entry is needed');
  if (!String(entry.claim_text || '').trim()) throw new SourceError('the claim wording is needed');
  if (entry.claim_type && !CLAIM_TYPES.includes(entry.claim_type)) throw new SourceError(`claim type must be one of: ${CLAIM_TYPES.join(', ')}`);
  const chk = quoteCheck(root, company, { source_id: entry.source_id, version: entry.version ?? null, quote: entry.source_quote });
  if (!chk.ok) throw new SourceError(`No quote, no entry: ${chk.said}.`);
  const l = readLedger(root, company);
  const rec = {
    id: `L${String(l.entries.length + 1).padStart(3, '0')}`,
    claim_text: String(entry.claim_text).trim(), claim_type: entry.claim_type || null,
    population: entry.population || null, dose_or_condition: entry.dose_or_condition || null,
    hedge_words: [...new Set((String(entry.claim_text).match(HEDGES) || []).map((w) => w.toLowerCase()))],
    source_id: chk.source.source_id, source_name: chk.source.name, source_version: chk.source.version, source_sha256: chk.source.sha256,
    source_quote: normQuote(entry.source_quote), source_location: chk.location, source_paragraph: chk.paragraph, source_strength: strengthOf(chk.source, chk.paragraph),
    status: 'active', added_by: String(who).trim(), added_at: at,
    history: [{ event: `added; quote found in version ${chk.source.version}`, at, who: String(who).trim() }],
  };
  l.entries.push(rec);
  l.version += 1;
  l.history.push({ version: l.version, event: `added ${rec.id}`, at, who: rec.added_by });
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
      Object.assign(e, { source_version: target, source_sha256: chk.source.sha256, source_location: chk.location, source_paragraph: chk.paragraph });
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
  ['Claim', 'Source file', 'Quote from the source', 'Who it is for', 'Dose or condition', 'Claim type'],
  ['One claim per row, as you want to say it.', 'The file name, as stored (see "sources list").', 'At least 4 words, copied exactly from one paragraph of that file.', 'Optional, e.g. "trained adults".', 'Optional, e.g. "3-5 g a day".', `Optional: ${CLAIM_TYPES.join(', ')}.`],
];
/** The blank Claim Sheet. With `files`, the help row lists the stored file names to copy into "Source file". */
export const claimSheetXlsx = ({ files = [] } = {}) => {
  const help = [...CLAIM_SHEET_HELP[1]];
  if (files.length) help[1] = `${help[1]} Stored: ${files.join('; ')}`;
  return xlsxFromRows([CLAIM_SHEET_HELP[0], help], 'Claim Sheet', [40, 34, 60, 22, 22, 20]);
};

/**
 * Check each row of a filled-in Claim Sheet, writing nothing: the same checks the import makes.
 * Returns { rows: [{ row, claim, accepted, reason, source, location }] }.
 */
export function checkClaimSheet(root, company, bytes, { product = null } = {}) {
  const rows = readTemplateRows(bytes);
  const sources = listSources(root, company, { product });
  const existing = listEntries(root, company).entries;
  const seen = new Map();
  const out = [];
  for (const [k, row] of rows.entries()) {
    const [claim = '', file = '', quote = '', population = '', dose = '', type = ''] = row.map((x) => String(x ?? '').trim());
    if (k === 0 || claim === CLAIM_SHEET_HELP[1][0] || (!claim && !file && !quote)) continue;
    const r = { row: k + 1, claim, accepted: false, reason: '', source: file || null, location: null, entry: { claim_text: claim, source_quote: quote, population, dose_or_condition: dose, claim_type: type || null } };
    out.push(r);
    const matches = sources.filter((x) => x.name === file);
    const key = `${claimNorm(claim)}|${normQuote(quote).toLowerCase()}`;
    if (!claim) r.reason = 'the claim cell is empty';
    else if (type && !CLAIM_TYPES.includes(type)) r.reason = `claim type must be one of: ${CLAIM_TYPES.join(', ')}`;
    else if (!file) r.reason = 'the source file cell is empty';
    else if (matches.length !== 1) r.reason = matches.length ? `"${file}" matches more than one stored source; add a product` : `no stored source named "${file}" for this company (stored: ${sources.map((x) => x.name).join('; ') || 'none'})`;
    else if (!quote) r.reason = 'the quote cell is empty. No quote, no entry';
    else if (seen.has(key)) r.reason = `same claim and quote as row ${seen.get(key)}`;
    else {
      const dup = existing.find((e) => `${claimNorm(e.claim_text)}|${e.source_quote.toLowerCase()}` === key);
      const chk = quoteCheck(root, company, { source_id: matches[0].id, version: null, quote });
      if (dup) r.reason = `already in the ledger as ${dup.id}`;
      else if (!chk.ok) r.reason = `No quote, no entry: ${chk.said}`;
      else Object.assign(r, { accepted: true, reason: `quote found word for word in ${chk.source.name} version ${chk.source.version}, ${chk.location}`, source_id: matches[0].id, location: chk.location });
    }
    if (r.accepted) seen.set(key, r.row);
  }
  return { rows: out };
}

/**
 * Import a filled-in Claim Sheet: only the rows that pass checkClaimSheet are added; the result lists both.
 */
export function importClaimSheet(root, company, bytes, { who, at, product = null }) {
  if (!who || !String(who).trim()) throw new SourceError('who added the entries is needed');
  const added = [], rejected = [];
  for (const r of checkClaimSheet(root, company, bytes, { product }).rows) {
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
