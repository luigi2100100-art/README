// Step 8 Part A: drafting ledger entries from a licensed-claims table by code (no model), the draft sheet with the
// client's decision column, the Notes column, and a Claim Sheet imported as a new ledger version.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT } from './helpers.js';
import { addSource } from '../src/sources/store.js';
import { checkClaimSheet, importClaimSheet, listEntries, CLAIM_SHEET_HELP, DECISION_HEADER, WHERE_HEADER, HINT_HEADER, RESEARCH_TAB, CLAIMS_TAB, RESEARCH_LABEL, claimSheetXlsx } from '../src/sources/ledger.js';
import { draftFromTables, draftRows, draftSheetXlsx, unquote } from '../src/sources/table-import.js';
import { differences } from '../src/sources/bands.js';
import { xlsxFromRows, readTemplateRows } from '../src/facts/load.js';

const AT = '2026-12-12T10:00:00Z';
const OMEGA = 'Executive_Research_Brief_Omega-3_V5.1_Writer-Facing.docx';
const CREATINE = 'Executive_Research_Brief_Creatine_V3_Writer-Facing.docx';
const bytes = (f) => fs.readFileSync(path.join(ROOT, 'tests/clean', f));
function store() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'table-'));
  addSource(root, 'Co', { name: OMEGA, bytes: bytes(`Copy of ${OMEGA}`), kind: 'research_brief', who: 'Ana', at: AT });
  addSource(root, 'Co', { name: CREATINE, bytes: bytes(CREATINE), kind: 'research_brief', who: 'Ana', at: AT });
  return root;
}
/** A made-up source: paragraphs from [location, text] pairs; the quote check is a plain substring check. */
const fake = (cells) => ({ source_id: 'S009', name: 'brief.docx', version: 1, paragraphs: cells.map(([location, text], idx) => ({ location, text, idx })) });
const check = (src) => (q) => (src.paragraphs.some((p) => p.text.includes(q)) ? { ok: true, location: src.paragraphs.find((p) => p.text.includes(q)).location } : { ok: false, said: 'the quote is not in brief.docx (version 1) word for word' });
const table = (n, rows) => rows.flatMap((r, i) => r.map((t, j) => [`Body table ${n} row ${i + 1} cell ${j + 1}`, t]));

test('both briefs: only the "Licensed wording" table is drafted; myth, red-light and evidence tables are not', () => {
  const root = store();
  const o = draftFromTables(root, 'Co', 'S001');
  assert.deepEqual(o.tables.filter((t) => t.used).map((t) => t.table), ['Body table 2']);
  assert.match(o.tables.find((t) => t.table === 'Body table 3').reason, /no "Licensed wording" column and not an "Allowed \| Not allowed" table \(columns: Prohibited Claim/);
  assert.deepEqual(o.drafts.map((d) => d.claim), ['Omega-3 fatty acids are incorporated into cell membranes throughout the body.', 'EPA and DHA can alter membrane composition and influence cell signalling.',
    'Provides EPA and DHA, which are omega-3 fatty acids.', 'Taking with a meal may improve tolerability.']);
  assert.ok(o.drafts.every((d) => d.quote === d.claim && d.population === '' && /General adult population \(no restriction\)/.test(d.notes)));
  assert.deepEqual(o.drafts[3].labels, ['[P89: 3, 19]']);
  const c = draftFromTables(root, 'Co', 'S002');
  assert.equal(c.drafts.length, 5);
  assert.deepEqual(c.drafts.map((d) => d.population), ['', '', '', 'Older adults performing resistance training', 'Vegetarians']);
  assert.match(c.drafts[0].notes, /Population in the brief: Heavy anaerobic exercise; public copy addresses adults 19\+ per the Client Brief\. Write in "Who it is for" only the group/);
  assert.deepEqual(o.skipped.concat(c.skipped), []);
});

test('guards: prohibited headings or columns, INTERNAL text, short wordings and quotes not found are never drafted', () => {
  const header = ['Licenced Wording', 'Population', 'Evidence'];
  const src = fake([
    ['Body paragraph 1', '5.1 Permitted claims'],
    ...table(1, [header, ['“Supports normal muscle function in adults.”', 'Adults', '[P1: 1]'], ['“Supports energy (INTERNAL: check with legal).”', 'Adults', '[P2: 1]'], ['“Bones.”', 'Adults', '[P3: 1]']]),
    ['Body paragraph 2', '5.2 Prohibited claims (do not publish)'],
    ...table(2, [header, ['“Cures fatigue in all adults quickly.”', 'Adults', '[P4: 1]']]),
    ['Body paragraph 3', '5.3 More claims'],
    ...table(3, [['Prohibited claim', 'Licensed wording'], ['Cures colds', '“Supports the normal immune function.”']]),
    ...table(4, [['Population', 'Licensed wording', 'Grade'], ['Older adults', '“May support normal bone strength in older adults.”', 'Moderate']]),
  ]);
  const r = draftRows(src, check(src));
  // Table 2 has its own Licensed wording column: read even under a prohibited heading (owner, 2026-12-12); its only
  // wording is a disease claim, so nothing is drafted from it.
  assert.deepEqual(r.tables.map((t) => t.used), [true, true, false, true]);
  assert.match(r.tables[2].reason, /columns name prohibited claims/);
  assert.deepEqual(r.drafts.map((d) => [d.claim, d.population]), [['Supports normal muscle function in adults.', ''], ['May support normal bone strength in older adults.', 'Older adults']]);
  assert.deepEqual(r.skipped.map((x) => x.reason), ['the row has text marked INTERNAL', 'the wording has 1 word(s); at least 2 are needed for a whole cell, at least 4 for a quote',
    'a disease claim (including reducing a risk, or preventing or protecting against a condition or event); never drafted']);
  // A quote the check cannot find is not drafted.
  const r2 = draftRows(src, () => ({ ok: false, said: 'the quote is not in brief.docx (version 1) word for word' }));
  assert.equal(r2.drafts.length, 0);
  assert.match(r2.skipped[0].reason, /quote check failed/);
  // No licensed-claims table at all: nothing drafted.
  assert.deepEqual(draftRows(fake(table(1, [['Myth', 'Verdict'], ['Creatine is a steroid', 'False']])), () => ({ ok: true })).drafts, []);
  assert.equal(unquote('  “Supports X and Y.” '), 'Supports X and Y.');
});

test('draft sheet: the client marks Accept, Edit or Reject; rows without a decision are never imported', () => {
  const root = store();
  const drafts = draftFromTables(root, 'Co', 'S001').drafts;
  const sheet = draftSheetXlsx(drafts);
  const rows = readTemplateRows(sheet);
  assert.deepEqual(rows[0], [...CLAIM_SHEET_HELP[0], WHERE_HEADER, HINT_HEADER, 'Kind of draft', DECISION_HEADER]);
  const D = rows[0].indexOf(DECISION_HEADER);
  assert.equal(checkClaimSheet(root, 'Co', sheet).rows.filter((r) => r.accepted).length, 0, 'no decisions yet: nothing would be added');
  // The client decides: Accept, Edit (with a changed "who it is for"), Reject, and one left empty.
  rows[2][D] = 'Accept'; rows[3][D] = 'edit'; rows[3][3] = 'Adults'; rows[4][D] = 'Reject';
  const filled = xlsxFromRows(rows, 'Claim Sheet');
  const chk = checkClaimSheet(root, 'Co', filled).rows;
  assert.deepEqual(chk.map((r) => [r.accepted, r.decision]), [[true, 'accept'], [true, 'edit'], [false, 'reject'], [false, null]]);
  assert.match(chk[3].reason, /no decision yet/);
  const imp = importClaimSheet(root, 'Co', filled, { who: 'Ana', at: AT });
  assert.equal(imp.added.length, 2);
  assert.match(imp.added[1].history[0].event, /edited by the client from a draft/);
  assert.deepEqual(imp.added[0].links.labels.map((l) => l.label), ['[P7: 1, 2]']);
});

test('Notes column: kept on the entry, never checked; older 6-column sheets still import', () => {
  const root = store();
  assert.deepEqual(readTemplateRows(claimSheetXlsx())[0].at(-1), 'Notes');
  const q = 'May support muscle mass and strength in older adults who also do resistance training.';
  const sheet = xlsxFromRows([CLAIM_SHEET_HELP[0], CLAIM_SHEET_HELP[1], [q, CREATINE, q, 'Older adults who train', '', 'population', 'General adult population; public copy addresses adults 19+; not a claim for everyone']], 'Claim Sheet');
  const e = importClaimSheet(root, 'Co', sheet, { who: 'Ana', at: AT }).added[0];
  assert.equal(e.notes, 'General adult population; public copy addresses adults 19+; not a claim for everyone');
  // The band check never reads the notes.
  assert.deepEqual(differences('May support muscle mass and strength in older adults who also do resistance training.', { ...e, population: null }), differences('May support muscle mass and strength in older adults who also do resistance training.', { ...e, population: null, notes: null }));
  const old = xlsxFromRows([CLAIM_SHEET_HELP[0].slice(0, 6), CLAIM_SHEET_HELP[1].slice(0, 6), ['Supports intramuscular creatine stores with daily use.', CREATINE, 'Supports intramuscular creatine stores with daily use.', '', '', '']], 'Claim Sheet');
  assert.equal(importClaimSheet(root, 'Co', old, { who: 'Ana', at: AT }).added.length, 1);
});

test('a Claim Sheet imported as a new ledger version: all rows must pass, earlier entries kept as replaced', () => {
  const root = store();
  const q1 = 'Supports intramuscular creatine stores with daily use.', q2 = 'Taking with a meal may improve tolerability.';
  const sheet = (rows) => xlsxFromRows([CLAIM_SHEET_HELP[0], CLAIM_SHEET_HELP[1], ...rows], 'Claim Sheet');
  importClaimSheet(root, 'Co', sheet([[q1, CREATINE, q1, '', '', '', '']]), { who: 'Ana', at: AT });
  const v1 = listEntries(root, 'Co');
  // One bad row: nothing changes.
  assert.throws(() => importClaimSheet(root, 'Co', sheet([[q1, CREATINE, q1, '', '', '', ''], [q2, OMEGA, 'not in the brief at all here', '', '', '', '']]), { who: 'Ana', at: AT, replace: true }), /Nothing imported: 1 row\(s\) did not pass \(row 4/);
  assert.deepEqual(listEntries(root, 'Co'), v1);
  // All rows pass: the same claim is not a duplicate, the ledger goes up one version, the old entry is kept but not used.
  const r = importClaimSheet(root, 'Co', sheet([[q1, CREATINE, q1, '', '', '', 'updated note'], [q2, OMEGA, q2, '', '', '', '']]), { who: 'Ana', at: AT, replace: true });
  assert.deepEqual([r.replaced, r.added.map((e) => e.id), r.version], [['L001'], ['L002', 'L003'], v1.version + 1]);
  const all = listEntries(root, 'Co', { all: true }).entries;
  assert.deepEqual(all.map((e) => [e.id, e.status]), [['L001', 'replaced'], ['L002', 'active'], ['L003', 'active']]);
  assert.deepEqual(listEntries(root, 'Co').entries.map((e) => e.id), ['L002', 'L003']);
});

test('"Allowed | Not allowed" tables: only the Allowed column is drafted, in either order; the other column is never read', () => {
  const src = fake([
    ['Body paragraph 1', '5. Claim Wording'],
    ...table(1, [['Allowed', 'Not allowed'], ['Supports normal muscle function in adults', 'Cures muscle weakness in everyone'], ['Helps maintain normal energy levels daily', 'Boosts energy instantly'],
      ['Short', 'Prevents fatigue'], ['May support restful sleep (INTERNAL: check)', 'Treats insomnia fast'], ['', 'Reverses ageing completely today']]),
    ...table(2, [['Not permitted', 'Permitted wording'], ['Guaranteed results for every athlete', 'May help support training recovery']]),
    ...table(3, [['Allowed', 'Not allowed', 'Notes'], ['Supports normal bone health daily', 'Builds bones', 'x']]),
    ['Body paragraph 9', '6. Red-Light Claims (Avoid)'],
    ...table(4, [['Allowed', 'Not allowed'], ['Supports healthy joints every day', 'Heals joints']]),
  ]);
  const o = draftRows(src, check(src));
  assert.deepEqual(o.drafts.map((d) => d.claim), ['Supports normal muscle function in adults', 'Helps maintain normal energy levels daily', 'May help support training recovery', 'Supports healthy joints every day']);
  // Nothing from a "Not allowed" cell anywhere: not as a claim, not in Notes.
  const all = JSON.stringify(o.drafts);
  for (const bad of ['Cures', 'Boosts energy', 'Guaranteed', 'Builds bones', 'Heals', 'Reverses', 'Prevents', 'Treats']) assert.ok(!all.includes(bad), bad);
  // Existing guards unchanged: too short, INTERNAL row, empty cell; a third column means it is not this kind of table; a prohibited heading skips it.
  assert.ok(o.skipped.some((s) => /at least 2 are needed for a whole cell/.test(s.reason)));
  assert.ok(o.skipped.some((s) => /INTERNAL/.test(s.reason)));
  assert.ok(o.skipped.some((s) => /empty/.test(s.reason)));
  assert.match(o.tables.find((t) => t.table === 'Body table 3').reason, /not an "Allowed \| Not allowed" table/);
  // Under "Red-Light Claims (Avoid)" the table's own Allowed column is still read (owner, 2026-12-12); "Not allowed" never is.
  assert.equal(o.tables.find((t) => t.table === 'Body table 4').used, true);
});
