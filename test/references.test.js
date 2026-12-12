// Step 8 Part C: claims linked to the sources behind the brief's bracket labels (code only, no model).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT } from './helpers.js';
import { addSource, readSource } from '../src/sources/store.js';
import { addEntry, listEntries, recheckLedger } from '../src/sources/ledger.js';
import { referenceList, labelsIn, labelsAt, linkPassage, pointList, citationsIn } from '../src/sources/references.js';
import { differences, compareWithSources } from '../src/sources/bands.js';
import { passagesFor, loadSourceMaterial } from '../src/detect/source-check.js';
import { loadDoc } from '../src/detect/run.js';
import { intake, parseDocument } from '../src/index.js';

const AT = '2026-12-12T10:00:00Z';
const OMEGA = 'Executive_Research_Brief_Omega-3_V5.1_Writer-Facing.docx';
const CREATINE = 'Executive_Research_Brief_Creatine_V3_Writer-Facing.docx';
const bytes = (f) => fs.readFileSync(path.join(ROOT, 'tests/clean', f));
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'refs-'));
function store() {
  const root = tmp();
  addSource(root, 'Co', { name: OMEGA, bytes: bytes(`Copy of ${OMEGA}`), kind: 'research_brief', who: 'Ana', at: AT });
  addSource(root, 'Co', { name: CREATINE, bytes: bytes(CREATINE), kind: 'research_brief', who: 'Ana', at: AT });
  return root;
}

test('labels: "[P89: 3, 19]" is a point with references, "[2.1]" a point, "[3, 5–7]" references; other brackets are not labels', () => {
  assert.deepEqual(labelsIn('x [P89: 3, 19] y [2.1][2.2] z [3, 5–7] [Point ID: reference numbers] [P79a: 3, 9]').map((l) => [l.label, l.point, l.refs]), [
    ['[P89: 3, 19]', 'P89', [3, 19]], ['[2.1]', '2.1', []], ['[2.2]', '2.2', []], ['[3, 5–7]', null, [3, 5, 6, 7]], ['[P79a: 3, 9]', 'P79a', [3, 9]]]);
  assert.deepEqual(pointList('1.3 and 2.1–2.2, 5.5–5.8'), ['1.3', '2.1', '2.2', '5.5', '5.6', '5.7', '5.8']);
  // A table cell takes the labels of the other cells in its row.
  const paras = [{ location: 'Body table 2 row 5 cell 2', text: '“Taking with a meal may improve tolerability.”' }, { location: 'Body table 2 row 5 cell 5', text: '[P89: 3, 19]' }, { location: 'Body table 2 row 6 cell 5', text: '[P90: 4]' }];
  assert.deepEqual(labelsAt(paras, paras[0]).map((l) => l.label), ['[P89: 3, 19]']);
  assert.deepEqual(citationsIn('according to Candow et al. (2019) and (Kreider et al., 2017)').map((c) => `${c.author} ${c.year}`), ['Candow 2019', 'Kreider 2017']);
});

test('reference lists of both briefs: numbered "[19] Alijani…" and "2. Candow et al. (2019)… Supports points 2.1–2.2"', () => {
  const root = store();
  const omega = referenceList(readSource(root, 'Co', 'S001').paragraphs);
  assert.equal(omega.length, 32);
  assert.deepEqual(omega.filter((r) => [1, 19].includes(r.n)).map((r) => [r.n, r.first_author, r.year]), [[1, 'Calder', '2018'], [19, 'Alijani', '2025']]);
  const creatine = referenceList(readSource(root, 'Co', 'S002').paragraphs);
  assert.deepEqual(creatine.map((r) => `${r.n} ${r.first_author} ${r.year}`), ['1 Kreider 2017', '2 Candow 2019', '3 Candow 2022', '4 Forbes 2022', '5 Smith-Ryan 2021']);
  assert.deepEqual(creatine[1].points, ['1.3', '2.1', '2.2']);
  // Section headings such as "2. Key Mechanisms…" are not references.
  assert.ok(!creatine.some((r) => /Key Mechanisms/.test(r.text)));
});

test('a ledger entry stores its labels and the references behind them; unknown labels are listed, never guessed', () => {
  const root = store();
  const e = addEntry(root, 'Co', { claim_text: 'Taking with a meal may improve tolerability.', source_id: 'S001', source_quote: 'Taking with a meal may improve tolerability.' }, { who: 'Ana', at: AT });
  assert.deepEqual(e.links.labels.map((l) => l.label), ['[P89: 3, 19]']);
  assert.deepEqual(e.links.references.map((r) => `${r.n} ${r.first_author} ${r.year}`), ['3 National 2025', '19 Alijani 2025']);
  assert.deepEqual(e.links.unresolved, []);
  const c = addEntry(root, 'Co', { claim_text: 'x', source_id: 'S002', source_quote: 'May support muscle mass and strength in older adults who also do resistance training.' }, { who: 'Ana', at: AT });
  assert.deepEqual(c.links.labels.map((l) => l.label), ['[2.1]', '[2.2]']);
  assert.deepEqual(c.links.references.map((r) => `${r.first_author} ${r.year}`), ['Candow 2019', 'Candow 2022']);
  const src = readSource(root, 'Co', 'S002');
  const k = linkPassage(src, { location: 'Body paragraph 1', text: 'Some claim here [9.9] and [P99: 77].' });
  assert.deepEqual(k.unresolved, ['[9.9]', '[P99: 77]']);
  assert.deepEqual(k.references, []);
  // A new source version moves the entry and links it again from the new version.
  const txt = parseDocument(intake({ name: CREATINE, bytes: bytes(CREATINE) })).blocks.map((b) => b.text).filter((t) => t.trim()).join('\n\n');
  addSource(root, 'Co', { name: 'creatine.txt', bytes: Buffer.from(`${txt}\n`), kind: 'research_brief', who: 'Ana', at: AT });
  const t = addEntry(root, 'Co', { claim_text: 'x', source_id: 'S003', source_quote: 'May support muscle mass and strength in older adults who also do resistance training.' }, { who: 'Ana', at: AT });
  assert.equal(t.links.references.length, 0, 'in a plain-text copy the table row is split, so only labels in the same paragraph count');
  addSource(root, 'Co', { name: 'creatine.txt', bytes: Buffer.from(`New first paragraph.\n\n${txt.replace('May support muscle mass and strength in older adults who also do resistance training.', 'May support muscle mass and strength in older adults who also do resistance training. [2.1]')}\n`), kind: 'research_brief', who: 'Ana', at: AT });
  recheckLedger(root, 'Co', { at: AT });
  const moved = listEntries(root, 'Co').entries.find((x) => x.id === t.id);
  assert.equal(moved.source_version, 2);
  assert.deepEqual(moved.links.references.map((r) => `${r.first_author} ${r.year}`), ['Candow 2019', 'Candow 2022']);
});

test('a study named on the page finds the ledger entry its labels lead to: omega-06 gets the meal entry first', () => {
  const root = store();
  addEntry(root, 'Co', { claim_text: 'Taking with a meal may improve tolerability.', source_id: 'S001', source_quote: 'Taking with a meal may improve tolerability.' }, { who: 'Ana', at: AT });
  const doc = loadDoc('tests/fresh/fresh-omega-06.docx');
  const unit = doc.units.find((u) => u.text.includes('with breakfast'));
  const ps = passagesFor({ doc, unit, material: loadSourceMaterial(root, 'Co') });
  assert.match(ps[0].why, /ledger entry L001, linked to Alijani \(2025\) by your brief's labels/);
  assert.match(ps[0].text, /Taking with a meal may improve tolerability/);
});

test('the band check adds a reason when the page cites a study the brief does not link to the claim', () => {
  const entry = { claim_text: 'May support muscle mass and strength in older adults who also do resistance training.', source_quote: 'May support muscle mass and strength in older adults who also do resistance training.',
    source_paragraph: 'May support muscle mass and strength in older adults who also do resistance training.', source_strength: 'cited_study',
    links: { labels: [{ label: '[2.1]' }], references: [{ n: 2, first_author: 'Candow', year: '2019' }], unresolved: [] } };
  const page = 'May support muscle mass and strength in older adults who also do resistance training';
  const linkReason = (sentence, e = entry) => differences(sentence, e).filter((r) => /does not link/.test(r));
  assert.deepEqual(linkReason(`${page}, according to Candow et al. (2019).`), []);
  assert.match(linkReason(`${page}, according to Kreider et al. (2017).`).join(' '), /cites Kreider \(2017\), which your brief does not link to this claim \(it links \[2\] Candow \(2019\)\)/);
  // No links stored (older entries, other files): no such reason.
  assert.deepEqual(linkReason(`${page}, according to Kreider et al. (2017).`, { ...entry, links: undefined }), []);
});

test('the report shows the chain: ledger entry, brief labels and the references behind them', () => {
  const root = store();
  addEntry(root, 'Co', { claim_text: 'Taking with a meal may improve tolerability.', source_id: 'S001', source_quote: 'Taking with a meal may improve tolerability.' }, { who: 'Ana', at: AT });
  const doc = parseDocument(intake({ name: 'p.md', bytes: Buffer.from('Taking with a meal may improve tolerability.\n') }));
  const rows = compareWithSources({ doc, claims: [{ unit_id: doc.units[0].id, claim_type: 'structure_function' }], entries: listEntries(root, 'Co').entries });
  assert.deepEqual(rows[0].entry.labels, ['[P89: 3, 19]']);
  assert.match(rows[0].entry.references.map((r) => r.citation).join(' '), /^\[3\].*\[19\] Alijani/);
});
