// Step 8 part 1 (code only, no model calls): ingredient list, allergens and warnings vs the page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { ROOT } from './helpers.js';
import { intake, parseDocument } from '../src/index.js';
import { loadProductFacts, checkProductFacts, templateXlsx, readTemplateRows, factsFromRows } from '../src/facts/load.js';
import { labelPass } from '../src/facts/label.js';
import { consistencyPass } from '../src/facts/consistency.js';
import { loadRulebook, requiredStatements } from '../src/rulebook.js';
import { fixDocument } from '../src/fix/index.js';
import { buildReport } from '../src/report/build.js';
import { reportHtml } from '../src/report/html.js';

const omega = loadProductFacts(path.join(ROOT, 'tests/products/omega3.json'));
const creatine = loadProductFacts(path.join(ROOT, 'tests/products/creatine.json'));
const md = (text) => parseDocument(intake({ name: 'l.md', bytes: Buffer.from(text) }));
const found = (text, facts) => labelPass(md(text), facts).map((m) => `${m.kind}: ${m.quote}`);

test('product facts: allergens and warnings are optional fields, in the JSON and in the spreadsheet template', () => {
  const { allergens, warnings, ...without } = omega;
  assert.ok(checkProductFacts(without), 'both fields are optional');
  assert.deepEqual(omega.allergens, ['fish (anchovy, sardine)']);
  assert.equal(omega.warnings.length, 3);
  assert.throws(() => checkProductFacts({ ...omega, warnings: 'one string' }), /must be array/);
  const back = factsFromRows(readTemplateRows(templateXlsx(omega)));
  assert.deepEqual(back.allergens, omega.allergens);
  assert.deepEqual(back.warnings, omega.warnings);
  const rows = factsFromRows([['Warning', 'Keep out of reach of children.', ''], ['Allergen', 'milk', '']]);
  assert.deepEqual([rows.warnings, rows.allergens], [['Keep out of reach of children.'], ['milk']]);
});

test('ingredient not on the label: flagged only when the page says the product contains it', () => {
  assert.deepEqual(found('# A\n\nEach serving contains 480 mg EPA, 320 mg DHA and added vitamin D3.\n', omega), ['ingredient: added vitamin D3']);
  assert.deepEqual(found('# A\n\nOur formula is made with caffeine and green tea extract.\n', creatine), ['ingredient: made with caffeine']);
  const [m] = labelPass(md('# A\n\nNow with 200 mg of caffeine. Formulated with 200 mg of caffeine for focus.\n'), creatine);
  assert.equal(m.page_value, 'caffeine');
  assert.equal(m.category, 'context_mismatch_ingredient');
  assert.match(m.note, /contains caffeine; caffeine is not on your label/);
  // Not flagged: on the label (by name, alias or the same thing), negated, about studies, a question, quoted, or not said to be in it.
  for (const line of [
    'Each softgel contains fish oil, EPA and DHA.', 'It contains mixed tocopherols, a form of vitamin E.', 'It contains vitamin E as mixed tocopherols.',
    'It contains no caffeine.', 'Free from caffeine.', 'Studies that included caffeine found mixed results.', 'Does it contain caffeine?',
    'One review said “it contains caffeine”, which is wrong.', 'Take it with your morning coffee and magnesium if you use it.', 'Pair it with vitamin D from food.',
  ]) assert.deepEqual(found(`# A\n\n${line}\n`, omega), [], line);
});

test('"free from", "no X" and vegan lines that the label contradicts', () => {
  assert.deepEqual(found('# A\n\nOur softgels are gelatin-free.\n', omega), ['free_from: gelatin-free']);
  assert.deepEqual(found('# A\n\nA fish-free omega-3.\n', omega), ['free_from: fish-free'], 'fish oil concentrate (anchovy, sardine) and the allergen fish');
  assert.deepEqual(found('# A\n\nFree from anchovy and soy.\n', omega), ['free_from: Free from anchovy and soy']);
  assert.deepEqual(found('# A\n\nAllergen-free and easy to swallow.\n', omega), ['free_from: Allergen-free']);
  assert.deepEqual(found('# A\n\nIt contains no sardine.\n', omega), ['free_from: contains no sardine']);
  assert.deepEqual(found('# A\n\nThese softgels are vegan.\n', omega), ['free_from: are vegan']);
  assert.deepEqual(found('# A\n\nSuitable for vegetarians.\n', omega), ['free_from: Suitable for vegetarians']);
  const [m] = labelPass(md('# A\n\nOur softgels are gelatin-free.\n'), omega);
  assert.equal(m.fact_value, 'gelatin (bovine)');
  assert.equal(m.fact, 'other ingredients');
  assert.match(m.note, /The page says "gelatin-free"; your label lists gelatin \(bovine\)/);
  // Not flagged: what the label does not contradict, a negated line, a phrase that only starts with the word.
  for (const line of [
    'Gluten-free and dairy-free.', 'This product is not suitable for vegans or vegetarians.', 'Because it contains bovine gelatin, it isn’t suitable for vegans.',
    'No fishy aftertaste.', 'No fish burps after a meal.', 'Creatine may support strength in vegetarians.', 'Vegetarians are a studied group.',
    '“Fish oil is pure or mercury-free” is a claim we do not make.',
  ]) assert.deepEqual(found(`# A\n\n${line}\n`, omega), [], line);
  // A vegan line is fine when nothing on the label is animal-derived.
  assert.deepEqual(found('# A\n\nIt is vegan.\n', creatine), []);
});

test('lines that contradict a label warning', () => {
  assert.deepEqual(found('# A\n\nIt is completely safe for everyone, with no side effects.\n', omega), ['warning: completely safe', 'warning: no side effects']);
  assert.deepEqual(found('# A\n\nCreatine is safe during pregnancy.\n', creatine), ['warning: safe during pregnancy']);
  assert.deepEqual(found('# A\n\nSafe to take with any medication.\n', omega), ['warning: Safe to take with any medication']);
  assert.deepEqual(found('# A\n\nKids of all ages love it.\n', omega), ['warning: Kids of all ages']);
  assert.deepEqual(found('# A\n\nHypoallergenic softgels.\n', omega), ['warning: Hypoallergenic']);
  const [m] = labelPass(md('# A\n\nCreatine is safe during pregnancy.\n'), creatine);
  assert.equal(m.category, 'context_mismatch_warning');
  assert.match(m.note, /your label warns: "Consult a healthcare professional before use if you are pregnant or nursing/);
  // Not flagged: the warning itself, a question, a negated or quoted line, and no warning on the label at all.
  for (const line of [
    'Consult a healthcare professional before use if you are pregnant or nursing, take medication, or have a medical condition.',
    'Is it safe during pregnancy?', 'We cannot say it is safe for everyone.', 'Nobody should tell you it is “completely safe”.',
    'We have no information that supports use during pregnancy.',
  ]) assert.deepEqual(found(`# A\n\n${line}\n`, creatine), [], line);
  const { warnings, ...noWarnings } = creatine;
  assert.deepEqual(found('# A\n\nCreatine is safe during pregnancy.\n', noWarnings), [], 'no label warning: nothing to contradict');
});

test('label mismatches go to the Context mismatch list with their own options, never auto-fixed; the report lists what was compared', () => {
  const rb = loadRulebook();
  const requiredTexts = requiredStatements(rb).map((r) => r.text);
  const doc = md('# PeakFuel Omega-3\n\nOur softgels are gelatin-free.\n\nEach serving contains 480 mg EPA and added vitamin D3.\n\nIt is safe for everyone.\n');
  const mismatches = consistencyPass(doc, omega);
  assert.deepEqual(mismatches.map((m) => m.kind), ['free_from', 'ingredient', 'warning']);
  const fix = fixDocument(doc, { findings: [], claims: [] }, { rb, product: omega, mismatches });
  assert.equal(fix.edits.length, 0, 'never auto-fixed');
  const rep = buildReport({ doc, detection: { findings: [] }, fix, rb, product: omega, channel: 'landing_page', documentName: 'l.md', requiredTexts, at: '2026-12-11T10:00:00Z', mismatches });
  assert.deepEqual(rep.context_mismatches.map((c) => c.label), ['"Free from" line your label contradicts', 'Ingredient not on your label', 'Contradicts a label warning']);
  assert.deepEqual(rep.context_mismatches.map((c) => c.options[0].label), [
    'Remove or correct the "free from" line so it matches your label',
    'Remove the ingredient from the page, or add it to your product facts if the label lists it',
    'Remove or change the line so it agrees with your label warning',
  ]);
  for (const c of rep.context_mismatches) { assert.deepEqual(c.rule_ids, ['FTC-FACT-01']); assert.ok(doc.canonicalText.includes(c.quote)); }
  assert.equal(rep.audit_log.filter((e) => e.state === 'Context mismatch').length, 3);
  assert.ok(rep.not_checked.some((x) => /^Ingredients, allergens and warnings: .* were compared/.test(x)));
  assert.ok(!rep.not_checked.some((x) => /not compared/.test(x)));
  const html = reportHtml(rep);
  assert.match(html, /Facts that do not match your product \(3\)/);
  assert.match(html, /Contradicts a label warning/);
});
