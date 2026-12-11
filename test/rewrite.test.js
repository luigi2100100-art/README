// Step 6 model part: rewrite (3 candidates) -> code checks -> new-claim check -> re-audit -> voice check.
// A scripted stand-in model is used; no network, no cost.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './helpers.js';
import { intake, parseDocument } from '../src/index.js';
import { loadRulebook, requiredStatements } from '../src/rulebook.js';
import { createLLM, loadConfig, providerSchema } from '../src/llm/provider.js';
import { fixDocument } from '../src/fix/index.js';
import { buildReport, CUSTOMER_WORDING_LABEL } from '../src/report/build.js';
import { reportHtml } from '../src/report/html.js';
import { voiceProfile } from '../src/voice/index.js';
import { addRewrites, claimCheck, kindOf, NARROW_NOTE, CUSTOMER_NOTE, rewriteTargets } from '../src/rewrite/index.js';
import { candidateChecks, benefitWords, passes, FORBIDDEN } from '../src/rewrite/checks.js';
import { REWRITE_SYSTEM, CLAIM_CHECK_SYSTEM, VOICE_SYSTEM, FEW_RW } from '../src/rewrite/prompts.js';
import { PASS2_SYSTEM, ADJ_SYSTEM } from '../src/detect/prompts.js';
import { pickTargets, planRewrites } from '../src/rewrite/run.js';

const rb = loadRulebook();
const requiredTexts = requiredStatements(rb).map((r) => r.text);
const product = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/products/creatine.json'), 'utf8'));
const AT = '2026-12-11T20:00:00Z';
const MD = `# PeakFuel Creatine

PeakFuel Creatine is one scoop of creatine monohydrate a day.

## Mood

It eases symptoms of depression. Take one scoop with food.

## Strength

"I added 40 lbs to my squat in four weeks."

Creatine helps everyone build muscle with every workout.

In trained adults, creatine with resistance training increased lean mass (Kreider et al., 2017).

These statements have not been evaluated by the Food and Drug Administration. This product is not intended to diagnose, treat, cure, or prevent any disease.
`;
const doc = parseDocument(intake({ name: 'rewrite.md', bytes: Buffer.from(MD) }));
const DEPRESSION = 'It eases symptoms of depression.';
const MUSCLE = 'Creatine helps everyone build muscle with every workout.';

let fid = 0;
function f(quote, citation_id) {
  const offset = doc.canonicalText.indexOf(quote);
  const u = doc.units.find((x) => offset >= x.offset && offset < x.offset + x.text.length);
  const rec = rb.ruleById[citation_id] || rb.patterns.find((p) => p.id === citation_id);
  return { id: `F${++fid}`, citation_id, category: rec.category, severity: rec.severity, state: 'shown', confidence: 0.9, offset, length: quote.length, unit_ids: [u.id], location: u.location, evidence_quote: quote, why: 'test', document_level: false };
}
function setup() {
  const detection = { findings: [f(DEPRESSION, 'FDA-DIS-01'), f(MUSCLE, 'FTC-SUB-03')], claims: [] };
  const fix = fixDocument(doc, detection, { rb, product, date: AT });
  const rep = buildReport({ doc, detection, fix, rb, product, channel: 'landing_page', documentName: 'rewrite.md', requiredTexts, at: AT, run: { run_id: 'test' } });
  const voice = voiceProfile(doc, detection, { product, requiredTexts });
  return { rep, voice };
}
const cardFor = (rep, text) => rep.decisions.find((c) => c.lines.some((l) => l.sentence.includes(text)));

/** Original and candidate from a claim-check prompt. */
const between = (u, tag) => u.match(new RegExp(`<${tag}>\\n([\\s\\S]*?)\\n</${tag}>`))[1];
/** A claim-check answer that restates the original claim (optionally with an extra, new claim). */
const restates = (extra = null, type = 'disease', candType = 'structure_function') => (req) => {
  const o = between(req.user, 'original'); const c = between(req.user, 'candidate');
  const claims = [{ quote: c.replace(/[.]$/, ''), claim_type: candType, same_as: 'O1' }];
  if (extra) claims.push({ quote: extra, claim_type: 'structure_function', same_as: null });
  return { original_claims: [{ id: 'O1', quote: o.replace(/[.]$/, ''), claim_type: type }], candidate_claims: claims };
};

/**
 * Stand-in model. Routes by prompt: rewrite answers come from a queue; claim checks, voice and adjudication from functions;
 * detection passes answer "nothing found" unless `flag` names a sentence text to flag under `flagRule` in pass 2.
 */
function standIn({ rewrites = [], claim = restates(), voice = { noticeable: false, why: 'Same tone.' }, flag = null, flagRule = 'FDA-DIS-01', adj = 'confirm' } = {}) {
  const sent = [];
  const llm = createLLM({ env: { LLM_PROVIDER: 'anthropic', TOOL_ANTHROPIC_KEY: 'x' }, cacheDir: null, sleep: async () => {},
    send: async (req) => {
      sent.push(req);
      let a;
      if (req.system === REWRITE_SYSTEM) a = rewrites.shift();
      else if (req.system === CLAIM_CHECK_SYSTEM) a = typeof claim === 'function' ? claim(req) : claim.shift()(req);
      else if (req.system === VOICE_SYSTEM) a = voice;
      else if (req.system === ADJ_SYSTEM) a = { verdict: adj, rule_id: flagRule, evidence_quote: flag, why: 'Test answer.', confidence: 0.9 };
      else if (req.schema?.properties?.claims) {
        const line = flag && req.user.split('\n').find((l) => l.includes(flag) && /S\d+/.test(l));
        a = { claims: line ? [{ sentence: line.match(/S\d+/)[0], claim_type: 'disease' }] : [] };
      }
      else if (flag && req.system === PASS2_SYSTEM) {
        const line = req.user.split('\n').find((l) => l.includes(flag));
        a = { findings: line ? [{ sentence: line.match(/S\d+/)[0], rule_id: flagRule, evidence_quote: flag, why: 'Still names a condition.', confidence: 0.9 }] : [] };
      } else a = { findings: [] };
      return { text: typeof a === 'string' ? a : JSON.stringify(a), usage: { input: 10, output: 5 } };
    } });
  return { llm, sent };
}
const cands = (...texts) => ({ candidates: texts.map((text) => ({ text, what_changed: 'test change' })) });

test('rewrite kind by primary rule; only cards with a kind get wording', () => {
  assert.equal(kindOf('FDA-DIS-01'), 'soften');
  assert.equal(kindOf('FTC-SUB-03'), 'narrow');
  assert.equal(kindOf('FTC-QUAL-01'), 'limits');
  assert.equal(kindOf('I1-FDA-STATEMENT'), null);
  const { rep } = setup();
  const t = rewriteTargets(rep, doc);
  assert.deepEqual(t.map((x) => x.kind).sort(), ['narrow', 'soften']);
  assert.match(t.find((x) => x.kind === 'narrow').source, /Kreider et al\., 2017/, 'the source paragraph next to the claim is found');
  assert.equal(t.find((x) => x.kind === 'soften').source, null);
});

test('models come from config: rewrite and the deciding claim check on Sonnet, the comparison on the check model', () => {
  const cfg = loadConfig();
  const m = cfg.providers.anthropic.models;
  assert.match(m.verify, /sonnet/);
  assert.match(m.rewrite, /sonnet/);
  const { llm } = standIn();
  const cmp = createLLM({ env: { LLM_PROVIDER: 'anthropic', TOOL_ANTHROPIC_KEY: 'x' }, cacheDir: null, send: async () => ({ text: '{}' }), useModelOf: { verify: 'check' } });
  assert.equal(llm.models.verify, m.verify);
  assert.equal(cmp.models.verify, m.check);
  assert.ok(cfg.temperature.rewrite <= 0.4 && cfg.temperature.verify <= 0.2);
});

test('code checks: each check rejects its own failure case', () => {
  const { voice } = setup();
  const unit = doc.units.find((u) => u.text.includes('build muscle'));
  const run = (candidate, kind = 'narrow', original = MUSCLE) => {
    const checks = candidateChecks({ kind, original, candidate, doc, unit, spans: voice.spans, fp: voice.fingerprint, product, benefit: benefitWords(original, { exclude: [product.product_name] }) });
    return Object.fromEntries(checks.map((c) => [c.check, c.ok]));
  };
  const good = 'Creatine may help adults build muscle with every workout.';
  assert.ok(Object.values(run(good)).every((x) => x !== false), JSON.stringify(run(good)));
  assert.equal(run(MUSCLE)['one changed sentence'], false);
  assert.equal(run('Creatine helps build muscle.')['length within 20%'], false);
  assert.equal(run('Creatine helps you build muscle with every single workout.')['same person'], false);
  assert.equal(run('Creatine helps 9 in 10 adults build muscle with every workout.')['no new numbers, every number kept'], false);
  assert.equal(run('Creatine helps everyone feel great after each gym session.')['benefit kept'], false);
  assert.equal(run('Creatine helps everyone build muscle and ease arthritis pain.')['no new disease or condition words'], false);
  assert.equal(run('Creatine is proven to help adults build muscle with workouts.')['no new dramatic words'], false);
  assert.equal(run('Creatine may help adults build muscle (Smith et al., 2020).')['source wording copied exactly'], false);
  assert.equal(run('Creatine may help adults build muscle (Kreider et al., 2017).')['source wording copied exactly'], true, 'a citation copied from the page is allowed');
  assert.equal(run('Approved creatine helps adults build muscle with every workout.')['no forbidden words'], false);
  // Soften: no condition word may be left; a treatment verb is not the benefit.
  const dunit = doc.units.find((u) => u.text.includes('depression'));
  const soft = (c) => Object.fromEntries(candidateChecks({ kind: 'soften', original: DEPRESSION, candidate: c, doc, unit: dunit, spans: voice.spans, fp: voice.fingerprint, product, benefit: benefitWords(DEPRESSION) }).map((x) => [x.check, x.ok]));
  assert.equal(soft('It eases symptoms of low mood.')['no disease or condition words left'], false);
  assert.ok(passes(Object.entries(soft('It supports a positive mood.')).map(([check, ok]) => ({ check, ok }))));
  assert.deepEqual(benefitWords(DEPRESSION), []);
});

test('the first candidate that passes every check is chosen; failing candidates are dropped, never edited', async () => {
  const { rep, voice } = setup();
  const card = cardFor(rep, 'depression');
  const { llm, sent } = standIn({ rewrites: [cands('It eases low mood and depression.', 'It supports a positive mood.', 'It supports a calm, positive mood.')] });
  const log = await addRewrites({ rep, doc, rb, product, channel: 'landing_page', voice, llm, verifyLLMs: { decide: llm }, cardIds: [card.id] });
  const e = log[0];
  assert.equal(e.candidates[0].code_ok, false, 'candidate 1 keeps "depression"');
  assert.equal(e.chosen, 2);
  assert.equal(e.candidates[2].reaudit, undefined, 'candidate 3 is not re-checked once 2 passed');
  const opt = card.options.find((o) => o.rewrite);
  assert.equal(opt.rewrite, 'It supports a positive mood.', 'the wording is the candidate text, unchanged');
  assert.equal(opt.note, undefined, 'softened wording has no source note');
  assert.equal(card.softening_pending, false);
  assert.ok(sent.some((r) => r.system === REWRITE_SYSTEM && r.model === llm.models.rewrite));
  assert.ok(sent.filter((r) => r.system === CLAIM_CHECK_SYSTEM).every((r) => r.model === llm.models.verify));
  // The document is not changed: the wording is an option for the client.
  assert.ok(doc.canonicalText.includes(DEPRESSION));
  assert.doesNotMatch(reportHtml(rep), FORBIDDEN);
});

test('a rewrite answer that fails validation twice more becomes "Needs decision" with no wording', async () => {
  const { rep, voice } = setup();
  const card = cardFor(rep, 'depression');
  const { llm } = standIn({ rewrites: ['not json', { candidates: [] }, cands('Only one.', 'Two.')] });
  const log = await addRewrites({ rep, doc, rb, product, channel: 'landing_page', voice, llm, verifyLLMs: { decide: llm }, cardIds: [card.id] });
  assert.equal(log[0].chosen, null);
  assert.match(log[0].status, /failed validation/);
  assert.ok(card.options.every((o) => !o.rewrite));
  assert.match(card.options.find((o) => 'rewrite_status' in o).rewrite_status, /no wording passed/);
  assert.equal(card.state ?? 'Needs decision', 'Needs decision');
});

test('new-claim check: an added claim or a changed claim type fails; bad quotes are retried, then it fails', async () => {
  const o = DEPRESSION; const c = 'It supports a positive mood and better sleep.';
  let r = await claimCheck(standIn({ claim: restates('better sleep') }).llm, o, c, { kind: 'soften', doc });
  assert.equal(r.ok, false); assert.match(r.said, /new claim: "better sleep"/);
  r = await claimCheck(standIn({ claim: restates(null, 'structure_function', 'comparative') }).llm, MUSCLE, 'Creatine helps build more muscle than whey with every workout.', { kind: 'narrow', doc });
  assert.equal(r.ok, false); assert.match(r.said, /changes the claim type/);
  r = await claimCheck(standIn({ claim: restates() }).llm, o, 'It supports a positive mood.', { kind: 'soften', doc });
  assert.equal(r.ok, true, 'disease -> structure/function is allowed when softening');
  r = await claimCheck(standIn({ claim: restates(null, 'structure_function', 'structure_function') }).llm, MUSCLE, 'Creatine may help build muscle with every workout.', { kind: 'narrow', doc });
  assert.equal(r.ok, true);
  const wrongQuote = () => ({ original_claims: [{ id: 'O1', quote: 'cures cancer', claim_type: 'disease' }], candidate_claims: [] });
  const { llm, sent } = standIn({ claim: [wrongQuote, wrongQuote, wrongQuote] });
  r = await claimCheck(llm, o, 'It supports a positive mood.', { kind: 'soften', doc });
  assert.equal(r.ok, false); assert.equal(r.verified, false);
  assert.equal(sent.length, 3, 'two retries with the error, then no more');
  assert.match(sent[1].user, /failed our check: original quote "cures cancer"/);
});

test('re-audit: a rewritten sentence that is still flagged high is dropped, and the next candidate is tried', async () => {
  const { rep, voice } = setup();
  const card = cardFor(rep, 'depression');
  const { llm } = standIn({ rewrites: [cands('It supports a positive outlook.', 'It supports a positive mood.', 'It supports a calm mood.')], flag: 'positive outlook' });
  const log = await addRewrites({ rep, doc, rb, product, channel: 'landing_page', voice, llm, verifyLLMs: { decide: llm }, cardIds: [card.id] });
  assert.equal(log[0].candidates[0].reaudit.ok, false);
  assert.match(log[0].candidates[0].reaudit.said, /still flagged: FDA-DIS-01 \(high\)/);
  assert.equal(log[0].chosen, 2);
});

test('when no candidate passes, there is no wording and the card keeps its options', async () => {
  const { rep, voice } = setup();
  const card = cardFor(rep, 'depression');
  const before = card.options.map((o) => o.label);
  const { llm } = standIn({ rewrites: [cands('It supports a positive mood.', 'It supports a calm mood.', 'It supports a good mood.')], claim: restates('extra benefit') });
  const log = await addRewrites({ rep, doc, rb, product, channel: 'landing_page', voice, llm, verifyLLMs: { decide: llm }, cardIds: [card.id] });
  assert.equal(log[0].chosen, null);
  assert.match(log[0].status, /no candidate passed/);
  assert.ok(card.options.every((o) => !o.rewrite));
  assert.ok(before.every((l) => card.options.some((o) => o.label === l)), 'no option is removed');
});

test('voice "noticeable" never drops wording: it is shown side by side with the original', async () => {
  const { rep, voice } = setup();
  const card = cardFor(rep, 'depression');
  const { llm } = standIn({ rewrites: [cands('It supports a positive mood.', 'It supports a calm mood.', 'It supports a good mood.')], voice: { noticeable: true, why: 'More formal than the rest.' } });
  await addRewrites({ rep, doc, rb, product, channel: 'landing_page', voice, llm, verifyLLMs: { decide: llm }, cardIds: [card.id] });
  const opt = card.options.find((o) => o.rewrite);
  assert.equal(opt.rewrite, 'It supports a positive mood.');
  assert.deepEqual(Object.keys(opt.side_by_side).sort(), ['after', 'before', 'note']);
  assert.match(reportHtml(rep), /may read as edited/);
});

test('evidence first: a sourced claim gets narrowed wording with the source note, recommended over deleting', async () => {
  const { rep, voice } = setup();
  const card = cardFor(rep, 'build muscle');
  const narrowed = 'Creatine may help trained adults build muscle with workouts.';
  const { llm } = standIn({ rewrites: [cands(narrowed, 'Creatine may help adults build muscle with training.', 'Creatine may help adults build muscle.')], claim: restates(null, 'structure_function', 'structure_function') });
  const cmp = standIn({ claim: restates('extra') });
  const log = await addRewrites({ rep, doc, rb, product, channel: 'landing_page', voice, llm, verifyLLMs: { decide: llm, compare: cmp.llm }, cardIds: [card.id] });
  assert.equal(log[0].chosen, 1);
  // The comparison model ran on the same candidate, and does not decide.
  assert.equal(log[0].candidates[0].claim_check_compare.ok, false);
  const opt = card.options.find((o) => o.rewrite);
  assert.equal(opt.rewrite, narrowed);
  assert.equal(opt.note, NARROW_NOTE);
  assert.equal(opt.recommended, true);
  const rec = card.options.filter((o) => o.recommended);
  assert.equal(rec.length, 1);
  assert.doesNotMatch(rec[0].label, /^(Delete|Remove|Drop)/i);
  assert.match(reportHtml(rep), /Check that your source covers this wording/);
});

test('rewrite few-shot examples are fictional and never test answers or test documents', () => {
  const sets = ['tests/seeded', 'tests/clean', 'tests/holdout', 'tests/holdout-v2', 'tests/holdout-v3', 'tests/holdout-v4'].map((d) => path.join(ROOT, d)).filter((d) => fs.existsSync(d));
  const texts = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(md|json|txt|html)$/.test(e.name)) texts.push(fs.readFileSync(p, 'utf8').toLowerCase()); } };
  sets.forEach(walk);
  const lines = [...FEW_RW.rewrite.flatMap((e) => [e.sentence, e.rewrite, e.source].filter(Boolean)), ...FEW_RW.claim_check.flatMap((e) => [e.original, e.candidate])];
  for (const l of lines) assert.ok(!texts.some((t) => t.includes(l.toLowerCase().slice(0, 40))), `few-shot line appears in the test set: ${l}`);
  assert.ok(lines.every((l) => /Magnesium/.test(l) || !/PeakFuel (Creatine|Omega)/.test(l)));
});

test('pick and plan make no model calls', () => {
  const { rep } = setup();
  const picked = pickTargets([{ id: 'x', report: rep, doc }], 12);
  assert.equal(picked.length, 2);
  const plan = planRewrites(picked);
  assert.ok(plan.typical_usd >= 0 && plan.worst_usd >= plan.typical_usd && plan.calls_typical > 0);
  assert.ok(plan.calls_worst <= plan.cap_calls);
});

const SQUAT = '"I added 40 lbs to my squat in four weeks."';
test('testimonial card: removing is recommended, the other option is a typical-results disclosure from the fix patterns, and no rewrite is an option', async () => {
  const detection = { findings: [f(SQUAT, 'FTC-TEST-01')], claims: [] };
  const fix = fixDocument(doc, detection, { rb, product, date: AT });
  const rep = buildReport({ doc, detection, fix, rb, product, channel: 'landing_page', documentName: 'rewrite.md', requiredTexts, at: AT, run: { run_id: 'test' } });
  const card = cardFor(rep, 'squat');
  assert.deepEqual(card.options.map((o) => o.label), ['Remove the line (remove results-based testimonials)', 'Keep it with a typical-results disclosure: add the generally expected results with evidence', 'Keep as is']);
  assert.equal(card.options.find((o) => o.recommended).label, card.options[0].label);
  assert.equal(card.customer_wording.label, CUSTOMER_WORDING_LABEL);
  const voice = voiceProfile(doc, detection, { product, requiredTexts });
  const { llm } = standIn({ rewrites: [cands('"I added 40 lbs to my squat in four weeks of training."', '"I added 40 lbs to my squat over four weeks."', '"I added 40 lbs to my squat in four weeks of lifting."')], claim: restates(null, 'testimonial', 'testimonial') });
  const log = await addRewrites({ rep, doc, rb, product, channel: 'landing_page', voice, llm, verifyLLMs: { decide: llm }, cardIds: [card.id] });
  assert.ok(log[0].chosen);
  // The wording is shown for the customer's approval only: never an option, and the recommendation is unchanged (even with a source on the page).
  assert.ok(card.options.every((o) => !('rewrite' in o)));
  assert.equal(card.options.find((o) => o.recommended).label, card.options[0].label);
  assert.equal(card.customer_wording.text, log[0].candidates[log[0].chosen - 1].text);
  assert.ok(card.customer_wording.notes.includes(CUSTOMER_NOTE));
  const html = reportHtml(rep);
  assert.match(html, /Suggested wording to send the customer for approval/);
  assert.doesNotMatch(html, FORBIDDEN);
});

test('disease testimonial card: removing is recommended; the alternative is a testimonial about taste, label or routine', () => {
  const detection = { findings: [f(SQUAT, 'FDA-DIS-04')], claims: [] };
  const fix = fixDocument(doc, detection, { rb, product, date: AT });
  const rep = buildReport({ doc, detection, fix, rb, product, channel: 'landing_page', documentName: 'rewrite.md', requiredTexts, at: AT, run: { run_id: 'test' } });
  const card = cardFor(rep, 'squat');
  assert.match(card.options[0].label, /^Remove the line/);
  assert.equal(card.options[0].recommended, true);
  assert.equal(card.options[1].label, 'Replace it with a testimonial about taste, label or routine');
  assert.ok(!card.keep_once);
});

test('the schema sent to Anthropic has minItems at most 1, while our own validation still requires 3 candidates', async () => {
  const { rewriteSchema } = await import('../src/rewrite/prompts.js');
  const sent = providerSchema(rewriteSchema(), [], { maxMinItems: 1 });
  assert.equal(sent.properties.candidates.minItems, 1);
  assert.equal(rewriteSchema().properties.candidates.minItems, 3);
  const { llm } = standIn({ rewrites: [cands('One.', 'Two.'), cands('One.', 'Two.'), cands('One.', 'Two.')] });
  const r = await llm.call('rewrite', { system: REWRITE_SYSTEM, user: 'x', schema: rewriteSchema() });
  assert.equal(r.ok, false, 'two candidates never pass our validation');
});
