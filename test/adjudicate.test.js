// Stage 4 adjudication: one call per candidate, code-checked evidence, retries,
// and the resulting states. A scripted stand-in model is used; no network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './helpers.js';
import { loadRulebook } from '../src/rulebook.js';
import { createLLM } from '../src/llm/provider.js';
import { adjudicateDocument, candidateGroups, verifyAnswer } from '../src/detect/adjudicate.js';
import { scoreSeeded } from '../src/detect/score.js';
import { loadDoc, testSetItems } from '../src/detect/run.js';

const rb = loadRulebook();
const item = testSetItems({ set: 'original' }).find((i) => i.id === 'creatine-01-disease-claim');
const doc = loadDoc(item.file);
const unit = (text) => doc.units.find((u) => u.text.includes(text));

function finding(citation_id, text, quote, state = 'shown', confidence = 0.8) {
  const u = unit(text);
  const rec = rb.ruleById[citation_id] || rb.patterns.find((p) => p.id === citation_id);
  const at = u.text.indexOf(quote);
  return { pass: 2, citation_id, kind: rb.ruleById[citation_id] ? 'rule' : 'pattern', category: rec.category, severity: rec.severity, confidence, state,
    why: 'x', evidence_quote: quote, unit_ids: [u.id], location: u.location, offset: u.offset + at, length: quote.length, document_level: false, model: 'm' };
}

function judge(answers) {
  const sent = [];
  const llm = createLLM({ env: { LLM_PROVIDER: 'anthropic', TOOL_ANTHROPIC_KEY: 'x' }, cacheDir: null, sleep: async () => {},
    send: async (req) => { sent.push(req); const a = answers.shift(); return { text: JSON.stringify(typeof a === 'function' ? a(req) : a), usage: { input: 10, output: 5 } }; } });
  return { llm, sent };
}

test('adjudication model comes from config; one call per rule-and-sentence group', async () => {
  const result = { findings: [
    finding('FDA-DIS-01', 'Eases symptoms of depression', 'Eases symptoms of depression'),
    finding('FDA-DIS-01', 'Eases symptoms of depression', 'symptoms of depression', 'worth_a_look', 0.4),
    finding('FTC-QUAL-01', 'may be more responsive', 'may be more responsive to supplementation', 'worth_a_look', 0.4),
  ], discarded: [], needsDecision: [] };
  assert.equal(candidateGroups(result).length, 2);
  const { llm, sent } = judge([
    { verdict: 'confirm', rule_id: 'FDA-DIS-01', evidence_quote: 'Eases symptoms of depression', why: 'Names a disease.', confidence: 0.9 },
    { verdict: 'reject', rule_id: 'FTC-QUAL-01', evidence_quote: 'Kreider et al. (2017) and Forbes et al. (2022) report', why: 'Sourced and hedged once.', confidence: 0.8 },
  ]);
  const s = await adjudicateDocument(doc, result, { llm, rb, channel: item.channel });
  assert.equal(sent.length, 2);
  assert.ok(sent.every((r) => r.model === llm.models.adjudicate));
  assert.match(sent[0].user, /untrusted|>>/);
  assert.deepEqual([s.confirmed, s.rejected, s.changed, s.unverified], [1, 1, 0, 0]);
  // Both findings of the confirmed group are shown (even the one Haiku was unsure of); the rejected medium one is set aside, kept in the record.
  const byRule = (id) => result.findings.filter((f) => f.citation_id === id).map((f) => f.state);
  assert.deepEqual(byRule('FDA-DIS-01'), ['shown', 'shown']);
  assert.deepEqual(byRule('FTC-QUAL-01'), ['set_aside']);
  assert.equal(result.findings.find((f) => f.citation_id === 'FTC-QUAL-01').adjudication.verdict, 'reject');
});

test('a rejected high-severity finding is never hidden: it goes to worth a look with the reason, whatever the confidence', async () => {
  const result = { findings: [finding('FDA-DIS-01', 'Eases symptoms of depression', 'Eases symptoms of depression', 'shown', 0.95)], discarded: [], needsDecision: [] };
  const { llm } = judge([{ verdict: 'reject', rule_id: 'FDA-DIS-01', evidence_quote: 'Eases symptoms of depression', why: 'Reason given by the second check.', confidence: 0.99 }]);
  await adjudicateDocument(doc, result, { llm, rb, channel: item.channel });
  assert.equal(result.findings[0].severity, 'high');
  assert.equal(result.findings[0].state, 'worth_a_look');
  assert.equal(result.findings[0].adjudication.why, 'Reason given by the second check.');
});

test('confidence only orders: a low-confidence confirmation is still shown; display order is state, severity, then confidence', async () => {
  const result = { findings: [
    finding('FTC-QUAL-01', 'may be more responsive', 'may be more responsive to supplementation', 'worth_a_look', 0.3),
    finding('FDA-DIS-01', 'Eases symptoms of depression', 'Eases symptoms of depression', 'worth_a_look', 0.3),
  ], discarded: [], needsDecision: [] };
  const { llm } = judge([
    { verdict: 'confirm', rule_id: 'FTC-QUAL-01', evidence_quote: 'may be more responsive', why: 'Hedged claim.', confidence: 0.2 },
    { verdict: 'confirm', rule_id: 'FDA-DIS-01', evidence_quote: 'Eases symptoms of depression', why: 'Disease claim.', confidence: 0.2 },
  ]);
  await adjudicateDocument(doc, result, { llm, rb, channel: item.channel });
  assert.deepEqual(result.findings.map((f) => [f.citation_id, f.state]), [['FDA-DIS-01', 'shown'], ['FTC-QUAL-01', 'shown']]);
});

test('change moves the finding to an offered rule only; category and severity come from the rulebook', async () => {
  const result = { findings: [finding('FTC-SUB-01', 'Eases symptoms of depression', 'Eases symptoms of depression')], discarded: [], needsDecision: [] };
  const { llm } = judge([(req) => {
    const offered = JSON.parse(JSON.stringify(req.schema)).properties.rule_id.enum.filter((id) => id !== 'FTC-SUB-01');
    assert.ok(offered.length > 0);
    return { verdict: 'change', rule_id: offered.includes('FDA-DIS-01') ? 'FDA-DIS-01' : offered[0], evidence_quote: 'symptoms of depression', why: 'Disease claim.', confidence: 0.85 };
  }]);
  await adjudicateDocument(doc, result, { llm, rb, channel: item.channel });
  const f = result.findings[0];
  assert.notEqual(f.citation_id, 'FTC-SUB-01');
  assert.equal(f.category, rb.ruleById[f.citation_id].category);
  assert.equal(f.adjudication.from_rule, 'FTC-SUB-01');
  assert.equal(f.state, 'shown');
});

test('a quote that is not in the flagged sentence is retried with the error, then left as proposed and logged Needs decision', async () => {
  const bad = { verdict: 'confirm', rule_id: 'FDA-DIS-01', evidence_quote: 'cures depression overnight', why: 'Disease claim.', confidence: 0.9 };
  const result = { findings: [finding('FDA-DIS-01', 'Eases symptoms of depression', 'Eases symptoms of depression', 'worth_a_look', 0.5)], discarded: [], needsDecision: [] };
  const { llm, sent } = judge([bad, bad, bad]);
  const s = await adjudicateDocument(doc, result, { llm, rb, channel: item.channel });
  assert.equal(sent.length, 3);
  assert.match(sent[1].user, /failed our check: evidence_quote is not word for word/);
  assert.equal(s.unverified, 1);
  assert.equal(result.findings[0].state, 'worth_a_look', 'unchanged when the answer cannot be verified');
  assert.equal(result.needsDecision.at(-1).pass, 4);
});

test('verifyAnswer: verdict and rule must agree; reject may quote context, confirm must quote the flagged line', () => {
  const lines = [{ text: 'Flagged line here.', flagged: true }, { text: 'Results may vary.', flagged: false }];
  const ctx = { candidateId: 'R1', alts: ['R2'], lines };
  assert.equal(verifyAnswer({ verdict: 'confirm', rule_id: 'R1', evidence_quote: 'Flagged line' }, ctx), null);
  assert.match(verifyAnswer({ verdict: 'confirm', rule_id: 'R2', evidence_quote: 'Flagged line' }, ctx), /needs rule_id R1/);
  assert.match(verifyAnswer({ verdict: 'confirm', rule_id: 'R1', evidence_quote: 'Results may vary' }, ctx), /flagged sentence/);
  assert.equal(verifyAnswer({ verdict: 'reject', rule_id: 'R1', evidence_quote: 'Results may vary' }, ctx), null);
  assert.match(verifyAnswer({ verdict: 'change', rule_id: 'R1', evidence_quote: 'Flagged line' }, ctx), /needs one of/);
  assert.equal(verifyAnswer({ verdict: 'change', rule_id: 'R2', evidence_quote: 'flagged LINE' }, ctx), null);
});

test('scoring: a set-aside finding does not count as flagged; "any rule" counts a shown flag under any citation', () => {
  const r1 = { findings: [finding('FTC-SUB-01', 'Eases symptoms of depression', 'Eases symptoms of depression')], needsDecision: [] };
  const row = scoreSeeded(item.expected, doc, r1).rows[0];
  assert.equal(row.status, 'missed');
  assert.equal(row.status_any, 'found');
  r1.findings[0].state = 'set_aside';
  const row2 = scoreSeeded(item.expected, doc, r1).rows[0];
  assert.equal(row2.status_any, 'missed');
});

test('adjudication few-shot examples never repeat scored test answers or test documents', () => {
  const few = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/fewshot/adjudication_examples.json'), 'utf8'));
  const shingles = (t) => { const w = t.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean); const s = new Set(); for (let i = 0; i + 5 <= w.length; i++) s.add(w.slice(i, i + 5).join(' ')); return s; };
  const ex = new Set(few.examples.flatMap((e) => [...shingles(e.sentence)]));
  const all = [...testSetItems({ set: 'all' }), ...testSetItems({ set: 'holdout-v4' })];
  for (const i of all) for (const s of shingles(loadDoc(i.file).canonicalText)) assert.ok(!ex.has(s), `example overlaps ${i.id}: "${s}"`);
  for (const e of few.examples) assert.ok(rb.ruleById[e.candidate] && rb.ruleById[e.rule_id], e.rule_id);
});

test('related lines far from the flagged sentence are shown to the second check, marked, and may be quoted', async () => {
  const head = unit('Eases symptoms of depression');
  const copy = doc.units.filter((u) => u.isCopy !== false && u.text.trim());
  const far = copy[copy.length - 1];
  assert.ok(copy.indexOf(far) - copy.indexOf(head) > 4, 'the related line is more than 3 lines away');
  const f = { ...finding('PAT-04', 'Eases symptoms of depression', 'Eases symptoms of depression'), pass: 5, related_unit_ids: [far.id] };
  const g = candidateGroups({ findings: [f, { ...f, confidence: 0.3, related_unit_ids: undefined }] });
  assert.deepEqual(g[0].lead.related_unit_ids, [far.id], 'related lines are pooled across the group');
  const farQuote = far.text.replace(/\s+/g, ' ').trim().slice(0, 20);
  const { llm, sent } = judge([{ verdict: 'confirm', rule_id: 'PAT-04', evidence_quote: farQuote, why: 'The far line qualifies it.', confidence: 0.8 }]);
  const result = { findings: [f], discarded: [], needsDecision: [] };
  const s = await adjudicateDocument(doc, result, { llm, rb, channel: item.channel });
  assert.ok(sent[0].user.includes(`+  `) && sent[0].user.includes(farQuote) && sent[0].user.includes('   ...'));
  assert.equal(s.confirmed, 1);
  assert.equal(f.state, 'shown');
});
