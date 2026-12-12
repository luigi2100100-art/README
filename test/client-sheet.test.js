// The client sheet keeps the full research tab out by default; "internal" headings are skipped (owner, 2026-12-12).
// Invented text only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { addSource, readSource } from '../src/sources/store.js';
import { checkClaimSheet, importClaimSheet, listEntries, DECISION_HEADER, CLAIMS_TAB, RESEARCH_TAB, NEAR_TAB, REVIEW_TAB, RESEARCH_LABEL, KIND_HEADER } from '../src/sources/ledger.js';
import { draftSheetXlsx, reviewSheetXlsx, draftRows } from '../src/sources/table-import.js';
import { chunksOf, sectionsOf } from '../src/sources/brief-draft.js';
import { quoteCheck } from '../src/sources/ledger.js';
import { readSheets, xlsxFromSheets } from '../src/facts/load.js';

const AT = '2026-12-12T10:00:00Z';
const NAME = 'iron.txt';
const LINES = ['Iron Brief', '1. Summary', 'Iron contributes to normal oxygen transport in adults, as the trials report.', 'Iron supports normal cognitive development in children, per one review.',
  'Iron helps the normal formation of red blood cells in adults.', '2. Allowed Claims', 'Supports normal oxygen transport in the body'];
function setup() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'client-'));
  addSource(root, 'Co', { name: NAME, bytes: Buffer.from(LINES.join('\n\n') + '\n'), kind: 'research_brief', who: 'Ana', at: AT });
  const src = readSource(root, 'Co', 'S001');
  const at = (t) => src.paragraphs.find((p) => p.text.includes(t)).location;
  const d = (quote, tier, hint = '') => ({ claim: quote, source: NAME, quote, population: '', dose: '', claim_type: 'structure_function', notes: '', location: at(quote), hint, tier });
  const drafts = [d('Supports normal oxygen transport in the body', 'claims_table'),
    d('Iron contributes to normal oxygen transport in adults', 'research', 'close to licensed wording: "Supports normal oxygen transport in the body" (claims-table draft)'),
    d('Iron supports normal cognitive development in children', 'research'), d('Iron helps the normal formation of red blood cells in adults', 'research')];
  return { root, drafts };
}
const decide = (bytes, tabName, rowText, decision) => {
  const tabs = readSheets(bytes);
  const t = tabs.find((x) => x.name === tabName);
  const D = t.rows[0].indexOf(DECISION_HEADER);
  t.rows.find((r) => r[0] === rowText)[D] = decision;
  return xlsxFromSheets(tabs.map((x) => ({ name: x.name, rows: x.rows })));
};

test('client sheet: the claims tab and only the research statements close to licensed wording; the rest in a review file', () => {
  const { drafts } = setup();
  const tabs = readSheets(draftSheetXlsx(drafts));
  assert.deepEqual(tabs.map((t) => t.name), [CLAIMS_TAB, NEAR_TAB]);
  assert.deepEqual(tabs[1].rows.slice(2).map((r) => r[0]), ['Iron contributes to normal oxygen transport in adults']);
  const K = tabs[1].rows[0].indexOf(KIND_HEADER), D = tabs[1].rows[0].indexOf(DECISION_HEADER);
  assert.ok(tabs[1].rows.slice(2).every((r) => r[K] === RESEARCH_LABEL && !r[D]), 'labelled, never preselected');
  const review = readSheets(reviewSheetXlsx(drafts));
  assert.deepEqual(review.map((t) => t.name), [REVIEW_TAB]);
  assert.equal(review[0].rows.length - 2, 3, 'every research statement is in the review file');
  // --include-research is the only way to put the full research tab in the client sheet.
  const full = readSheets(draftSheetXlsx(drafts, { includeResearch: true }));
  assert.deepEqual(full.map((t) => t.name), [CLAIMS_TAB, RESEARCH_TAB]);
  assert.equal(full[1].rows.length - 2, 3);
});

test('import: research statements only from the two research tabs; the review file is never imported', () => {
  const { root, drafts } = setup();
  // Accept on the review file: nothing added.
  const rev = decide(reviewSheetXlsx(drafts), REVIEW_TAB, 'Iron supports normal cognitive development in children', 'Accept');
  const chk = checkClaimSheet(root, 'Co', rev).rows;
  assert.ok(chk.every((r) => !r.accepted && /review only: never imported/.test(r.reason)));
  assert.equal(importClaimSheet(root, 'Co', rev, { who: 'Ana', at: AT }).added.length, 0);
  // A research statement copied onto the claims tab and marked Accept: refused.
  const tabs = readSheets(draftSheetXlsx(drafts));
  const moved = drafts[2];
  tabs[0].rows.push([moved.claim, moved.source, moved.quote, '', '', 'structure_function', '', moved.location, '', RESEARCH_LABEL, 'Accept']);
  const pasted = xlsxFromSheets(tabs.map((x) => ({ name: x.name, rows: x.rows })));
  const bad = checkClaimSheet(root, 'Co', pasted).rows.find((r) => r.claim === moved.claim);
  assert.equal(bad.accepted, false);
  assert.match(bad.reason, /research statement on the "From a claims table" tab/);
  // Accept on the "Close to licensed wording" tab: imported. An empty decision there counts as Reject.
  const ok = decide(draftSheetXlsx(drafts), NEAR_TAB, 'Iron contributes to normal oxygen transport in adults', 'Accept');
  assert.deepEqual(importClaimSheet(root, 'Co', ok, { who: 'Ana', at: AT }).added.map((e) => e.claim_text), ['Iron contributes to normal oxygen transport in adults']);
  assert.equal(listEntries(root, 'Co').entries.length, 1);
  const empty = checkClaimSheet(root, 'Co', draftSheetXlsx(drafts)).rows.filter((r) => r.tab === NEAR_TAB);
  assert.ok(empty.every((r) => !r.accepted && /counts as Reject/.test(r.reason)));
});

test('a heading that says "internal" in any phrasing: Part B never sends what is under it; Part A never reads a table under it', () => {
  const brief = (lines) => ({ source_id: 'S001', name: 'z.txt', version: 1, paragraphs: lines.map((l, i) => (Array.isArray(l) ? { location: l[0], text: l[1], idx: i } : { location: `Body paragraph ${i + 1}`, text: l, idx: i })) });
  const src = brief(['Zinc Brief', '1. Summary', 'Zinc contributes to normal immune function in adults, per the trials reviewed.',
    'For internal use only', 'Zinc doubles energy in a week, our team thinks.',
    '2. Notes', 'Zinc contributes to normal skin in adults, per one review.',
    'Appendix: Internally Circulated Figures', 'Zinc trial figures were rounded for the team.',
    ['Body table 1 row 1 cell 1', 'Licensed wording'], ['Body table 1 row 2 cell 1', 'Supports normal hair and nails in adults'],
    '3. Claims', ['Body table 2 row 1 cell 1', 'Licensed wording'], ['Body table 2 row 2 cell 1', 'Supports normal immune function in adults']]);
  const sent = chunksOf(src).chunks.flatMap((c) => c.paragraphs.map((p) => p.text));
  for (const t of ['doubles energy', 'rounded for the team', 'hair and nails']) assert.ok(!sent.some((x) => x.includes(t)), t);
  for (const t of ['normal immune function in adults, per', 'normal skin in adults']) assert.ok(sent.some((x) => x.includes(t)), t);
  assert.deepEqual(sectionsOf(src.paragraphs).filter((s) => s.skip).map((s) => s.heading), ['For internal use only', 'Appendix: Internally Circulated Figures']);
  const r = draftRows(src, () => ({ ok: true, location: 'x' }));
  assert.match(r.tables.find((t) => t.table === 'Body table 1').reason, /under a heading marked internal: "Appendix: Internally Circulated Figures"/);
  assert.deepEqual(r.drafts.map((d) => d.claim), ['Supports normal immune function in adults']);
});
