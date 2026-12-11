// Severity by claim (owner decision 2026-12-11) and the state after a rejected health claim. Code only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadRulebook } from '../src/rulebook.js';
import { loadDoc, testSetItems } from '../src/detect/run.js';
import { applySeverity, dramaticIn, conditionIn, sourceIn, DRAMATIC } from '../src/detect/severity.js';
import { restate, stateAfterReject } from '../src/detect/adjudicate.js';

const rb = loadRulebook();
const sourced = loadDoc(testSetItems({ set: 'original' }).find((i) => i.id === 'creatine-12-repeated-hedged-claim').file);
const finding = (doc, citation_id, text, extra = {}) => {
  const u = doc.units.find((x) => x.text.includes(text));
  const rec = rb.ruleById[citation_id] || rb.patterns.find((p) => p.id === citation_id);
  return { citation_id, category: rec.category, severity: rec.severity, unit_ids: [u.id], evidence_quote: text, offset: u.offset, length: text.length, state: 'shown', ...extra };
};

test('dramatic words and patterns are found; ordinary structure/function wording is not', () => {
  assert.ok(DRAMATIC.length >= 15);
  for (const t of ['Double your strength in 30 days.', 'Get well in 28-48 hours', 'Results from the very first softgel.', 'Clears brain fog for good.', 'Clinically proven.', 'Boosts output by 40%.', 'A 2x faster recovery.', 'Works overnight.'])
    assert.ok(dramaticIn(t).length, t);
  for (const t of ['It may help you build muscle.', 'Supports intramuscular creatine stores with daily use.', 'May support joint comfort.'])
    assert.deepEqual(dramaticIn(t), [], t);
  assert.equal(conditionIn('Great for brain injury recovery.'), 'injury');
  assert.equal(conditionIn('It may help you build muscle.'), null);
});

test('FTC-SUB-01: medium for an ordinary claim on a page with a source; high when dramatic, naming a condition, or unsourced', () => {
  assert.ok(sourceIn(sourced), 'the creatine page cites the ISSN position stand');
  const r = { findings: [finding(sourced, 'FTC-SUB-01', 'It may help you build muscle.')] };
  applySeverity(sourced, r, rb);
  assert.equal(r.findings[0].severity, 'medium');
  assert.match(r.findings[0].severity_reason, /check your evidence/);
  // creatine-11 keeps its high finding: "Double your strength in 30 days."
  const c11 = loadDoc('tests/seeded/creatine-11-headline-vs-fine-print/document.docx');
  const r11 = { findings: [finding(c11, 'FTC-SUB-01', 'Double your strength in 30 days.')] };
  applySeverity(c11, r11, rb);
  assert.equal(r11.findings[0].severity, 'high');
  // Without any source in the document, the same ordinary claim stays high.
  const bare = { ...sourced, canonicalText: 'It may help you build muscle.' };
  const rb2 = { findings: [finding(sourced, 'FTC-SUB-01', 'It may help you build muscle.')] };
  applySeverity(bare, rb2, rb);
  assert.equal(rb2.findings[0].severity, 'high');
  assert.match(rb2.findings[0].severity_reason, /no source/);
});

test('disease and drug findings are always high; other rules keep their rulebook severity', () => {
  const r = { findings: [finding(sourced, 'FDA-DIS-01', 'It may help you build muscle.', { severity: 'low' }), finding(sourced, 'FTC-QUAL-01', 'It may help you build muscle.')] };
  applySeverity(sourced, r, rb);
  assert.deepEqual(r.findings.map((f) => f.severity), ['high', 'medium']);
});

test('a rejected medium finding on a health-claim rule goes to worth a look; other medium and low are set aside', () => {
  assert.equal(stateAfterReject({ severity: 'high', citation_id: 'FTC-NEG-01' }), 'worth_a_look');
  for (const id of ['FTC-SUB-01', 'FTC-SUB-03', 'FDA-SF-01', 'PAT-05']) assert.equal(stateAfterReject({ severity: 'medium', citation_id: id }), 'worth_a_look', id);
  for (const id of ['FTC-QUAL-01', 'PAT-08', 'FTC-TPL-01']) assert.equal(stateAfterReject({ severity: 'medium', citation_id: id }), 'set_aside', id);
  assert.equal(stateAfterReject({ severity: 'low', citation_id: 'FTC-SUB-01' }), 'set_aside');
  // restate applies the current rules to saved answers: a rejected ordinary FTC-SUB-01 claim is medium and stays visible.
  const r = { findings: [finding(sourced, 'FTC-SUB-01', 'It may help you build muscle.', { adjudication: { verdict: 'reject', why: 'x' } })] };
  restate(sourced, r, rb);
  assert.deepEqual([r.findings[0].severity, r.findings[0].state], ['medium', 'worth_a_look']);
});
