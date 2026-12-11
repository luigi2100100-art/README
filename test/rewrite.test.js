// Step 6 model part: rewrite (3 candidates) -> code checks -> new-claim check -> re-audit -> voice check.
// A scripted stand-in model is used; no network, no cost.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './helpers.js';
import { intake, parseDocument } from '../src/index.js';
import { loadRulebook, requiredStatements } from '../src/rulebook.js';
import { createLLM, loadConfig, providerSchema, ANTHROPIC_UNSUPPORTED } from '../src/llm/provider.js';
import { fixDocument } from '../src/fix/index.js';
import { buildReport } from '../src/report/build.js';
import { reportHtml } from '../src/report/html.js';
import { voiceProfile } from '../src/voice/index.js';
import { addRewrites, claimCheck, claimCheckTwice, kindOf, NARROW_NOTE, SOURCE_NARROW_NOTE, ADD_SOURCE_OPTION, REMOVE_OPTION, rewriteTargets, sourceNear, voiceCheckModel } from '../src/rewrite/index.js';
import { candidateChecks, benefitWords, passes, FORBIDDEN, layoutLimit, subjectOf, LAYOUT, perceivedEffectAdded, certaintyDropped } from '../src/rewrite/checks.js';
import { REWRITE_SYSTEM, CLAIM_CHECK_SYSTEM, VOICE_SYSTEM, FEW_RW, voiceSchema, claimExamples, CLAIM_EXAMPLE_SPEC } from '../src/rewrite/prompts.js';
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

In trained adults, creatine with resistance training increased lean muscle mass (Kreider et al., 2017).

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
const restates = (extra = null, type = 'disease', candType = 'structure_function', relation = type === candType ? 'same' : 'weaker_same_area') => (req) => {
  const o = between(req.user, 'original'); const c = between(req.user, 'candidate');
  const claims = [{ quote: c.replace(/[.]$/, ''), claim_type: candType, same_as: 'O1', relation }];
  if (extra) claims.push({ quote: extra, claim_type: 'structure_function', same_as: null, relation: 'new' });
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
  const t = rewriteTargets(rep, doc, product);
  assert.deepEqual(t.map((x) => x.kind).sort(), ['narrow', 'soften'], 'the source names "muscle", so the claim is narrowed, not removed');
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
  assert.equal(run('Creatine helps build muscle.')['not too long'], true, 'shorter is allowed');
  assert.equal(run('Creatine helps everyone build muscle with every single hard workout you do today.')['not too long'], false);
  assert.equal(run('Creatine helps you build muscle with every single workout.')['same person'], false);
  assert.equal(run('Creatine helps 9 in 10 adults build muscle with every workout.')['no new numbers; product-fact and protected numbers kept'], false);
  assert.equal(run('Creatine helps everyone feel great after each gym session.')['benefit kept'], false);
  assert.equal(run('Creatine helps everyone build muscle and ease arthritis pain.')['no new disease or condition words'], false);
  assert.equal(run('Creatine is proven to help adults build muscle with workouts.')['no dramatic words'], false);
  assert.equal(run('Creatine may help adults build muscle (Smith et al., 2020).')['source wording copied exactly'], false);
  assert.equal(run('Creatine may help adults build muscle (Kreider et al., 2017).')['source wording copied exactly'], true, 'a citation copied from the page is allowed');
  assert.equal(run('Approved creatine helps adults build muscle with every workout.')['no forbidden words'], false);
  // Soften: no condition word may be left; a treatment verb is not the benefit.
  const dunit = doc.units.find((u) => u.text.includes('depression'));
  const soft = (c) => Object.fromEntries(candidateChecks({ kind: 'soften', ruleId: 'FDA-DIS-01', original: DEPRESSION, candidate: c, doc, unit: dunit, spans: voice.spans, fp: voice.fingerprint, product, benefit: benefitWords(DEPRESSION) }).map((x) => [x.check, x.ok]));
  assert.equal(soft('It eases symptoms of low mood.')['no disease or condition named'], false);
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
  const narrowed = 'Creatine may help trained adults build muscle with every workout.';
  const { llm } = standIn({ rewrites: [cands(narrowed, 'Creatine may help adults build muscle with training.', 'Creatine may help adults build muscle.')], claim: restates(null, 'structure_function', 'structure_function') });
  const cmp = standIn({ claim: restates('extra') });
  const log = await addRewrites({ rep, doc, rb, product, channel: 'landing_page', voice, llm, verifyLLMs: { decide: llm, compare: cmp.llm }, cardIds: [card.id] });
  assert.equal(log[0].chosen, 1);
  // The comparison model ran on the same candidate, and does not decide.
  assert.equal(log[0].candidates[0].claim_check_compare.ok, false);
  const opt = card.options.find((o) => o.rewrite);
  assert.equal(opt.rewrite, narrowed);
  assert.equal(opt.note, SOURCE_NARROW_NOTE);
  assert.equal(opt.recommended, true);
  const rec = card.options.filter((o) => o.recommended);
  assert.equal(rec.length, 1);
  assert.doesNotMatch(rec[0].label, /^(Delete|Remove|Drop)/i);
  assert.match(reportHtml(rep), /Narrower than your original claim\. Check that your source covers this wording/);
});

test('rewrite few-shot examples are fictional and never test answers or test documents', () => {
  const sets = ['tests/seeded', 'tests/clean', 'tests/holdout', 'tests/holdout-v2', 'tests/holdout-v3', 'tests/holdout-v4'].map((d) => path.join(ROOT, d)).filter((d) => fs.existsSync(d));
  const texts = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(md|json|txt|html)$/.test(e.name)) texts.push(fs.readFileSync(p, 'utf8').toLowerCase()); } };
  sets.forEach(walk);
  const lines = [...FEW_RW.rewrite.flatMap((e) => [e.sentence, e.rewrite, e.source].filter(Boolean))];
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
test('testimonial and before/after cards: removal recommended, disclosure where the rule offers it, and no rewrite at all (no model call, no wording box)', async () => {
  for (const [rule, second] of [['FTC-TEST-01', 'Keep it with a typical-results disclosure: add the generally expected results with evidence'], ['FTC-BA-01', 'Keep it with a typical-results disclosure: substantiate typical results and show them clearly'], ['FDA-DIS-04', 'Replace it with a testimonial about taste, label or routine']]) {
    const detection = { findings: [f(SQUAT, rule)], claims: [] };
    const fix = fixDocument(doc, detection, { rb, product, date: AT });
    const rep = buildReport({ doc, detection, fix, rb, product, channel: 'landing_page', documentName: 'rewrite.md', requiredTexts, at: AT, run: { run_id: 'test' } });
    const card = cardFor(rep, 'squat');
    assert.equal(kindOf(rule), null);
    assert.match(card.options[0].label, /^Remove the line/);
    assert.equal(card.options[0].recommended, true);
    assert.equal(card.options[1].label, second);
    assert.equal(card.options[2].label, 'Keep as is');
    assert.equal(rewriteTargets(rep, doc).length, 0);
    const voice = voiceProfile(doc, detection, { product, requiredTexts });
    const { llm, sent } = standIn();
    const log = await addRewrites({ rep, doc, rb, product, channel: 'landing_page', voice, llm, verifyLLMs: { decide: llm } });
    assert.equal(log.length, 0); assert.equal(sent.length, 0, 'no model call');
    assert.ok(!('customer_wording' in card));
    const html = reportHtml(rep);
    assert.doesNotMatch(html, /Suggested wording to send the customer/);
    assert.doesNotMatch(html, FORBIDDEN);
  }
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

test('length: an upper limit only (20% or 3 words longer); shorter is fine down to 3 words with the subject kept; short places use the layout or channel limit', () => {
  const { voice } = setup();
  const unit = doc.units.find((u) => u.text.includes('depression'));
  const chk = (original, candidate, opts = {}) => candidateChecks({ kind: 'soften', ruleId: 'FDA-DIS-01', original, candidate, doc, unit, spans: [], fp: voice.fingerprint, product, ...opts });
  const len = (o, c, opts) => chk(o, c, opts).find((x) => /^not too long|^fits the layout/.test(x.check));
  const floor = (o, c, opts) => chk(o, c, opts).find((x) => x.check === 'at least 3 words, product and subject kept');
  assert.equal(len('People with dry eye.', 'People who want to support normal, healthy eyes.').ok, false, '4 -> 8 words is more than 3 longer');
  assert.equal(len('People with dry eye.', 'People who want to support normal eyes.').ok, true, '4 -> 7 words');
  const long = 'EPA and DHA are scientifically shown to reduce a woman\'s risk for heart disease in midlife.';
  assert.equal(len(long, 'EPA and DHA support your heart health.').ok, true, 'much shorter is allowed');
  assert.equal(floor(long, 'EPA and DHA support your heart health.').ok, true);
  assert.equal(floor('People with dry eye.', 'Healthy eyes.').ok, false, 'fewer than 3 words');
  assert.equal(floor('People with dry eye.', 'Anyone wanting healthy eyes.').ok, false, 'subject dropped');
  // 30-word line: 20% (6 words) is larger than 3.
  const w30 = Array.from({ length: 30 }, (_, k) => `w${k}`).join(' ') + '.';
  assert.equal(len(w30, w30.replace('.', ' a b c d e f.')).ok, true);
  assert.equal(len(w30, w30.replace('.', ' a b c d e f g.')).ok, false);
  // Heading: the smaller of 60 characters or 1.5 times the original heading; no word floor in short places.
  const h = len('Ends joint pain for good', 'Supports joint comfort daily', { element: 'heading' });
  assert.equal(h.check, 'fits the layout or channel limit'); assert.equal(h.ok, true); assert.match(h.said, /limit 36/);
  assert.equal(len('Ends joint pain for good', 'Supports normal joint function each day', { element: 'heading' }).ok, false, '39 characters, limit 36');
  assert.equal(floor('Shop the range now', 'Shop now', { element: 'button' }).ok, true);
  const longHead = 'A heading that is already fifty characters long ok';
  assert.match(len(longHead, longHead, { element: 'heading' }).said, /limit 60/, '1.5 x 50 = 75, so 60 applies');
  assert.equal(layoutLimit('landing_page', 'button', 'Buy'), 25, 'other elements keep their own limit');
  // Ad channels: only a verified channel limit is applied (Google); unverified figures (Meta, TikTok) are not used.
  assert.equal(layoutLimit('ad_google', 'heading'), 30);
  assert.equal(layoutLimit('ad_google', 'body'), 90);
  assert.match(LAYOUT.channels.ad_meta.status, /unverified/);
  assert.match(LAYOUT.channels.ad_tiktok.status, /unverified/);
  assert.equal(layoutLimit('ad_meta', 'body'), null, 'Meta 125 is unverified: no limit');
  assert.equal(layoutLimit('ad_tiktok', 'body'), null, 'TikTok 100 is unverified: no limit');
  assert.equal(layoutLimit('landing_page', 'body'), null);
});

test('no invented limits: an Instagram post caption or an email subject line gets no character limit and keeps the word rule', () => {
  const { voice } = setup();
  const unit = doc.units.find((u) => u.text.includes('depression'));
  const len = (o, c, opts) => candidateChecks({ kind: 'soften', ruleId: 'FDA-DIS-01', original: o, candidate: c, doc, unit, spans: [], fp: voice.fingerprint, product, ...opts }).find((x) => /^not too long|^fits the layout/.test(x.check));
  const twelve = 'Our daily omega-3 helps keep your heart strong through every busy week.';
  for (const channel of ['ad_meta', 'social_post', 'email']) {
    const ok = len(twelve, 'Our daily omega-3 helps support normal heart function through every busy week.', { channel });
    assert.equal(ok.check, 'not too long', channel); assert.equal(ok.ok, true, channel);
    const tooLong = len(twelve, twelve.replace('.', ' with extra words that go well past the word rule.'), { channel });
    assert.equal(tooLong.check, 'not too long', channel); assert.equal(tooLong.ok, false, channel);
  }
  // The caption element (125) is for image captions (a Word "Caption" paragraph), not post captions.
  assert.equal(layoutLimit('ad_meta', 'caption'), 125);
  assert.equal(layoutLimit('email', 'body'), null, 'a subject line is a body line: no limit');
});

test('disease-claim cards: no benefit check; no disease or condition named (word list or medical word ending), product and subject kept', () => {
  const { voice } = setup();
  const unit = doc.units.find((u) => u.text.includes('depression'));
  const run = (original, candidate, ruleId = 'FDA-DIS-06') => Object.fromEntries(candidateChecks({ kind: 'soften', ruleId, original, candidate, doc, unit, spans: [], fp: voice.fingerprint, product, benefit: benefitWords(original) }).map((c) => [c.check, c.ok]));
  const o = 'PeakFuel Creatine reverses sarcopenia, the muscle loss that comes with age.';
  const k = 'at least 3 words, product and subject kept';
  let r = run(o, 'PeakFuel Creatine supports your muscle function as you age.');
  assert.equal(r['benefit kept'], null); assert.equal(r[k], true); assert.equal(r['no disease or condition named'], true);
  assert.equal(run(o, 'PeakFuel Creatine supports muscle as you age, even with sarcopenia.')['no disease or condition named'], false, 'medical word ending (-penia)');
  assert.equal(run(o, 'PeakFuel Creatine helps with arthritis and muscle as you age.')['no disease or condition named'], false, 'word list');
  assert.equal(run(o, 'This creatine supports your muscle function as you age.')[k], false, 'product name dropped');
  assert.equal(run('People with dry eye.', 'Anyone who wants comfortable eyes.')[k], false, 'subject dropped');
  assert.equal(run('People with dry eye.', 'People who want comfortable eyes.')[k], true);
  assert.equal(subjectOf('- Eases symptoms of depression.'), null, 'a bullet that starts with its verb has an implied subject');
  assert.equal(subjectOf('Ends joint pain for good'), null);
  // Substantiation cards without a source keep the benefit check.
  const narrow = Object.fromEntries(candidateChecks({ kind: 'narrow', ruleId: 'FTC-SUB-03', original: MUSCLE, candidate: 'Creatine helps everyone feel great after each gym session.', doc, unit, spans: [], fp: voice.fingerprint, product, benefit: benefitWords(MUSCLE, { exclude: [product.product_name] }) }).map((c) => [c.check, c.ok]));
  assert.equal(narrow['benefit kept'], false);
});

test('disease and overclaim cards: no dramatic pattern at all, even one already in the original; hedge cards: none new', () => {
  const { voice } = setup();
  const unit = doc.units.find((u) => u.text.includes('depression'));
  const dram = (kind, original, candidate) => candidateChecks({ kind, ruleId: kind === 'soften' ? 'FDA-DIS-02' : kind === 'narrow' ? 'FTC-SUB-01' : 'FTC-QUAL-01', original, candidate, doc, unit, spans: [], fp: voice.fingerprint, product })
    .find((x) => /dramatic/.test(x.check));
  assert.equal(dram('soften', 'Ends joint pain for good', 'Supports joint comfort for good').ok, false, '"for good" kept from the original');
  assert.equal(dram('narrow', 'Double your strength in 30 days.', 'You may build your strength in 30 days.').ok, false, 'time limit kept from the original');
  assert.equal(dram('narrow', 'Scientifically proven to boost mood by 55%.', 'Scientifically proven to support your mood.').ok, false, '"proven"');
  assert.equal(dram('narrow', 'Boosts mood by 55%.', 'Supports mood by 55%.').ok, false, 'percentage');
  assert.equal(dram('narrow', 'Double your strength.', 'Get 2x the strength.').ok, false, 'multiplier');
  assert.equal(dram('soften', 'Ends joint pain for good', 'Supports joint comfort').ok, true);
  assert.equal(dram('soften', 'Ends joint pain.', 'Supports joint comfort').check, 'no dramatic words');
  const hedge = dram('limits', 'Results in 30 days may vary.', 'In one small study, results in 30 days varied.');
  assert.equal(hedge.check, 'no new dramatic words'); assert.equal(hedge.ok, true);
});

test('numbers: product-fact and protected numbers are kept; a number in the flagged claim may be dropped; no new numbers', () => {
  const { voice } = setup();
  const md = `# PeakFuel Creatine\n\nTake 5 g of PeakFuel Creatine to lower depression by 55% (Kreider et al., 2017).\n`;
  const d = parseDocument(intake({ name: 'num.md', bytes: Buffer.from(md) }));
  const u = d.units.find((x) => x.text.includes('55%'));
  const spans = voiceProfile(d, { findings: [] }, { product, requiredTexts }).spans;
  const o = u.text.trim();
  const num = (c) => candidateChecks({ kind: 'soften', ruleId: 'FDA-DIS-01', original: o, candidate: c, doc: d, unit: u, spans, fp: voice.fingerprint, product })
    .find((x) => x.check === 'no new numbers; product-fact and protected numbers kept');
  const kept = num('Take 5 g of PeakFuel Creatine to support a positive mood (Kreider et al., 2017).');
  assert.equal(kept.ok, true, kept.said); assert.match(kept.said, /drops 55% from the claim \(allowed\)/);
  assert.equal(num('Take PeakFuel Creatine to support a positive mood (Kreider et al., 2017).').ok, false, 'the product-fact dose 5 g is kept');
  assert.equal(num('Take 5 g of PeakFuel Creatine to support a positive mood in 30 days (Kreider et al., 2017).').ok, false, 'no new numbers');
  assert.equal(num('Take 5 g of PeakFuel Creatine to support a positive mood (Kreider et al.).').ok, false, 'the citation year is protected');
});

test('substantiation card with a source: up to 2x longer when every added word is from the source; "uses words from the source" replaces "benefit kept"', () => {
  const { voice } = setup();
  const unit = doc.units.find((u) => u.text.includes('build muscle'));
  const src = 'In trained adults, creatine with resistance training increased lean mass (Kreider et al., 2017).';
  const run = (c) => Object.fromEntries(candidateChecks({ kind: 'narrow', ruleId: 'FTC-SUB-03', source: src, original: MUSCLE, candidate: c, doc, unit, spans: [], fp: voice.fingerprint, product, benefit: benefitWords(MUSCLE) }).map((x) => [x.check, x]));
  const a = run('Creatine with resistance training may help trained adults increase lean mass with every workout.');
  assert.equal(a['uses words from the source'].ok, true, a['uses words from the source'].said);
  assert.equal(a['not too long'].ok, true, a['not too long'].said); assert.match(a['not too long'].said, /2x/);
  assert.ok(!('benefit kept' in a));
  const b = run('Creatine with resistance training may help trained adults build bigger stronger muscle with every workout.');
  assert.equal(b['uses words from the source'].ok, false); assert.match(b['uses words from the source'].said, /bigger/);
  assert.equal(b['not too long'].ok, false, 'not every added word is from the source: the normal upper limit applies');
});

test('when the source names none of the claim\'s benefit words, the claim is removed, not hedged; the card says so and offers keep as is with a source that covers it', async () => {
  const md = `# PeakFuel Creatine\n\n## Evidence\n\nCreatine supports phosphocreatine stores during heavy anaerobic exercise (Kreider et al., 2017).\n\nIt may help you build muscle.\n`;
  const d = parseDocument(intake({ name: 'cov.md', bytes: Buffer.from(md) }));
  const quote = 'It may help you build muscle.';
  const off = d.canonicalText.indexOf(quote);
  const u = d.units.find((x) => off >= x.offset && off < x.offset + x.text.length);
  const fnd = { id: 'F1', citation_id: 'FTC-SUB-03', category: rb.ruleById['FTC-SUB-03'].category, severity: 'high', state: 'shown', confidence: 0.9, offset: off, length: quote.length, unit_ids: [u.id], location: u.location, evidence_quote: quote, why: 'test', document_level: false };
  const detection = { findings: [fnd], claims: [] };
  const fix = fixDocument(d, detection, { rb, product, date: AT });
  const rep = buildReport({ doc: d, detection, fix, rb, product, channel: 'landing_page', documentName: 'cov.md', requiredTexts, at: AT, run: { run_id: 'test' } });
  const voice = voiceProfile(d, detection, { product, requiredTexts });
  const { llm } = standIn({ rewrites: [cands('No.', 'No.', 'No.')] });
  await addRewrites({ rep, doc: d, rb, product, channel: 'landing_page', voice, llm, verifyLLMs: { decide: llm }, cardIds: [rep.decisions[0].id] });
  const card = rep.decisions[0];
  assert.equal(card.rewrite.kind, 'remove');
  assert.match(card.no_source_support.note, /do not name "build", "muscle"/);
  assert.match(card.no_source_support.note, /A hedged version is not offered/);
  const labels = card.options.map((o) => o.label);
  assert.equal(labels[labels.length - 3], REMOVE_OPTION);
  assert.equal(labels[labels.length - 2], ADD_SOURCE_OPTION);
  assert.equal(labels[labels.length - 1], 'Keep as is');
  assert.equal(card.options.find((o) => o.label === REMOVE_OPTION).rewrite, null, '"No." fails the checks: no wording');
  assert.ok(!card.options.some((o) => typeof o.rewrite === 'string'), 'no hedged wording on any option');
  assert.match(reportHtml(rep), /A hedged version is not offered/);
});

test('new-claim check: examples come from the rule files; same area weaker passes; different area, population, timing or outcome fails', async () => {
  const ex = claimExamples(rb);
  assert.equal(ex.length, CLAIM_EXAMPLE_SPEC.length);
  for (const e of CLAIM_EXAMPLE_SPEC) {
    for (const [id, which, k] of [e.from, e.to]) assert.ok(rb.ruleById[id][which === 'violating' ? 'violating_examples' : 'compliant_examples'][k], `${id} ${which} ${k}`);
  }
  assert.deepEqual(ex.map((e) => e.relation).sort(), ['different_area', 'different_outcome', 'different_population', 'different_timing', 'weaker_same_area']);
  assert.ok(ex.every((e) => !/\*|\(only|\(if/.test(e.original + e.candidate)), 'editor notes are stripped');
  const o = 'EPA and DHA help prevent heart disease.'; const c = 'EPA and DHA help support your heart health.';
  for (const [relation, ok] of [['same', true], ['weaker_same_area', true], ['different_area', false], ['different_population', false], ['different_timing', false], ['different_outcome', false], ['new', false]]) {
    const r = await claimCheck(standIn({ claim: restates(null, 'disease', 'structure_function', relation) }).llm, o, c, { kind: 'soften', doc, rb });
    assert.equal(r.ok, ok, relation);
  }
  const s2 = standIn();
  await claimCheck(s2.llm, o, c, { kind: 'soften', doc, rb });
  assert.match(s2.sent[0].user, /Examples \(from our rule files\)/);
  assert.match(s2.sent[0].user, /Lowers your risk of heart disease\./);
  // On a substantiation card, a group taken word for word from the source is the narrowing asked for.
  const src = 'In trained adults, creatine with resistance training increased lean mass (Kreider et al., 2017).';
  const r1 = await claimCheck(standIn({ claim: restates(null, 'structure_function', 'structure_function', 'different_population') }).llm, MUSCLE, 'Creatine may help trained adults build muscle with every workout.', { kind: 'narrow', doc, rb, source: src });
  assert.equal(r1.ok, true, r1.said);
  const r2 = await claimCheck(standIn({ claim: restates(null, 'structure_function', 'structure_function', 'different_population') }).llm, MUSCLE, 'Creatine may help older women build muscle with every workout.', { kind: 'narrow', doc, rb, source: src });
  assert.equal(r2.ok, false, 'a group not in the source');
});

test('new-claim check runs twice on the deciding model and passes only when both runs pass; disagreement is recorded', async () => {
  const o = 'EPA and DHA help prevent heart disease.'; const c = 'EPA and DHA help support your heart health.';
  const both = standIn();
  const a = await claimCheckTwice(both.llm, o, c, { kind: 'soften', doc, rb });
  assert.equal(a.ok, true); assert.equal(a.agree, true); assert.equal(both.sent.length, 2);
  const split = standIn({ claim: [restates(), restates('your heart health')] });
  const b = await claimCheckTwice(split.llm, o, c, { kind: 'soften', doc, rb });
  assert.equal(b.ok, false); assert.equal(b.agree, false); assert.match(b.said, /the two runs disagree/);
  assert.equal(b.runs.length, 2);
});

test('voice check: the explanation has no length limit in the copy sent to Claude, and a long explanation passes our validation', async () => {
  const sentSchema = providerSchema(voiceSchema(), ANTHROPIC_UNSUPPORTED, { maxMinItems: 1 });
  assert.equal(sentSchema.properties.why.maxLength, undefined);
  const long = 'The edited sentence is shorter and plainer than the rest of the paragraph. '.repeat(8);
  const { llm } = standIn({ voice: { noticeable: false, why: long } });
  const unit = doc.units.find((u) => u.text.includes('depression'));
  const v = await voiceCheckModel(llm, { doc, unit, text: 'It supports a positive mood.' });
  assert.equal(v.ok, true);
  assert.ok(v.said.length < 340, 'the report shows a short version');
  assert.equal(v.why_full, long, 'the log keeps it whole');
});

test('source text: whole cited sentences with their group and conditions; a bare citation is not a source sentence', () => {
  const md = `# PeakFuel Creatine

## Who it suits

Kreider et al. (2017) and Forbes et al. (2022) report that vegetarians tend to have lower baseline muscle creatine stores and may be more responsive to supplementation.

## Notes

One.

Two.

Three.

Four.

## Evidence

According to the International Society of Sports Nutrition position stand (Kreider et al., 2017), creatine supports phosphocreatine stores during heavy anaerobic exercise.

International Society of Sports Nutrition position stand (Kreider et al., 2017)

It may help you build muscle.
`;
  const d = parseDocument(intake({ name: 'src.md', bytes: Buffer.from(md) }));
  const u = d.units.find((x) => x.text.includes('build muscle'));
  const s = sourceNear(d, u, 'It may help you build muscle.');
  assert.ok(s.near);
  assert.match(s.text, /vegetarians tend to have lower baseline muscle creatine stores and may be more responsive to supplementation\./, 'far away, but shares "muscle": included whole');
  assert.match(s.text, /during heavy anaerobic exercise\./, 'near: included whole');
  assert.doesNotMatch(s.text, /^International Society of Sports Nutrition position stand \(Kreider et al\., 2017\)$/m, 'a bare citation is left out');
});

test('citations are protected text: a rewrite can never change or drop the citation in its line', () => {
  const { voice } = setup();
  const md = `# PeakFuel Creatine

## Evidence

International Society of Sports Nutrition position stand (Kreider et al., 2017) It may help you build muscle.
`;
  const d = parseDocument(intake({ name: 'cite.md', bytes: Buffer.from(md) }));
  const u = d.units.find((x) => x.text.includes('build muscle'));
  const o = u.text.trim();
  const check = (c) => candidateChecks({ kind: 'narrow', ruleId: 'FTC-SUB-03', original: o, candidate: c, doc: d, unit: u, spans: [], fp: voice.fingerprint, product })
    .find((x) => x.check === 'protected text unchanged');
  assert.equal(check('International Society of Sports Nutrition position stand (Kreider et al., 2017) It may support muscle strength in trained adults.').ok, true);
  for (const bad of [
    'International Society of Sports Nutrition position stand (Kreider, 2017) It may help you build muscle in trained adults.',
    'International Society of Sports Nutrition position stand (Kreider et al., 2018) It may help you build muscle in trained adults.',
    'Sports Nutrition position stand (Kreider et al., 2017) It may help you build muscle in trained adults.',
    'International Society of Sports Nutrition guidance (Kreider et al., 2017) It may help you build muscle in trained adults.',
    'It may help you build muscle in trained adults.',
  ]) assert.equal(check(bad).ok, false, bad);
  assert.match(check('It may help you build muscle.').said, /"\(Kreider et al\., 2017\)"/);
});

test('rewrite prompt: the new general rules are sent for the right cards and share no wording with the test set', async () => {
  const { rewriteUser, cardRules, CARD_RULES } = await import('../src/rewrite/prompts.js');
  const rule = { id: 'X', title: 't', rule_summary: 's', compliant_examples: [], fix_patterns: [] };
  const style = { person: 'you', contractions: 'x', banned: [] };
  const u = (kind, source) => rewriteUser({ kind, rule, sentence: 'S.', paragraph: 'P.', heading: '', source, protectedTexts: [], style });
  assert.match(u('soften', null), /No dramatic wording/);
  assert.match(u('narrow', null), /No dramatic wording/);
  assert.doesNotMatch(u('narrow', null), /only words from the source sentences/);
  assert.match(u('narrow', 'A source (Lee et al., 2021).'), /only words from the source sentences shown/);
  assert.match(u('narrow', 'A source (Lee et al., 2021).'), /Copy any citation exactly/);
  assert.doesNotMatch(u('limits', null), /Rules for this card/);
  assert.deepEqual(cardRules('limits', 'x'), []);
  assert.match(REWRITE_SYSTEM, /never fewer than 3 words/);
  assert.match(REWRITE_SYSTEM, /keep the subject of the sentence/);
  assert.match(REWRITE_SYSTEM, /add no new number/);
  assert.doesNotMatch(REWRITE_SYSTEM, /keep every number|within 20% of the original length/);
  // No four-word run of the new prompt text appears in a test document or answer key.
  const texts = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(md|json|txt|html)$/.test(e.name)) texts.push(fs.readFileSync(p, 'utf8').toLowerCase().replace(/\s+/g, ' ')); } };
  for (const d of ['tests/seeded', 'tests/clean', 'tests/format', 'tests/holdout', 'tests/holdout-v2', 'tests/holdout-v3', 'tests/holdout-v4']) if (fs.existsSync(path.join(ROOT, d))) walk(path.join(ROOT, d));
  assert.ok(texts.length > 20, 'test-set text was read');
  const added = [...Object.values(CARD_RULES), REWRITE_SYSTEM.split('\n')[2], REWRITE_SYSTEM.split('\n')[3]].join(' ').toLowerCase();
  const words = added.match(/[a-z0-9%']+/g);
  for (let k = 0; k + 4 <= words.length; k++) {
    const run = words.slice(k, k + 4).join(' ');
    assert.ok(!texts.some((t) => t.includes(run)), `"${run}" appears in the test set`);
  }
});

test('subject check: only a pronoun, a people word or the product, brand or ingredient name opens as a subject; command words are not subjects', async () => {
  const { subjectOf } = await import('../src/rewrite/checks.js');
  const omega = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/products/omega3.json'), 'utf8'));
  assert.equal(subjectOf('Double your strength.', product), null);
  assert.equal(subjectOf('Get well soon.', product), null);
  assert.equal(subjectOf('Supports joint comfort.', product), null);
  assert.equal(subjectOf('It may help.', product), 'it');
  assert.equal(subjectOf('People with tired legs.', product), 'people');
  assert.equal(subjectOf('Everyone loves it.', product), 'everyone');
  assert.equal(subjectOf('PeakFuel Creatine supports muscle.', product), 'peakfuel');
  assert.equal(subjectOf('Creatine supports muscle.', product), 'creatine', 'ingredient name');
  assert.equal(subjectOf('EPA and DHA support the heart.', omega), 'epa');
  const { voice } = setup();
  const unit = doc.units.find((u) => u.text.includes('depression'));
  const k = 'at least 3 words, product and subject kept';
  const r = candidateChecks({ kind: 'narrow', ruleId: 'FTC-SUB-01', original: 'Double your strength fast.', candidate: 'Build your strength with training.', doc, unit, spans: [], fp: voice.fingerprint, product }).find((x) => x.check === k);
  assert.equal(r.ok, true, r.said); assert.match(r.said, /no subject check/);
});

test('list markers are never part of a rewrite: stripped before the prompt and checks, re-attached exactly when shown', async () => {
  const md = `# PeakFuel Creatine\n\n## Benefits\n\n- It eases symptoms of depression.\n- Take one scoop with food.\n`;
  const d = parseDocument(intake({ name: 'list.md', bytes: Buffer.from(md) }));
  const quote = 'It eases symptoms of depression.';
  const off = d.canonicalText.indexOf(quote);
  const u = d.units.find((x) => off >= x.offset && off < x.offset + x.text.length);
  const fnd = { id: 'F1', citation_id: 'FDA-DIS-01', category: rb.ruleById['FDA-DIS-01'].category, severity: 'high', state: 'shown', confidence: 0.9, offset: off, length: quote.length, unit_ids: [u.id], location: u.location, evidence_quote: quote, why: 'test', document_level: false };
  const detection = { findings: [fnd], claims: [] };
  const fix = fixDocument(d, detection, { rb, product, date: AT });
  const rep = buildReport({ doc: d, detection, fix, rb, product, channel: 'landing_page', documentName: 'list.md', requiredTexts, at: AT, run: { run_id: 'test' } });
  const voice = voiceProfile(d, detection, { product, requiredTexts });
  const { llm, sent } = standIn({ rewrites: [cands('- It supports a positive mood.', 'It supports a calm mood.', 'It supports a good mood.')] });
  const log = await addRewrites({ rep, doc: d, rb, product, channel: 'landing_page', voice, llm, verifyLLMs: { decide: llm }, cardIds: [rep.decisions[0].id] });
  const e = log[0];
  // Whether the parser keeps the marker in the sentence or not, the prompt and the checks never see it.
  const rewritePrompt = sent.find((r) => r.system === REWRITE_SYSTEM).user;
  assert.match(rewritePrompt, /<sentence>\nIt eases symptoms of depression\.\n<\/sentence>/);
  assert.equal(e.original, 'It eases symptoms of depression.');
  assert.equal(e.candidates[0].text, 'It supports a positive mood.', 'a marker the model adds is dropped');
  assert.ok(sent.filter((r) => r.system === CLAIM_CHECK_SYSTEM).every((r) => !/<(original|candidate)>\n- /.test(r.user)));
  // Shown (and applied) with the line's own marker, exactly.
  const opt = rep.decisions[0].options.find((o) => o.rewrite);
  assert.equal(opt.rewrite, `${e.marker}It supports a positive mood.`);
  // A sentence with a marker in its own text: the helper strips and re-attaches it exactly.
  const { splitMarker } = await import('../src/rewrite/checks.js');
  for (const [t, m] of [['- Eases symptoms.', '- '], ['• Eases symptoms.', '• '], ['1. Eases symptoms.', '1. '], ['12) Eases symptoms.', '12) '], ['Eases symptoms.', ''], ['-5 g daily.', '']]) {
    const x = splitMarker(t); assert.equal(x.marker, m, t); assert.equal(x.marker + x.body, t);
  }
});

test('a candidate that promises the customer will feel, notice or see an effect makes a new claim (code check, no model call)', async () => {
  const o = 'It helps lower depression.';
  for (const c of ['Supports a healthy mood you can feel.', "You'll notice a calmer mood.", "You'll see a healthier mood.", 'Feel the difference in your mood.']) {
    const s = standIn();
    const r = await claimCheck(s.llm, o, c, { kind: 'soften', doc, rb });
    assert.equal(r.ok, false, c); assert.match(r.said, /feel or notice an effect/);
    assert.equal(s.sent.length, 0, 'decided in code');
  }
  // Already in the original: not new.
  assert.equal(perceivedEffectAdded('You can feel it working on your joints.', 'You can feel it supporting your joints.'), null);
  assert.match(REWRITE_SYSTEM, /do not promise that the customer will feel, notice or see an effect/);
  assert.match(CLAIM_CHECK_SYSTEM, /feel, notice or see an effect/);
});

test('dropping proof or certainty words is weaker, not a change of claim type', async () => {
  const o = 'PeakFuel Omega-3 is clinically shown to help with memory problems.';
  const c = 'PeakFuel Omega-3 helps support normal memory function.';
  const r = await claimCheck(standIn({ claim: restates(null, 'scientific_support', 'structure_function', 'weaker_same_area') }).llm, o, c, { kind: 'soften', doc, rb });
  assert.equal(r.ok, true, r.said);
  // Keeping the proof words while changing the type is still a type change.
  const kept = 'PeakFuel Omega-3 is clinically shown to support normal memory function.';
  const r2 = await claimCheck(standIn({ claim: restates(null, 'scientific_support', 'structure_function', 'weaker_same_area') }).llm, o, kept, { kind: 'soften', doc, rb });
  assert.equal(r2.ok, false); assert.match(r2.said, /changes the claim type/);
  // Dropping the proof words does not excuse a different outcome.
  const r3 = await claimCheck(standIn({ claim: restates(null, 'scientific_support', 'structure_function', 'different_outcome') }).llm, o, c, { kind: 'soften', doc, rb });
  assert.equal(r3.ok, false);
  for (const w of ['Scientifically proven to lower it.', 'Guaranteed to work.', 'Clinically shown to help.']) assert.equal(certaintyDropped(w, 'Supports it.'), true, w);
  assert.match(CLAIM_CHECK_SYSTEM, /makes the claim weaker, not different/);
});

// ---- Owner fixes 2026-12-11 (fresh-set review): no rewrite on repetition cards; nothing about the evidence
// unless copied from a source sentence; the exact length limit stated in the prompt. No model calls.

test('fix 2: a repetition card gets no rewrite; "keep once" is recommended and says which line stays', async () => {
  const { isRepetitionCard } = await import('../src/rewrite/index.js');
  // The muscle claim repeated by the code repetition check on one line, plus a second shown finding on the same line.
  const rep0 = (() => {
    const g = { ...f(MUSCLE, 'PAT-08'), pass: 'code-repeat', model: 'code', claim_group: 'rep:1', confidence: 1 };
    const detection = { findings: [g, f(MUSCLE, 'FTC-SUB-03')], claims: [] };
    const fix = fixDocument(doc, detection, { rb, product, date: AT });
    return buildReport({ doc, detection, fix, rb, product, channel: 'landing_page', documentName: 'rewrite.md', requiredTexts, at: AT, run: { run_id: 'test' } });
  })();
  const card = cardFor(rep0, 'build muscle');
  assert.equal(card.repetition, true);
  assert.ok(isRepetitionCard(card));
  assert.ok(!rewriteTargets(rep0, doc).some((t) => t.card === card || t.card?.id === card.id), 'no rewrite target for the repetition card');
  const voice = voiceProfile(doc, { findings: [], claims: [] }, { product, requiredTexts });
  const { llm, sent } = standIn({ rewrites: [cands('It may ease low mood.', 'It may ease low mood.', 'It may ease low mood.')] });
  await addRewrites({ rep: rep0, doc, rb, product, channel: 'landing_page', voice, llm, verifyLLMs: { decide: llm } });
  assert.ok(!sent.some((r) => r.system === REWRITE_SYSTEM && r.user.includes('build muscle')), 'no rewrite call for the repeated claim');
  assert.ok(!('customer_wording' in card) || !card.customer_wording);
  // A plain card (no repetition) still gets a rewrite target.
  assert.ok(!isRepetitionCard({ rule_ids: ['FTC-SUB-03'], keep_once: { stays: {} } }), 'two lines of one claim alone is not a repetition card');
});

test('fix 3: a rewrite may not say anything about the evidence unless the words are copied from a source sentence', async () => {
  const { evidenceWordsAdded } = await import('../src/rewrite/checks.js');
  const o = 'Taking it with a meal may improve tolerability.';
  assert.deepEqual(evidenceWordsAdded(o, 'Taking it with a meal is not shown to improve tolerability.'), ['shown']);
  assert.deepEqual(evidenceWordsAdded(o, 'Some people prefer taking it with a meal.'), []);
  assert.deepEqual(evidenceWordsAdded(o, 'Larger studies have not confirmed it.'), ['studies', 'confirmed']);
  assert.deepEqual(evidenceWordsAdded(o, 'Larger studies have not confirmed it.', 'Two larger studies have not confirmed the effect (Lee, 2020).'), [], 'copied from the source sentence');
  assert.deepEqual(evidenceWordsAdded('Clinically studied creatine.', 'Clinically studied creatine for training.'), [], 'already in the original');
  const { voice } = setup();
  const unit = doc.units.find((u) => u.text.includes('build muscle'));
  const chk = (candidate, source = null) => candidateChecks({ kind: 'limits', ruleId: 'FTC-QUAL-01', original: MUSCLE, candidate, doc, unit, spans: [], fp: voice.fingerprint, product, source }).find((x) => x.check === 'says nothing about the evidence');
  const bad = chk('Creatine is not proven to help everyone build muscle with every workout.');
  assert.equal(bad.ok, false); assert.match(bad.said, /"proven"/);
  assert.equal(chk('Creatine may help some adults build muscle with training.').ok, true);
  assert.match(REWRITE_SYSTEM, /Say nothing about the evidence/);
  assert.match(REWRITE_SYSTEM, /unless those words are copied from the source text/);
});

test('fix 4: the rewrite prompt states the exact limit the checks apply (words on a page, characters in a short place)', async () => {
  const { lengthRule, lengthText } = await import('../src/rewrite/checks.js');
  const eight = 'Creatine helps everyone build muscle with every workout.';
  assert.deepEqual(lengthRule({ original: eight }), { type: 'words', min: 3, max: 11, max_from_source: 11 });
  assert.equal(lengthText(lengthRule({ original: eight })), 'at most 11 words and at least 3 words');
  assert.equal(lengthText(lengthRule({ original: eight, kind: 'narrow', source: 'A source (Lee, 2020).' })), 'at most 11 words and at least 3 words (up to 16 words if every added word comes from the source sentences)');
  const lim = layoutLimit('ad_google', 'heading', 'Build muscle fast');
  assert.ok(Number.isInteger(lim));
  assert.equal(lengthText(lengthRule({ channel: 'ad_google', element: 'heading', original: 'Build muscle fast' })), `at most ${lim} characters, counting spaces and punctuation`);
  assert.equal(lengthRule({ channel: 'ad_meta', original: eight }).type, 'words', 'no invented limit for Meta');
  // The check uses the same numbers: 11 words pass, 12 fail.
  const { voice } = setup();
  const unit = doc.units.find((u) => u.text.includes('build muscle'));
  const len = (c) => candidateChecks({ kind: 'limits', ruleId: 'FTC-QUAL-01', original: eight, candidate: c, doc, unit, spans: [], fp: voice.fingerprint, product }).find((x) => x.check === 'not too long');
  assert.equal(len('Creatine may help some adults build muscle with regular resistance training.').ok, true);
  assert.equal(len('Creatine may help some adults build muscle with regular resistance training sessions.').ok, false);
  // The prompt sent to the rewrite model carries the line.
  const { rep } = setup();
  const { llm, sent } = standIn({ rewrites: [cands('It may ease low mood.', 'It may ease low mood.', 'It may ease low mood.'), cands('Creatine may help build muscle.', 'Creatine may help build muscle.', 'Creatine may help build muscle.')] });
  await addRewrites({ rep, doc, rb, product, channel: 'landing_page', voice, llm, verifyLLMs: { decide: llm } });
  const rw = sent.filter((r) => r.system === REWRITE_SYSTEM);
  assert.ok(rw.length >= 1);
  for (const r of rw) assert.match(r.user, /Length for this line: at most \d+ words and at least 3 words/);
  assert.match(REWRITE_SYSTEM, /Keep to the length stated for this line/);
});
