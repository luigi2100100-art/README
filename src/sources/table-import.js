// Step 8 Part A (owner plan approved 2026-12-12; code only, no model): draft ledger entries from a research brief's
// licensed-claims table. Nothing goes into the ledger here: the drafts become a Claim Sheet with a decision column,
// the client marks each row Accept, Edit or Reject, and the usual sheet check and import add only what passes.
//
// What code reads: a table whose header row has a "Licensed wording" column, or the Allowed column of a two-column
// "Allowed | Not allowed" table (the Not allowed column is never read). Each row becomes one draft:
//   - claim and quote: the licensed wording, without its outer quotation marks (checked word for word in the file);
//   - who it is for: the Population cell when it names a group in a few words; a generic population ("General adult
//     population") is left empty (no restriction); a longer cell goes to Notes for the client to shorten;
//   - notes: the other cells (grade, topic, labels), and where the row is in the brief.
// Never drafted: a table under a heading that says its claims are prohibited (red light, do not publish, not permitted,
// avoid), a table whose header names prohibited claims, a row with text marked "(INTERNAL", a wording under 4 words,
// and a wording the quote check cannot find.
import { listSources, readSource } from './store.js';
import { quoteCheck, CLAIM_SHEET_HELP, DECISION_HEADER, normQuote } from './ledger.js';
import { labelsAt } from './references.js';
import { isGenericPopulation } from './bands.js';
import { xlsxFromRows } from '../facts/load.js';

const CELL = /^(.*?\btable (\d+)) row (\d+) cell (\d+)$/;
export const WORDING_HEADER = /\blicen[cs]ed\b[^|]*\bwording\b/i;
export const PROHIBITED = /\b(prohibit\w*|red[- ]light|do not (?:publish|use|say)|not permitted|non-?compliant|banned|avoid|not allowed)\b/i;
const SECTION_HEADING = /^\d+(?:\.\d+)*\.?\s+\S/;
const INTERNAL = /\(\s*INTERNAL\b/i;
const SHORT_POPULATION_WORDS = 6;
const words = (t) => (normQuote(t).match(/[A-Za-z0-9][A-Za-z0-9'’-]*/g) || []).length;
/** Outer quotation marks and spaces removed: “Supports X.” -> Supports X. */
export const unquote = (t) => normQuote(t).replace(/^["'“‘]\s*/, '').replace(/\s*["'”’]$/, '').trim();

// A two-column table whose headers are "Allowed" and "Not allowed" (or Permitted / Not permitted, Acceptable /
// Prohibited, Compliant / Non-compliant…), in either order. Part A reads the Allowed column only (owner, 2026-12-12).
const ALLOWED_HEADER = /^\s*(?:allowed|permitted|acceptable|approved|compliant)\b/i;
/** Index of the Allowed column of a two-column "Allowed | Not allowed" header, or -1. */
export function allowedColumn(header) {
  if (header.length !== 2) return -1;
  const ok = (i) => ALLOWED_HEADER.test(header[i]) && !PROHIBITED.test(header[i]) && !/\bnot\b|\bnon-?/i.test(header[i]) && PROHIBITED.test(header[1 - i]);
  return ok(0) ? 0 : ok(1) ? 1 : -1;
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
  return draftRows(src, (quote) => quoteCheck(root, company, { source_id: src.source_id, version: src.version, quote }));
}

/** The drafting itself, for one read source; `check(quote)` is the quote check ({ ok, said, location }). */
export function draftRows(src, check) {
  const out = { source: { id: src.source_id, name: src.name, version: src.version }, tables: [], drafts: [], skipped: [] };
  for (const t of tablesOf(src.paragraphs)) {
    const header = (t.rows.get(1) || []).map((p) => p?.text.trim() || '');
    const where = `${t.key.replace(/^Body /, '')}${t.heading ? ` (under "${t.heading}")` : ''}`;
    const ac = allowedColumn(header);
    const wc = ac >= 0 ? ac : header.findIndex((h) => WORDING_HEADER.test(h));
    if (wc < 0) { out.tables.push({ table: t.key, used: false, reason: `no "Licensed wording" column and not an "Allowed | Not allowed" table (columns: ${header.join(' | ')})` }); continue; }
    if (t.heading && PROHIBITED.test(t.heading)) { out.tables.push({ table: t.key, used: false, reason: `its heading says these claims are not to be used: "${t.heading}"` }); continue; }
    // An "Allowed | Not allowed" table names prohibited claims in its other column by design; only that column is never read.
    if (header.some((h, i) => i !== (ac >= 0 ? 1 - ac : -1) && PROHIBITED.test(h))) { out.tables.push({ table: t.key, used: false, reason: `its columns name prohibited claims (${header.join(' | ')})` }); continue; }
    out.tables.push({ table: t.key, used: true, heading: t.heading, columns: header });
    const pc = header.findIndex((h) => /\b(population|who|audience)\b/i.test(h));
    for (const [r, cells] of [...t.rows.entries()].filter(([n]) => n > 1).sort((a, b) => a[0] - b[0])) {
      const cell = cells[wc];
      const at = `${where}, row ${r}`;
      const text = (p) => p?.text.trim() || '';
      if (!cell || !text(cell)) { out.skipped.push({ at, reason: 'the licensed wording cell is empty' }); continue; }
      if (cells.some((p) => INTERNAL.test(text(p)))) { out.skipped.push({ at, wording: text(cell), reason: 'the row has text marked INTERNAL' }); continue; }
      const wording = unquote(cell.text);
      if (words(wording) < 4) { out.skipped.push({ at, wording, reason: `the wording has ${words(wording)} word(s); at least 4 are needed for a quote` }); continue; }
      const chk = check(wording);
      if (!chk.ok) { out.skipped.push({ at, wording, reason: `the quote check failed: ${chk.said}` }); continue; }
      const pop = pc >= 0 ? text(cells[pc]) : '';
      const short = pop && words(pop) <= SHORT_POPULATION_WORDS && !/[;:]/.test(pop);
      const notes = [];
      // The "Not allowed" cell is never read, not even into Notes.
      cells.forEach((p, i) => { if (i !== wc && i !== pc && !(ac >= 0 && i === 1 - ac) && text(p) && header[i]) notes.push(`${header[i]}: ${text(p)}`); });
      if (pop && isGenericPopulation(pop)) notes.push(`Population in the brief: ${pop} (no restriction)`);
      else if (pop && !short) notes.push(`Population in the brief: ${pop}. Write in "Who it is for" only the group the claim is limited to`);
      const labels = labelsAt(src.paragraphs, { location: cell.location, text: cell.text }).map((l) => l.label);
      notes.push(`Drafted by code from ${at}`);
      out.drafts.push({ claim: wording, source: src.name, quote: wording, population: short && !isGenericPopulation(pop) ? pop : '', dose: '', claim_type: '',
        notes: notes.join('. '), labels, location: chk.location });
    }
  }
  return out;
}

/** The draft Claim Sheet: the usual columns plus the decision column, left empty for the client. */
export function draftSheetXlsx(drafts) {
  const header = [...CLAIM_SHEET_HELP[0], DECISION_HEADER];
  const help = [...CLAIM_SHEET_HELP[1], 'Write Accept, Edit (after changing the row) or Reject. Rows left empty are not imported.'];
  const rows = drafts.map((d) => [d.claim, d.source, d.quote, d.population, d.dose, d.claim_type, d.notes, '']);
  return xlsxFromRows([header, help, ...rows], 'Claim Sheet', [40, 34, 60, 28, 22, 20, 50, 22]);
}

/** Find a stored source by id ("S001") or file name, for one company only. */
export function findSource(root, company, ref) {
  const all = listSources(root, company);
  return all.find((s) => s.id === ref) || all.find((s) => s.name === ref) || null;
}
