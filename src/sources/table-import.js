// Step 8 Part A (owner plan approved 2026-12-12; code only, no model): draft ledger entries from a research brief's
// licensed-claims table. Nothing goes into the ledger here: the drafts become a Claim Sheet with a decision column,
// the client marks each row Accept, Edit or Reject, and the usual sheet check and import add only what passes.
//
// What code reads: a table whose header row has a "Licensed wording" column, or the Allowed column of a two-column
// "Allowed | Not allowed" table, or the Use Instead column of a "Prohibited Claim | Use Instead" table (the Not allowed
// and Prohibited Claim columns are never read). A cell with wordings separated by " / " gives one draft per wording.
// Each wording becomes one draft, located at its own cell:
//   - claim and quote: the licensed wording, without its outer quotation marks (checked word for word in the file);
//   - who it is for: the Population cell when it names a group in a few words; a generic population ("General adult
//     population") is left empty (no restriction); a longer cell goes to Notes for the client to shorten;
//   - notes: the other cells (grade, topic, labels), and where the row is in the brief.
// Never drafted: a table under a heading that says its claims are prohibited (red light, do not publish, not permitted,
// avoid), a table whose header names prohibited claims, a row with text marked "(INTERNAL", a wording under 4 words
// (2-3 words when it is the whole cell or one " / " part of it), a cell saying there is no usable wording, a disease
// claim (including risk reduction, preventing or protecting against a condition or event), a disclaimer (the FDA statement is handled by rule I1), and a wording the
// quote check cannot find in its own cell.
import { listSources, readSource } from './store.js';
import { quoteCheck, CLAIM_SHEET_HELP, DECISION_HEADER, WHERE_HEADER, HINT_HEADER, CLAIMS_TAB, RESEARCH_TAB, RESEARCH_LABEL, NEAR_TAB, REVIEW_TAB, KIND_HEADER, MIN_SHORT_QUOTE_WORDS, SPLIT_WORDINGS, normQuote } from './ledger.js';
import { labelsAt } from './references.js';
import { isGenericPopulation } from './bands.js';
import { xlsxFromSheets } from '../facts/load.js';

const CELL = /^(.*?\btable (\d+)) row (\d+) cell (\d+)$/;
export const WORDING_HEADER = /\blicen[cs]ed\b[^|]*\bwording\b/i;
export const PROHIBITED = /\b(prohibit\w*|red[- ]light|do not (?:publish|use|say)|not permitted|non-?compliant|banned|avoid|not allowed)\b/i;
const SECTION_HEADING = /^\d+(?:\.\d+)*\.?\s+\S/;
// A heading that says "internal" in any phrasing: Part B never sends what is under it, and Part A never reads a table
// under it (owner, 2026-12-12).
export const INTERNAL_HEADING = /\binternal(?:ly)?\b/i;
const INTERNAL = /\(\s*INTERNAL\b/i;
const SHORT_POPULATION_WORDS = 6;
const words = (t) => (normQuote(t).match(/[A-Za-z0-9][A-Za-z0-9'’-]*/g) || []).length;
/** Outer quotation marks and spaces removed: “Supports X.” -> Supports X. */
export const unquote = (t) => normQuote(t).replace(/^["'“‘]\s*/, '').replace(/\s*["'”’]$/, '').trim();

// A two-column table whose headers are "Allowed" and "Not allowed" (or Permitted / Not permitted, Acceptable /
// Prohibited, Compliant / Non-compliant…), or "Prohibited Claim" and "Use Instead", in either order. Part A reads the
// Allowed or Use Instead column only, never the other one (owner, 2026-12-12).
const ALLOWED_HEADER = /^\s*(?:allowed|permitted|acceptable|approved|compliant)\b|^\s*(?:use|say)\s+instead\b/i;
/** Index of the Allowed (or Use Instead) column of a two-column "Allowed | Not allowed" header, or -1. */
export function allowedColumn(header) {
  if (header.length !== 2) return -1;
  const ok = (i) => ALLOWED_HEADER.test(header[i]) && !PROHIBITED.test(header[i]) && !/\bnot\b|\bnon-?/i.test(header[i]) && PROHIBITED.test(header[1 - i]);
  return ok(0) ? 0 : ok(1) ? 1 : -1;
}
// Disclaimers and required statements are not claims: never drafted. The FDA statement is checked and added by rule
// I1 (FDA-DISC-01, src/fix/plan.js); a "consult your healthcare professional" line is a warning, not a claim.
export const DISCLAIMER = /\bnot been evaluated by the (?:U\.?S\.? )?food and drug administration\b|\bnot intended to diagnose\b|\bconsult (?:with )?(?:your|a) (?:healthcare|health care|medical|doctor|physician|pharmacist)/i;
export const DISCLAIMER_REASON = 'a disclaimer or required statement, not a claim: left out of the ledger (the FDA statement is handled by rule I1)';
// A claims cell that says there is no usable wording ("Not usable — do not reference these conditions", "No compliant
// alternative") is not a claim: never drafted (found on a seen brief, 2026-12-12; a general guard).
export const NO_WORDING = /\bnot usable\b|\bno (?:compliant|permitted|acceptable) (?:substitute|alternative|wording|framing)\b|\bdo not (?:reference|mention|use|say|publish)\b|^\s*(?:none|n\/a|-+|—)\s*$/i;
// A cell holding several wordings separated by " / " gives one draft per wording; each part is a whole wording.
const SPLIT = SPLIT_WORDINGS;

// Disease claims are never drafted (Part A and Part B). Besides the disease words, wording about reducing a risk,
// preventing or protecting against a condition or event (falls, fractures) is a disease claim (owner, 2026-12-12).
const DISEASE_WORDS = /\b(?:cur(?:e|es|ed|ing)|treat(?:s|ed|ing|ment)?|prevent(?:s|ed|ing|ion|ive)?|diagnos\w*|heal(?:s|ed|ing)?|disease|disorder|fractures?)\b/;
const RISK_WORDS = /\b(?:reduc|lower|decreas|cut|minimi[sz]|lessen)\w*(?:\s+[\w'\/-]+){0,4}?\s+risks?\b|\brisks?\W+(?:of\W+)?(?:[\w'-]+\W+){0,3}?(?:reduc|lower|decreas)\w*|\brisk[- ]reduc\w*|\bprotect\w*(?:\W+[\w'-]+){0,3}?\W+against\b|\b(?:ward|stav)(?:e|es|ed|ing|s)? off\b/;
export const DISEASE = new RegExp(`${DISEASE_WORDS.source}|${RISK_WORDS.source}`, 'i');

// Paragraphs under a heading that names allowed wording go on the claims tab (owner, 2026-12-12), decided by the
// heading text: Allowed, Permitted, Approved, Lower-Risk … Claims, Use Instead, Compliant alternatives, Licensed
// wording. Never under a heading that says Prohibited, Not allowed, Red Light, Non-Compliant (PROHIBITED wins).
export const CLAIMS_HEADING = /\b(?:allowed|permitted|approved|acceptable|lower[- ]risk|use instead|compliant alternatives?|licen[cs]ed (?:wording|claims?))\b/i;
const NUMBERED = /^\d+(?:\.\d+)*\.?\s+\S/;
const headingLike = (p) => !CELL.test(p.location || '') && (/^Body heading/.test(p.location || '') || (p.text.trim().length < 120 && !/[.;]$/.test(p.text.trim()) && (NUMBERED.test(p.text.trim()) || CLAIMS_HEADING.test(p.text) || PROHIBITED.test(p.text))));
/** Every place whose drafts go on the claims tab: claims-column cells, and paragraphs under a claims heading. */
export function claimsPlaces(src) {
  const out = new Map(claimsCells(src));
  let under = null;
  for (const p of src.paragraphs) {
    if (CELL.test(p.location || '')) continue;
    if (headingLike(p)) { const h = p.text.trim(); under = CLAIMS_HEADING.test(h) && !PROHIBITED.test(h) ? h : null; continue; }
    if (under && p.text.trim()) out.set(p.location, { heading: under });
  }
  return out;
}

/** Where Part A reads in one source: the cells of its claims columns, by location -> { table, column }. */
export function claimsCells(src) {
  const out = new Map();
  for (const t of tablesOf(src.paragraphs)) {
    const header = (t.rows.get(1) || []).map((p) => p?.text.trim() || '');
    const wc = claimsColumn(t, header);
    if (wc < 0) continue;
    for (const [r, cells] of t.rows) if (r > 1 && cells[wc]) out.set(cells[wc].location, { table: t.key, column: header[wc], heading: t.heading });
  }
  return out;
}
/** The column Part A reads in one table, or -1 when the table is not read (same guards as draftRows). */
function claimsColumn(t, header) {
  const ac = allowedColumn(header);
  const wc = ac >= 0 ? ac : header.findIndex((h) => WORDING_HEADER.test(h));
  if (wc < 0 || t.internal) return -1;
  if (header.some((h, i) => i !== (ac >= 0 ? 1 - ac : -1) && PROHIBITED.test(h))) return -1;
  return wc;
}

/**
 * A heading saying "internal" that the table sits under, or null. Looks back to the table's numbered or styled heading
 * (included), or an Allowed / claims heading, and checks every heading-like line on the way, as Part B does.
 */
function internalHeadingBefore(paragraphs, idx) {
  for (let j = idx - 1; j >= 0; j--) {
    const p = paragraphs[j], t = p.text.trim();
    if (CELL.test(p.location || '') || !t) continue;
    const styled = /\bheading, paragraph \d+$/.test(p.location || '');
    const short = t.length < 90 && words(t) <= 12 && !/[.;!]$/.test(t);
    if ((styled || short) && INTERNAL_HEADING.test(t)) return t;
    if (styled || (short && SECTION_HEADING.test(t)) || (short && CLAIMS_HEADING.test(t) && !PROHIBITED.test(t))) return null;
  }
  return null;
}

/** The tables of one stored source: [{ key, table, rows: Map(row -> [cells]), heading, firstIdx }]. */
export function tablesOf(paragraphs) {
  const tables = new Map();
  paragraphs.forEach((p, i) => {
    const m = CELL.exec(p.location || '');
    if (!m) return;
    if (!tables.has(m[1])) tables.set(m[1], { key: m[1], table: +m[2], rows: new Map(), firstIdx: i });
    const t = tables.get(m[1]);
    if (!t.rows.has(+m[3])) t.rows.set(+m[3], []);
    t.rows.get(+m[3])[+m[4] - 1] = p;
  });
  for (const t of tables.values()) {
    t.internal = internalHeadingBefore(paragraphs, t.firstIdx);
    // The nearest numbered section heading before the table (text in tables does not count).
    t.heading = null;
    for (let j = t.firstIdx - 1; j >= 0; j--) {
      const p = paragraphs[j];
      if (!CELL.test(p.location || '') && SECTION_HEADING.test(p.text.trim()) && p.text.trim().length < 120) { t.heading = p.text.trim(); break; }
    }
  }
  return [...tables.values()];
}

/**
 * Drafts from one stored source's licensed-claims tables. Returns { source, tables, drafts, skipped }.
 * tables: every table with whether it was used and why not; skipped: rows not drafted, with the reason.
 */
export function draftFromTables(root, company, sourceId, { version = null } = {}) {
  const src = readSource(root, company, sourceId, version);
  return draftRows(src, (quote, location) => quoteCheck(root, company, { source_id: src.source_id, version: src.version, quote, location }));
}

/** The drafting itself, for one read source; `check(quote, location)` is the quote check ({ ok, said, location }). */
export function draftRows(src, check) {
  const out = { source: { id: src.source_id, name: src.name, version: src.version }, tables: [], drafts: [], skipped: [] };
  for (const t of tablesOf(src.paragraphs)) {
    const header = (t.rows.get(1) || []).map((p) => p?.text.trim() || '');
    const where = `${t.key.replace(/^Body /, '')}${t.heading ? ` (under "${t.heading}")` : ''}`;
    const ac = allowedColumn(header);
    const wc = ac >= 0 ? ac : header.findIndex((h) => WORDING_HEADER.test(h));
    if (wc < 0) { out.tables.push({ table: t.key, used: false, reason: `no "Licensed wording" column and not an "Allowed | Not allowed" table (columns: ${header.join(' | ')})` }); continue; }
    if (t.internal) { out.tables.push({ table: t.key, used: false, reason: `it sits under a heading marked internal: "${t.internal}"` }); continue; }
    // A table whose own headers name an allowed-side column (Licensed wording, Allowed, Use Instead) has that column
    // read even under a Prohibited or Non-Compliant heading; its prohibited column never is (owner, 2026-12-12). The
    // heading rule governs paragraphs and tables with no allowed-side column (Part B never sends those sections).
    // An "Allowed | Not allowed" table names prohibited claims in its other column by design; only that column is never read.
    if (header.some((h, i) => i !== (ac >= 0 ? 1 - ac : -1) && PROHIBITED.test(h))) { out.tables.push({ table: t.key, used: false, reason: `its columns name prohibited claims (${header.join(' | ')})` }); continue; }
    out.tables.push({ table: t.key, used: true, heading: t.heading, columns: header });
    const pc = header.findIndex((h) => /\b(population|who|audience)\b/i.test(h));
    for (const [r, cells] of [...t.rows.entries()].filter(([n]) => n > 1).sort((a, b) => a[0] - b[0])) {
      const cell = cells[wc];
      const at = `${where}, row ${r}`;
      const text = (p) => p?.text.trim() || '';
      if (!cell || !text(cell)) { out.skipped.push({ at, reason: `the ${header[wc]} cell is empty` }); continue; }
      if (cells.some((p) => INTERNAL.test(text(p)))) { out.skipped.push({ at, wording: text(cell), reason: 'the row has text marked INTERNAL' }); continue; }
      const parts = normQuote(cell.text).split(SPLIT).map(unquote).filter(Boolean);
      for (const wording of parts) {
        const atp = parts.length > 1 ? `${at} (part ${parts.indexOf(wording) + 1} of ${parts.length})` : at;
        // 2-3 words are allowed: each wording is the whole cell or one whole " / " part of it (owner, 2026-12-12).
        if (words(wording) < MIN_SHORT_QUOTE_WORDS) { out.skipped.push({ at: atp, wording, reason: `the wording has ${words(wording)} word(s); at least ${MIN_SHORT_QUOTE_WORDS} are needed for a whole cell, at least 4 for a quote` }); continue; }
        if (NO_WORDING.test(wording)) { out.skipped.push({ at: atp, wording, reason: 'the cell says there is no usable wording; not a claim' }); continue; }
        if (DISCLAIMER.test(wording)) { out.skipped.push({ at: atp, wording, reason: DISCLAIMER_REASON }); continue; }
        if (DISEASE.test(wording)) { out.skipped.push({ at: atp, wording, reason: 'a disease claim (including reducing a risk, or preventing or protecting against a condition or event); never drafted' }); continue; }
        const chk = check(wording, cell.location);
        if (!chk.ok) { out.skipped.push({ at: atp, wording, reason: `the quote check failed: ${chk.said}` }); continue; }
        const pop = pc >= 0 ? text(cells[pc]) : '';
        const short = pop && words(pop) <= SHORT_POPULATION_WORDS && !/[;:]/.test(pop);
        const notes = [];
        // The "Not allowed" / "Prohibited Claim" cell is never read, not even into Notes.
        cells.forEach((p, i) => { if (i !== wc && i !== pc && !(ac >= 0 && i === 1 - ac) && text(p) && header[i]) notes.push(`${header[i]}: ${text(p)}`); });
        if (pop && isGenericPopulation(pop)) notes.push(`Population in the brief: ${pop} (no restriction)`);
        else if (pop && !short) notes.push(`Population in the brief: ${pop}. Write in "Who it is for" only the group the claim is limited to`);
        const labels = labelsAt(src.paragraphs, { location: cell.location, text: cell.text }).map((l) => l.label);
        notes.push(`Drafted by code from ${atp}`);
        out.drafts.push({ claim: wording, source: src.name, quote: wording, population: short && !isGenericPopulation(pop) ? pop : '', dose: '', claim_type: '',
          notes: notes.join('. '), labels, location: chk.location, tier: 'claims_table' });
      }
    }
  }
  return out;
}

/**
 * The draft Claim Sheet: the usual columns, where the quote is in the source, the "close to licensed wording" hint,
 * the kind of draft, and the decision column, left empty for the client. Tabs set by code (owner, 2026-12-12):
 * "From a claims table" (claims, Allowed and Use Instead columns) first; "Close to licensed wording": only the research
 * statements that carry a hint, labelled "Research statement, not licensed wording", where an empty decision counts as
 * Reject. The full "Research statements" tab is added only with includeResearch (--include-research); otherwise it goes
 * to the review file (reviewSheetXlsx), which is never imported.
 */
const SHEET_HEADER = () => [...CLAIM_SHEET_HELP[0], WHERE_HEADER, HINT_HEADER, KIND_HEADER, DECISION_HEADER];
const SHEET_WIDTHS = [40, 34, 60, 28, 22, 20, 50, 30, 40, 26, 22];
const sheetHelp = (research, review = false) => [...CLAIM_SHEET_HELP[1], 'The paragraph or table cell the quote is from. Kept when you import.', 'A hint only: similar wording found in your ledger or in a claims-table draft. Never a match.',
  research ? 'From body text or a table that is not a claims table.' : 'From a claims, Allowed or Use Instead column.',
  review ? 'For review only. This file is never imported.' : research ? 'Write Accept or Edit to add a row. Rows left empty count as Reject.' : 'Write Accept, Edit (after changing the row) or Reject. Rows left empty are not imported.'];
const sheetRow = (d) => [d.claim, d.source, d.quote, d.population, d.dose, d.claim_type, d.notes, d.location || '', d.hint || '', d.tier === 'claims_table' ? CLAIMS_TAB : RESEARCH_LABEL, ''];
export function draftSheetXlsx(drafts, { includeResearch = false } = {}) {
  const claims = drafts.filter((d) => d.tier === 'claims_table'), research = drafts.filter((d) => d.tier !== 'claims_table');
  const tab = (name, rows, isResearch) => ({ name, rows: [SHEET_HEADER(), sheetHelp(isResearch), ...rows.map(sheetRow)], widths: SHEET_WIDTHS });
  return xlsxFromSheets([tab(CLAIMS_TAB, claims, false), includeResearch ? tab(RESEARCH_TAB, research, true) : tab(NEAR_TAB, research.filter((d) => d.hint), true)]);
}
/** The review file: every research statement, on a tab that is never imported. */
export function reviewSheetXlsx(drafts) {
  const research = drafts.filter((d) => d.tier !== 'claims_table');
  return xlsxFromSheets([{ name: REVIEW_TAB, rows: [SHEET_HEADER(), sheetHelp(true, true), ...research.map(sheetRow)], widths: SHEET_WIDTHS }]);
}

/** Find a stored source by id ("S001") or file name, for one company only. */
export function findSource(root, company, ref) {
  const all = listSources(root, company);
  return all.find((s) => s.id === ref) || all.find((s) => s.name === ref) || null;
}
