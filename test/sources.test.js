// Step 8 parts 2-3 (code only, no model calls): source files stored per company with versions; the claim ledger
// and its source-quote check. Zero tolerance: one company never sees another company's sources.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT } from './helpers.js';
import { intake, parseDocument } from '../src/index.js';
import { addSource, listSources, readSource, sourcesSnapshot, companyDir, SourceError, ACCEPTED } from '../src/sources/store.js';
import { addEntry, listEntries, quoteCheck, recheckLedger, addSourceAndRecheck, claimSheetXlsx, importClaimSheet, checkClaimSheet, CLAIM_SHEET_HELP, normQuote } from '../src/sources/ledger.js';
import { xlsxFromRows, readTemplateRows } from '../src/facts/load.js';
import { readZip, text as zipText, writeZip } from '../src/zip.js';
import { sourcesRecord } from '../src/report/run.js';
import { loadRulebook, requiredStatements } from '../src/rulebook.js';
import { fixDocument } from '../src/fix/index.js';
import { buildReport } from '../src/report/build.js';
import { reportHtml } from '../src/report/html.js';

const AT = '2026-12-12T10:00:00Z';
const BRIEF = 'Executive_Research_Brief_Creatine_V3_Writer-Facing.docx';
const briefBytes = fs.readFileSync(path.join(ROOT, 'tests/clean', BRIEF));
const OLDER = 'In older adults who also do resistance training, creatine may support muscle mass and strength';
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'sources-'));
const add = (root, company, name, bytes, extra = {}) => addSource(root, company, { name, bytes, who: 'Ana', at: AT, kind: 'research_brief', ...extra });
/** The brief as a plain .txt file: its paragraphs separated by blank lines. */
const briefTxt = () => Buffer.from(parseDocument(intake({ name: BRIEF, bytes: briefBytes })).blocks.map((b) => b.text).filter((t) => t.trim()).join('\n\n') + '\n');

test('accepted formats: the research briefs in .docx and .txt work, and so do .md, .html and .xlsx; PDF and empty files are refused', () => {
  const root = tmp();
  assert.deepEqual(ACCEPTED, ['.docx', '.txt', '.md', '.html', '.htm', '.xlsx']);
  const d = add(root, 'PeakFuel', BRIEF, briefBytes, { product: 'creatine' });
  assert.equal(d.source.id, 'S001'); assert.equal(d.version, 1);
  const t = add(root, 'PeakFuel', 'creatine-brief.txt', briefTxt(), { product: 'creatine' });
  for (const id of [d.source.id, t.source.id]) assert.ok(quoteCheck(root, 'PeakFuel', { source_id: id, quote: OLDER }).ok, id);
  add(root, 'PeakFuel', 'notes.md', Buffer.from('# Notes\n\nIn trained adults, creatine increased lean mass (Kreider et al., 2017).\n'));
  add(root, 'PeakFuel', 'page.html', Buffer.from('<html><body><p>In trained adults, creatine increased lean mass.</p></body></html>'));
  add(root, 'PeakFuel', 'facts.xlsx', fs.readFileSync(path.join(ROOT, 'tests/products/omega3-facts-resaved-by-libreoffice.xlsx')), { kind: 'label' });
  assert.equal(listSources(root, 'PeakFuel').length, 5);
  assert.throws(() => add(root, 'PeakFuel', 'study.pdf', Buffer.from('%PDF-1.7')), /can't be stored as a source[\s\S]*PDF is not read yet/);
  assert.throws(() => add(root, 'PeakFuel', 'empty.txt', Buffer.from('   \n')), (e) => e instanceof SourceError);
  assert.throws(() => add(root, 'PeakFuel', 'x.txt', Buffer.from('Some text here.'), { kind: 'gossip' }), /kind must be one of/);
  assert.throws(() => addSource(root, 'PeakFuel', { name: 'x.txt', bytes: Buffer.from('Text.'), at: AT }), /who added the source/);
});

test('versions: the same file adds nothing; a changed file is a new read-only version, and the old version stays as it was', () => {
  const root = tmp();
  const v1 = Buffer.from('First paragraph about creatine and training in adults.\n\nSecond paragraph.\n');
  const v2 = Buffer.from('First paragraph about creatine and resistance training in adults.\n\nSecond paragraph.\n');
  add(root, 'PeakFuel', 'brief.txt', v1);
  assert.equal(add(root, 'PeakFuel', 'brief.txt', v1).added, false, 'same SHA-256: nothing stored');
  const r = add(root, 'PeakFuel', 'brief.txt', v2);
  assert.equal(r.version, 2); assert.equal(r.new_version, true);
  const [s] = listSources(root, 'PeakFuel');
  assert.deepEqual(s.versions.map((v) => v.version), [1, 2]);
  assert.match(readSource(root, 'PeakFuel', 'S001', 1).paragraphs[0].text, /creatine and training/);
  assert.match(readSource(root, 'PeakFuel', 'S001').paragraphs[0].text, /resistance training/, 'latest by default');
  for (const f of ['original.txt', 'text.json', 'meta.json']) {
    const file = path.join(companyDir(root, 'PeakFuel'), 'S001', 'v1', f);
    assert.equal(fs.statSync(file).mode & 0o222, 0, `${f} is read-only`);
  }
  // A version file changed on disk is caught by its SHA-256 and never used.
  const orig = path.join(companyDir(root, 'PeakFuel'), 'S001', 'v1', 'original.txt');
  fs.chmodSync(orig, 0o644); fs.writeFileSync(orig, 'Tampered.');
  assert.throws(() => readSource(root, 'PeakFuel', 'S001', 1), /has changed on disk/);
  assert.equal(quoteCheck(root, 'PeakFuel', { source_id: 'S001', version: 1, quote: 'First paragraph about creatine' }).ok, false);
  // The snapshot a report records names each source and the version used.
  const snap = sourcesSnapshot(root, 'PeakFuel');
  assert.deepEqual(snap.sources.map((x) => [x.id, x.version]), [['S001', 2]]);
});

test('quote check: word for word in one paragraph, at least 4 words; only spacing and typographic quotes are normalised', () => {
  const root = tmp();
  add(root, 'PeakFuel', BRIEF, briefBytes);
  const q = (quote) => quoteCheck(root, 'PeakFuel', { source_id: 'S001', quote });
  const ok = q(OLDER);
  assert.equal(ok.ok, true); assert.equal(ok.location, 'Body paragraph 11');
  assert.equal(q(OLDER.replace(/ /g, '  \n ')).ok, true, 'spacing');
  assert.equal(normQuote('“may support” ‘lean’'), '"may support" \'lean\'');
  assert.equal(q(OLDER.replace('may support', 'supports')).ok, false, 'a changed word');
  assert.equal(q(OLDER.toUpperCase()).ok, false, 'letter case is not normalised');
  assert.match(q('creatine may support').said, /3 word\(s\); at least 4/);
  // Two sentences of one paragraph are fine; a quote that runs across two paragraphs is not.
  assert.equal(q('muscle mass and strength [2.1][2.2]. In vegetarians, who have').ok, true, 'one paragraph, two sentences');
  add(root, 'PeakFuel', 'two.txt', Buffer.from('Creatine is one scoop a day.\n\nMix it into water or juice.\n'));
  assert.match(quoteCheck(root, 'PeakFuel', { source_id: 'S002', quote: 'one scoop a day. Mix it into water' }).said, /runs across two paragraphs of two\.txt \(version 1\)/);
  assert.match(q('creatine builds muscle in everyone').said, /not in .* word for word/);
});

test('ledger: no quote, no entry; entries are versioned and re-checked when their source changes', () => {
  const root = tmp();
  add(root, 'PeakFuel', 'brief.txt', Buffer.from('In trained adults, creatine with resistance training increased lean mass (Kreider et al., 2017).\n\nTake 3 to 5 g a day with water.\n'));
  assert.throws(() => addEntry(root, 'PeakFuel', { claim_text: 'Builds muscle.', source_id: 'S001', source_quote: 'creatine builds muscle fast' }, { who: 'Ana', at: AT }), /No quote, no entry/);
  assert.equal(listEntries(root, 'PeakFuel').entries.length, 0);
  const e = addEntry(root, 'PeakFuel', { claim_text: 'Creatine may help trained adults build lean mass.', source_id: 'S001', source_quote: 'creatine with resistance training increased lean mass' }, { who: 'Ana', at: AT });
  assert.deepEqual([e.id, e.source_version, e.source_strength, e.hedge_words], ['L001', 1, 'cited_study', ['may', 'help']]);
  const e2 = addEntry(root, 'PeakFuel', { claim_text: 'Take 3 to 5 g a day.', source_id: 'S001', source_quote: 'Take 3 to 5 g a day' }, { who: 'Ana', at: AT });
  assert.equal(e2.source_strength, 'marketing_copy_only');
  assert.equal(listEntries(root, 'PeakFuel').version, 2);
  // New version: the first quote is still there (moves to v2); the second is gone (stops, kept with the reason).
  const r = addSourceAndRecheck(root, 'PeakFuel', { name: 'brief.txt', bytes: Buffer.from('In trained adults, creatine with resistance training increased lean mass (Kreider et al., 2017).\n\nTake 5 g a day with water.\n') }, { who: 'Ana', at: AT, kind: 'research_brief' });
  assert.deepEqual(r.recheck.changes.map((c) => [c.id, c.result]), [['L001', 'moved'], ['L002', 'stopped']]);
  const { version, entries } = listEntries(root, 'PeakFuel');
  assert.equal(version, 3);
  assert.deepEqual(entries.map((x) => [x.id, x.source_version]), [['L001', 2]], 'only entries with a quote are used');
  const stopped = listEntries(root, 'PeakFuel', { all: true }).entries.find((x) => x.id === 'L002');
  assert.equal(stopped.status, 'quote_not_found');
  assert.match(stopped.history.at(-1).event, /No quote, no entry/);
  assert.deepEqual(recheckLedger(root, 'PeakFuel', { at: AT }).changes, [], 'nothing changes on a second check');
});

test('zero tolerance: one company never sees, reads or quotes another company\'s sources', () => {
  const root = tmp();
  add(root, 'PeakFuel', BRIEF, briefBytes, { product: 'creatine' });
  addEntry(root, 'PeakFuel', { claim_text: 'Creatine may support strength in older adults who train.', source_id: 'S001', source_quote: OLDER }, { who: 'Ana', at: AT });
  // Another company: nothing listed, nothing readable, no quote check, no entry, no ledger, nothing on its report.
  assert.deepEqual(listSources(root, 'Rival Labs'), []);
  assert.throws(() => readSource(root, 'Rival Labs', 'S001'), /not found for this company/);
  assert.match(quoteCheck(root, 'Rival Labs', { source_id: 'S001', quote: OLDER }).said, /not found for this company/);
  assert.throws(() => addEntry(root, 'Rival Labs', { claim_text: 'x', source_id: 'S001', source_quote: OLDER }, { who: 'Bo', at: AT }), /not found for this company/);
  assert.equal(listEntries(root, 'Rival Labs').entries.length, 0);
  const rec = sourcesRecord(root, 'Rival Labs');
  assert.deepEqual([rec.sources.length, rec.ledger_entries], [0, 0]);
  // Crafted ids and names never reach another folder.
  for (const id of ['../S001', 'S001/../../x', `${path.basename(companyDir(root, 'PeakFuel'))}/S001`, 'S1']) assert.throws(() => readSource(root, 'Rival Labs', id), /is not a source id/, id);
  for (const name of ['../PeakFuel', 'peakfuel/..', '.']) assert.notEqual(companyDir(root, name), companyDir(root, 'PeakFuel'), name);
  assert.equal(companyDir(root, '  PEAKFUEL '), companyDir(root, 'PeakFuel'), 'the same company, written differently');
  // The same file stored by the other company is its own copy; the first company's store is unchanged.
  const before = JSON.stringify(listSources(root, 'PeakFuel'));
  add(root, 'Rival Labs', BRIEF, briefBytes);
  assert.equal(listSources(root, 'Rival Labs').length, 1);
  assert.equal(JSON.stringify(listSources(root, 'PeakFuel')), before);
  assert.notEqual(companyDir(root, 'Rival Labs'), companyDir(root, 'PeakFuel'));
  // A company folder copied under another company's name is refused, not read.
  fs.cpSync(companyDir(root, 'PeakFuel'), companyDir(root, 'Copycat'), { recursive: true });
  assert.throws(() => listSources(root, 'Copycat'), /belongs to another company/);
  // The other company's report names none of the first company's files.
  const rb = loadRulebook();
  const doc = parseDocument(intake({ name: 'p.md', bytes: Buffer.from('# A\n\nCreatine for training.\n') }));
  const detection = { findings: [], claims: [] };
  const fix = fixDocument(doc, detection, { rb });
  const html = reportHtml(buildReport({ doc, detection, fix, rb, channel: 'landing_page', documentName: 'p.md', requiredTexts: requiredStatements(rb).map((r) => r.text), at: AT, sources: sourcesRecord(root, 'Fresh Co') }));
  assert.ok(!html.includes(BRIEF));
  assert.match(html, /Your sources on file: none/);
});

test('the report records each source file with the version used and the ledger version', () => {
  const root = tmp();
  add(root, 'PeakFuel', BRIEF, briefBytes);
  addEntry(root, 'PeakFuel', { claim_text: 'Creatine may support strength in older adults who train.', source_id: 'S001', source_quote: OLDER }, { who: 'Ana', at: AT });
  const rb = loadRulebook();
  const doc = parseDocument(intake({ name: 'p.md', bytes: Buffer.from('# A\n\nCreatine for training.\n') }));
  const detection = { findings: [], claims: [] };
  const rep = buildReport({ doc, detection, fix: fixDocument(doc, detection, { rb }), rb, channel: 'landing_page', documentName: 'p.md', requiredTexts: [], at: AT, sources: sourcesRecord(root, 'PeakFuel') });
  assert.deepEqual(rep.meta.sources.files.map((f) => [f.id, f.name, f.version]), [['S001', BRIEF, 1]]);
  assert.equal(rep.meta.sources.ledger_version, 1);
  assert.match(reportHtml(rep), /Executive_Research_Brief_Creatine_V3_Writer-Facing\.docx \(version 1, SHA-256 [0-9a-f]{12}…\)\. Claim ledger version 1 \(1 entry\)\. Claims were compared with the ledger by wording only\./);
  assert.match(rep.meta.mode, /by wording only\. A match does not say your source is enough evidence/, 'part 4: claims compared by wording');
});

test('Claim Sheet: the optional spreadsheet; each row passes the quote check or is not added', () => {
  const root = tmp();
  add(root, 'PeakFuel', BRIEF, briefBytes);
  add(root, 'Rival Labs', 'rival.txt', Buffer.from('Rival creatine helps every athlete win more often.\n'));
  assert.deepEqual(readTemplateRows(claimSheetXlsx())[0], CLAIM_SHEET_HELP[0]);
  const sheet = xlsxFromRows([CLAIM_SHEET_HELP[0], CLAIM_SHEET_HELP[1],
    ['Creatine may support strength in older adults who train.', BRIEF, OLDER, 'older adults who train', '', 'population'],
    ['Creatine builds muscle in everyone.', BRIEF, 'creatine builds muscle in everyone', '', '', ''],
    ['Helps every athlete win.', 'rival.txt', 'Rival creatine helps every athlete win', '', '', '']], 'Claim Sheet');
  const r = importClaimSheet(root, 'PeakFuel', sheet, { who: 'Ana', at: AT });
  assert.deepEqual(r.added.map((e) => e.claim_type), ['population']);
  assert.deepEqual(r.rejected.map((x) => x.row), [4, 5]);
  assert.match(r.rejected[0].reason, /No quote, no entry/);
  assert.match(r.rejected[1].reason, /no stored source named "rival\.txt" for this company/, 'another company\'s file is never found');
});

test('Claim Sheet check: every row accepted or rejected with the reason, and nothing is added', () => {
  const root = tmp();
  add(root, 'PeakFuel', BRIEF, briefBytes);
  add(root, 'Rival Labs', 'rival.txt', Buffer.from('Rival creatine helps every athlete win more often.\n'));
  // The template lists this company's stored file names, and only those.
  const help = readTemplateRows(claimSheetXlsx({ files: listSources(root, 'PeakFuel').map((x) => x.name) }))[1];
  assert.match(help[1], new RegExp(`Stored: ${BRIEF.replace(/[.]/g, '\\.')}`));
  assert.doesNotMatch(help.join(' '), /rival/);
  const sheet = xlsxFromRows([CLAIM_SHEET_HELP[0], CLAIM_SHEET_HELP[1],
    ['Creatine may support strength in older adults who train.', BRIEF, OLDER, '', '', ''],
    ['Creatine builds muscle in everyone.', BRIEF, 'creatine builds muscle in everyone', '', '', ''],
    ['Creatine may support strength.', 'rival.txt', 'Rival creatine helps every athlete win', '', '', ''],
    ['Creatine may support strength.', BRIEF, 'creatine may support', '', '', ''],
    ['Creatine may support strength in older adults who train.', BRIEF, OLDER, '', '', ''],
    ['Creatine may support strength.', BRIEF, OLDER, '', '', 'miracle'],
    ['Creatine may support strength.', BRIEF, '', '', '', ''],
    ['', BRIEF, OLDER, '', '', '']], 'Claim Sheet');
  const { rows } = checkClaimSheet(root, 'PeakFuel', sheet);
  assert.deepEqual(rows.map((r) => [r.row, r.accepted]), [[3, true], [4, false], [5, false], [6, false], [7, false], [8, false], [9, false], [10, false]]);
  const why = rows.map((r) => r.reason);
  assert.match(why[0], /found word for word in .* version 1, Body paragraph/);
  assert.match(why[1], /No quote, no entry: the quote is not in/);
  assert.match(why[2], /no stored source named "rival\.txt"/);
  assert.doesNotMatch(why[2], /Rival Labs|helps every athlete/, 'another company\'s files are never named');
  assert.match(why[3], /at least 4 are needed/);
  assert.match(why[4], /same claim and quote as row 3/);
  assert.match(why[5], /claim type must be one of/);
  assert.match(why[6], /quote cell is empty/);
  assert.match(why[7], /claim cell is empty/);
  assert.equal(listEntries(root, 'PeakFuel').entries.length, 0, 'the check adds nothing');
  // The import adds exactly the accepted rows; checking again then says the row is already in the ledger.
  const imp = importClaimSheet(root, 'PeakFuel', sheet, { who: 'Ana', at: AT });
  assert.deepEqual([imp.added.length, imp.rejected.length], [1, 7]);
  assert.match(checkClaimSheet(root, 'PeakFuel', sheet).rows[0].reason, /already in the ledger as L001/);
});

test('a spreadsheet whose tags carry a namespace prefix (<x:row>, as some .NET tools save them) is read in full', () => {
  const plain = xlsxFromRows([CLAIM_SHEET_HELP[0], CLAIM_SHEET_HELP[1], ['Creatine may support strength in older adults who train.', BRIEF, OLDER, '', '', '']], 'Claim Sheet');
  const z = readZip(plain);
  const prefix = (xml) => xml.replace(/<(\/?)(?!\?)([A-Za-z])/g, '<$1x:$2').replace(/xmlns=/, 'xmlns:x=');
  const prefixed = writeZip(z, Object.fromEntries(['xl/workbook.xml', 'xl/worksheets/sheet1.xml', 'xl/sharedStrings.xml'].filter((n) => zipText(z, n)).map((n) => [n, prefix(zipText(z, n))])));
  assert.match(zipText(readZip(prefixed), 'xl/worksheets/sheet1.xml'), /<x:row/);
  assert.deepEqual(readTemplateRows(prefixed), readTemplateRows(plain));
  // The document reader too: the same cells, not an empty file.
  const a = parseDocument(intake({ name: 'p.xlsx', bytes: plain })), b = parseDocument(intake({ name: 'p.xlsx', bytes: prefixed }));
  assert.ok(a.blocks.length > 0);
  assert.deepEqual(b.blocks.map((x) => x.text), a.blocks.map((x) => x.text));
});
