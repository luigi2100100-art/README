// Sections Part B never sends, and where its calls start (owner, 2026-12-12). Invented text only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sectionsOf, chunksOf, mainHeadings } from '../src/sources/brief-draft.js';

const brief = (lines) => ({ source_id: 'S001', name: 'iron.txt', version: 1,
  paragraphs: lines.map((l, i) => (Array.isArray(l) ? { location: l[0], text: l[1], idx: i } : { location: `Body paragraph ${i + 1}`, text: l, idx: i })) });
const IRON = brief([
  'Iron Brief',
  '1. Summary',
  'Iron contributes to the normal formation of red blood cells in adults, as several trials report.',
  'Who Should Use Caution',
  'High intake may upset the stomach in some adults.',
  'Upper limit: 45 mg per day for adults without supervision',
  '1. Do not take with tea or coffee',
  'Side Effects of High Intake',
  'Constipation has been reported at high intake in adults.',
  '2. Overview',
  'Iron supports normal energy-yielding metabolism in adults, per the panel review.',
  'Allowed Claims',
  'Supports normal red blood cell formation',
  'Contributes to normal cognitive function',
  'Claims to Avoid',
  'Cures tiredness overnight for everyone',
  'Use Instead',
  'Supports normal oxygen transport in the body',
  '3. References',
  '1. Smith J - Iron and blood, Journal of Iron',
  '2. Iron Overview Panel',
  '3. Clinical Notes on Iron Use',
  '4. Jones K - Iron and fatigue in adults',
  '4. Storage Tips',
  'Keep the bottle closed in a cool dry place, away from children.',
]);
const sent = (src) => chunksOf(src).chunks.flatMap((c) => c.paragraphs.map((p) => p.text));

test('unnumbered avoid, caution and prohibited headings are never sent, to the next main section or claims heading', () => {
  const s = sent(IRON);
  for (const t of ['High intake may upset', 'Upper limit: 45 mg', 'Do not take with tea', 'Constipation has been reported', 'Cures tiredness overnight']) assert.ok(!s.some((x) => x.includes(t)), t);
  for (const t of ['Iron contributes to the normal formation', 'Iron supports normal energy-yielding', 'Supports normal red blood cell formation', 'Supports normal oxygen transport', 'Keep the bottle closed']) assert.ok(s.some((x) => x.includes(t)), t);
  const skipped = chunksOf(IRON).skipped.map((x) => x.heading);
  assert.deepEqual(skipped, ['Who Should Use Caution', 'Claims to Avoid', '3. References']);
  // A heading in a table cell is not a heading; "use instead" headings are claims headings, not prohibited ones.
  assert.ok(sectionsOf(IRON.paragraphs).find((x) => x.heading === 'Use Instead').claims);
});

test('every line of a reference list stays in it, numbered or not, until the next main section', () => {
  const s = sent(IRON);
  for (const t of ['Smith J', 'Iron Overview Panel', 'Clinical Notes on Iron Use', 'Jones K']) assert.ok(!s.some((x) => x.includes(t)), t);
  assert.deepEqual([...mainHeadings(IRON.paragraphs)].map((p) => p.text), ['1. Summary', '2. Overview', '3. References', '4. Storage Tips']);
});

test('a new call starts at each main section and each Allowed or claims heading', () => {
  const firsts = chunksOf(IRON).chunks.map((c) => c.paragraphs[0].text);
  assert.deepEqual(firsts, ['Iron Brief', '2. Overview', 'Allowed Claims', 'Use Instead', '4. Storage Tips']);
});

test('styled headings: a table of contents is not a main section; a styled caution heading is skipped; a numbered sub-list does not end it', () => {
  const src = brief([
    'Contents', '1. Summary', '2. Safety', '3. Claims',
    ['Body heading, paragraph 5', '1. Summary'],
    'Zinc contributes to normal immune function in adults, per the trials reviewed.',
    ['Body heading, paragraph 7', 'Contraindications'],
    'Not for use with certain antibiotics in adults.',
    ['Body heading, paragraph 9', '1. Antibiotics'],
    'Take two hours apart from antibiotics.',
    ['Body heading, paragraph 11', '2. Safety'],
    'Zinc is well tolerated at the studied intake in adults.',
    ['Body heading, paragraph 13', '3. Claims'],
    ['Body heading, paragraph 14', 'Permitted Claims'],
    'Supports normal immune function',
  ]);
  assert.deepEqual([...mainHeadings(src.paragraphs)].map((p) => p.location), ['Body heading, paragraph 5', 'Body heading, paragraph 11', 'Body heading, paragraph 13']);
  const s = sent(src);
  for (const t of ['Not for use with certain antibiotics', 'Take two hours apart']) assert.ok(!s.some((x) => x.includes(t)), t);
  for (const t of ['Zinc contributes', 'Zinc is well tolerated', 'Supports normal immune function']) assert.ok(s.some((x) => x.includes(t)), t);
});
