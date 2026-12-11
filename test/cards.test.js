// One card per claim (owner decisions 2026-12-11): merge only the same claim and claim type, one primary rule
// and severity, every location listed, "keep it once" with a log entry per location, disclaimer lines as notes. No model calls.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './helpers.js';
import { intake, parseDocument } from '../src/index.js';
import { loadRulebook, requiredStatements } from '../src/rulebook.js';
import { fixDocument } from '../src/fix/index.js';
import { buildReport, claimCore } from '../src/report/build.js';
import { reportHtml } from '../src/report/html.js';
import { decisionsFrom, recordDecisions } from '../src/memory/decide.js';

const rb = loadRulebook();
const requiredTexts = requiredStatements(rb).map((r) => r.text);
const product = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/products/creatine.json'), 'utf8'));
const AT = '2026-12-11T20:00:00Z';
const MD = `# PeakFuel Creatine

Opening line one.

Opening line two.

Opening line three.

## Why creatine

It may help you build muscle. Take one scoop a day.

Mix it with water. It may help you build muscle.

## The evidence

Creatine may help you build muscle with every workout (Kreider et al., 2017).

Supports intramuscular creatine stores with daily use.

It eases symptoms of depression. Take it with food.

The scoop is in the tub.

## Questions

PeakFuel makes no health-outcome claims.

Results are not guaranteed for anyone who skips training.

These statements have not been evaluated by the Food and Drug Administration. This product is not intended to diagnose, treat, cure, or prevent any disease.
`;
const doc = parseDocument(intake({ name: 'cards.md', bytes: Buffer.from(MD) }));
let fid = 0;
function f(quote, citation_id, nth = 0, extra = {}) {
  let offset = -1;
  for (let k = 0; k <= nth; k++) offset = doc.canonicalText.indexOf(quote, offset + 1);
  assert.notEqual(offset, -1, quote);
  const u = doc.units.find((x) => offset >= x.offset && offset < x.offset + x.text.length);
  const rec = rb.ruleById[citation_id] || rb.patterns.find((p) => p.id === citation_id);
  return { id: `F${++fid}`, citation_id, category: rec.category, severity: rec.severity, state: 'shown', confidence: 0.8, offset, length: quote.length, unit_ids: [u.id], location: u.location, evidence_quote: quote, why: 'test', document_level: false, ...extra };
}
const unitWith = (t) => doc.units.find((u) => u.text.includes(t));
function report(findings, claims = []) {
  const detection = { findings, claims };
  const fix = fixDocument(doc, detection, { rb, product, date: AT });
  return buildReport({ doc, detection, fix, rb, product, channel: 'landing_page', documentName: 'cards.md', requiredTexts, at: AT, run: { run_id: 'test' } });
}
const sf = (t, nth = 0) => ({ unit_id: doc.units.filter((u) => u.text.includes(t))[nth].id, claim_type: 'structure_function' });

test('claim core drops small words and needs two content words', () => {
  assert.equal(claimCore('It may help you build muscle.'), 'build muscle');
  assert.equal(claimCore('it may support joint comfort'), 'joint comfort');
  assert.equal(claimCore('It may help.'), null);
});

test('the same claim on several lines is one card with every location; a different claim stays separate', () => {
  const rep = report([
    f('It may help you build muscle.', 'FTC-SUB-01', 0), f('It may help you build muscle.', 'FTC-QUAL-01', 1),
    f('help you build muscle', 'FTC-SUB-03', 2), f('Supports intramuscular creatine stores with daily use.', 'FDA-SF-01'),
  ], [sf('It may help you build muscle.', 0), sf('It may help you build muscle.', 1), sf('with every workout'), sf('intramuscular')]);
  const muscle = rep.decisions.find((c) => c.lines.some((l) => /build muscle/.test(l.sentence)));
  assert.equal(muscle.lines.length, 3, 'all three locations stay listed');
  assert.match(muscle.group_reason, /3 lines/);
  // One primary rule and one severity: the evidence-mismatch rule (high) leads; the others are listed under it.
  assert.equal(muscle.primary_rule, 'FTC-SUB-03');
  assert.equal(muscle.severity, 'high');
  assert.deepEqual(muscle.also_applies.map((a) => a.rule_id).sort(), ['FTC-QUAL-01', 'FTC-SUB-01']);
  assert.ok(muscle.also_applies.every((a) => a.label && a.why));
  assert.equal(rep.decisions.filter((c) => c.lines.some((l) => /intramuscular/.test(l.sentence))).length, 1);
  assert.equal(rep.decisions.length, 2);
});

test('lines never merge across claim types, and a disease claim never merges with another kind', () => {
  const rep = report([f('It may help you build muscle.', 'FTC-SUB-01', 0), f('It may help you build muscle.', 'FTC-SUB-01', 1)],
    [sf('It may help you build muscle.', 0), { unit_id: doc.units.filter((u) => u.text.includes('It may help you build muscle.'))[1].id, claim_type: 'comparative' }]);
  assert.equal(rep.decisions.length, 2, 'different claim types: two cards');
  // A disease finding on one copy of the claim: it does not merge with the plain structure/function copy, and it is high and primary.
  const rep2 = report([f('It may help you build muscle.', 'FTC-QUAL-01', 0), f('It may help you build muscle.', 'FDA-DIS-01', 1), f('It may help you build muscle.', 'FTC-SUB-01', 1)],
    [sf('It may help you build muscle.', 0), sf('It may help you build muscle.', 1)]);
  assert.equal(rep2.decisions.length, 2);
  const dis = rep2.decisions.find((c) => c.rule_ids.includes('FDA-DIS-01'));
  assert.equal(dis.primary_rule, 'FDA-DIS-01');
  assert.equal(dis.severity, 'high');
  assert.ok(!dis.keep_once, 'no "keep it once" for a disease claim');
});

test('a disease or drug finding is always the primary rule and keeps high severity', () => {
  const rep = report([f('It eases symptoms of depression.', 'FTC-SUB-03'), f('It eases symptoms of depression.', 'FDA-DIS-01', 0, { severity: 'medium' })]);
  const c = rep.decisions.find((x) => x.lines.some((l) => /depression/.test(l.sentence)));
  assert.equal(c.primary_rule, 'FDA-DIS-01');
  assert.equal(c.severity, 'high');
  assert.equal(c.label, 'Disease claim');
});

test('"keep it once": the card says which line stays, and choosing it logs every location', () => {
  const rep = report([f('It may help you build muscle.', 'FTC-QUAL-01', 0), f('It may help you build muscle.', 'FTC-QUAL-01', 1), f('help you build muscle', 'FTC-QUAL-01', 2)],
    [sf('It may help you build muscle.', 0), sf('It may help you build muscle.', 1), sf('with every workout')]);
  const c = rep.decisions[0];
  assert.ok(c.keep_once);
  assert.match(c.keep_once.stays.sentence, /Kreider/, 'the line next to the cited source stays');
  assert.equal(c.keep_once.why, 'it is the one next to your cited source');
  assert.equal(c.keep_once.removed.length, 2);
  const k = c.options.findIndex((o) => o.keep_once);
  assert.ok(k >= 0 && c.options.length <= 3 && c.options.at(-1).label === 'Keep as is');
  assert.match(c.options[k].label, /keep the line under “The evidence” and remove the other 2/);
  assert.match(reportHtml(rep), /If you keep the claim once/);
  const store = path.join(fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'cards-')), 'choices.json');
  const decisions = decisionsFrom(rep, { choose: { [c.id]: { option: k } } });
  const { log } = recordDecisions(store, 'PeakFuel', decisions, { who: 'owner', at: AT, document: 'cards.md' });
  assert.equal(log[0].decision, 'keep_once');
  assert.equal(log[0].locations.length, 3, 'one log entry per location');
  assert.deepEqual(log[0].locations.map((l) => l.action).sort(), ['removed (repeat of the kept line)', 'removed (repeat of the kept line)', 'stays (kept once)']);
  assert.ok(log[0].locations.every((l) => l.where && l.before));
  assert.equal(log[0].document_changed, false);
});

test('a disclaimer that contradicts a claim is a note on that claim\'s card; one that contradicts nothing keeps its own card', () => {
  const claim = f('Creatine may help you build muscle with every workout', 'FTC-SUB-01');
  const disc = f('PeakFuel makes no health-outcome claims.', 'PAT-04', 0, { related_unit_ids: [unitWith('with every workout').id] });
  const rep = report([claim, disc]);
  assert.equal(rep.decisions.length, 1);
  assert.equal(rep.decisions[0].contradicting_lines.length, 1);
  assert.match(rep.decisions[0].contradicting_lines[0].sentence, /makes no health-outcome claims/);
  assert.ok(rep.decisions[0].issue_ids.length === 2, 'the disclaimer issue is covered by the claim\'s card (audit log points there)');
  assert.ok(rep.audit_log.every((e) => /decision 1/.test(e.who_decided)));
  // The claim it contradicts has no card: the card is about the claim line, with the disclaimer under it.
  const rep2 = report([f('PeakFuel makes no health-outcome claims.', 'FTC-DISC-01', 0, { why: 'The page says \'Creatine may help you build muscle with every workout\' and then takes it back.' })]);
  assert.equal(rep2.decisions.length, 1);
  assert.match(rep2.decisions[0].lines[0].sentence, /with every workout/);
  assert.match(rep2.decisions[0].contradicting_lines[0].sentence, /makes no health-outcome claims/);
  // A disclaimer that is itself the problem and contradicts no claim keeps its own card.
  const rep3 = report([f('Results are not guaranteed for anyone who skips training.', 'PAT-10')]);
  assert.equal(rep3.decisions.length, 1);
  assert.match(rep3.decisions[0].lines[0].sentence, /not guaranteed/);
  assert.equal(rep3.decisions[0].contradicting_lines.length, 0);
});
