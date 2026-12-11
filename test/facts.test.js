// Step 8 (code part): product facts file and the consistency pass. No model calls.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT } from './helpers.js';
import { intake, parseDocument } from '../src/index.js';
import { loadProductFacts, checkProductFacts, templateXlsx, readTemplateRows, factsFromRows, FactsError } from '../src/facts/load.js';
import { consistencyPass } from '../src/facts/consistency.js';
import { scoreConsistency } from '../src/facts/run.js';
import { loadRulebook, requiredStatements } from '../src/rulebook.js';
import { fixDocument } from '../src/fix/index.js';
import { buildReport } from '../src/report/build.js';
import { reportHtml } from '../src/report/html.js';

const omega = loadProductFacts(path.join(ROOT, 'tests/products/omega3.json'));
const creatine = loadProductFacts(path.join(ROOT, 'tests/products/creatine.json'));
const md = (text) => parseDocument(intake({ name: 'f.md', bytes: Buffer.from(text) }));
const quotes = (doc, facts) => consistencyPass(doc, facts).map((m) => `${m.kind}: ${m.quote}`);

test('product facts: JSON is checked against the schema, with plain messages', () => {
  assert.equal(omega.product_name, 'PeakFuel Omega-3');
  assert.throws(() => checkProductFacts({ product_name: 'X' }), (e) => e instanceof FactsError && /Serving size is missing; at least one ingredient is needed|Serving size is missing/.test(e.message));
  assert.throws(() => checkProductFacts({ ...omega, ingredients: [{ name: 'EPA', amount: 480, unit: 'spoons' }] }), /must be one of/);
});

test('product facts: the spreadsheet template is written, read back, and survives a save in a spreadsheet program', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'facts-'));
  const file = path.join(dir, 'omega3.xlsx');
  fs.writeFileSync(file, templateXlsx(omega));
  const { product_id, source, ...want } = omega;
  const back = loadProductFacts(file);
  assert.deepEqual(Object.fromEntries(Object.entries(back).sort()), Object.fromEntries(Object.entries(want).sort()));
  // Saved again by LibreOffice (shared strings, numbers as numbers): same facts.
  const resaved = loadProductFacts(path.join(ROOT, 'tests/products/omega3-facts-resaved-by-libreoffice.xlsx'));
  assert.deepEqual(resaved.prices.map((p) => p.amount), [32, 28.8, 4.95, 50]);
  assert.deepEqual(resaved.ingredients, want.ingredients);
  // The blank template lists every fact with help text, and is reported as incomplete until filled in.
  const blank = readTemplateRows(templateXlsx());
  assert.deepEqual(blank.map((r) => r[0]).slice(1), ['Product name', 'Serving size', 'Servings per container', 'Minimum age', 'Ingredient', 'Other ingredient', 'Price', 'Discount', 'Allergen', 'Warning', 'Country']);
  assert.throws(() => checkProductFacts(factsFromRows(blank)), /Product name is missing/);
  assert.throws(() => factsFromRows([['Ingredient', 'EPA', 'lots']]), /needs a name and an amount with its unit/);
  assert.throws(() => factsFromRows([['Colour', '', 'blue']]), /"Colour" is not a fact the template knows/);
});

test('consistency pass: doses, servings, counts, ages and prices that match are not flagged', () => {
  const doc = md(`# PeakFuel Omega-3

Each serving gives you 480 mg EPA and 320 mg DHA per 2-softgel serving. Each softgel has 240 mg EPA.

The fish oil concentrate is 1,200 mg, and total omega-3 is 900 mg.

A bottle holds 60 softgels, which is 30 servings. Take 2 softgels with a meal.

For adults 18 and over. Not for anyone under 18.

A bottle is $32.00 on its own, or $28.80, with subscribe-and-save at 10% off. Shipping is $4.95; free over $50.

Studies used 2 g EPA a day. Typical intakes range from 250-500 mg EPA.
`);
  assert.deepEqual(quotes(doc, omega), []);
});

test('consistency pass: mismatches are found, with the page value and the fact', () => {
  const doc = md(`# PeakFuel Omega-3

Each serving gives you 580 mg EPA and 320 mg DHA.

A bottle holds 90 softgels for 45 servings.

For teens 14 and up. Not for children under 12.

A bottle is $29.00 today, with 15% off.
`);
  const found = consistencyPass(doc, omega);
  assert.deepEqual(found.map((m) => `${m.kind}: ${m.quote}`), [
    'dose: 580 mg EPA', 'count: 90 softgels', 'count: 45 servings', 'age: For teens 14 and up', 'age: children under 12', 'price: $29.00', 'price: 15% off',
  ]);
  const dose = found[0];
  assert.equal(dose.page_value, '580 mg EPA');
  assert.equal(dose.fact_value, '480 mg');
  assert.match(dose.note, /The page says 580 mg EPA; your product facts say 480 mg/);
  for (const m of found) assert.ok(doc.canonicalText.includes(m.quote), m.quote);
  // Serving weight on the creatine page.
  assert.deepEqual(quotes(md('# A\n\nMix one level scoop (3 g) into water.\n'), creatine), ['serving: one level scoop (3 g)']);
  assert.deepEqual(quotes(md('# A\n\nMix one level scoop (5 g) into water.\n'), creatine), []);
  // No product facts, no check.
  assert.deepEqual(consistencyPass(doc, null), []);
});

test('consistency pass on the test set: every planted mismatch found, no false flags', () => {
  const { metrics, by_set: bySet } = scoreConsistency({ set: 'all' });
  assert.deepEqual(bySet.original && [bySet.original.expected, bySet.original.found, bySet.original.false_flags], [4, 4, 0]);
  // New cases (2026-12-04): wrong price, discount, count per bottle, servings per container; reported separately.
  assert.deepEqual([bySet['facts-v1'].documents, bySet['facts-v1'].expected, bySet['facts-v1'].found, bySet['facts-v1'].false_flags], [4, 4, 4, 0]);
  assert.equal(metrics.false_flags, 0);
  assert.ok(metrics.compared.dose > 10 && metrics.compared.age > 5 && metrics.compared.price > 5, 'the pass really compares numbers on the clean pages');
});

test('a context mismatch is never auto-fixed and goes to the Context mismatch list, the audit log and the summary', () => {
  const rb = loadRulebook();
  const requiredTexts = requiredStatements(rb).map((r) => r.text);
  const doc = md('# A\n\nOne line here.\n\nTwo line here.\n\nThree line here.\n\nFour line here.\n\nOne level scoop (3 g) is completely safe for everyone. The lid is blue.\n');
  const mismatches = consistencyPass(doc, creatine);
  // The serving weight, and (step 8 part 1) the safety line that contradicts the label warning.
  assert.deepEqual(mismatches.map((m) => `${m.kind}: ${m.quote}`), ['serving: One level scoop (3 g)', 'warning: completely safe']);
  const quote = 'One level scoop (3 g) is completely safe for everyone.';
  const offset = doc.canonicalText.indexOf(quote);
  const u = doc.units.find((x) => offset >= x.offset && offset < x.offset + x.text.length);
  const f = { id: 'F1', citation_id: 'FTC-SAFE-01', category: 'safety_overclaim', severity: 'high', state: 'shown', confidence: 0.9, offset, length: quote.length, unit_ids: [u.id], location: u.location, evidence_quote: quote, document_level: false };
  const control = fixDocument(doc, { findings: [f], claims: [] }, { rb, product: creatine });
  assert.equal(control.issues[0].state, 'fixed', 'control: without the consistency pass the sentence would be deleted (D1)');
  const fix = fixDocument(doc, { findings: [f], claims: [] }, { rb, product: creatine, mismatches });
  assert.equal(fix.edits.length, 0);
  assert.equal(fix.issues[0].state, 'needs_decision');
  assert.ok(fix.issues[0].reasons.some((r) => /does not match the product facts/.test(r)));
  const rep = buildReport({ doc, detection: { findings: [f] }, fix, rb, product: creatine, channel: 'landing_page', documentName: 'f.md', requiredTexts, at: '2026-12-04T10:00:00Z', mismatches });
  assert.equal(rep.context_mismatches.length, 2);
  assert.equal(rep.context_mismatches[0].label, 'Wrong dose or serving');
  assert.equal(rep.context_mismatches[0].options.filter((o) => o.recommended).length, 1);
  assert.equal(rep.context_mismatches[1].label, 'Contradicts a label warning');
  assert.match(rep.summary_line, /2 facts that do not match your product/);
  const entry = rep.audit_log.find((e) => e.state === 'Context mismatch');
  assert.equal(entry.rule_or_precedent, 'FTC-FACT-01');
  assert.match(entry.reason, /Never changed automatically/);
  assert.ok(rep.not_checked.some((x) => /^Product facts: doses/.test(x)));
  assert.ok(rep.not_checked.some((x) => /^Ingredients, allergens and warnings: .* were compared/.test(x)));
  const html = reportHtml(rep);
  assert.match(html, /Facts that do not match your product \(2\)/);
  assert.match(html, /<mark>One level scoop \(3 g\)<\/mark> is completely safe/);
  // The rule behind the gate exists and is never sent to the model.
  assert.ok(rb.ruleById['FTC-FACT-01'].tags.includes('code-only'));
});
