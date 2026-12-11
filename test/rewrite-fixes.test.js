// Regression tests for the three rewrite fixes (owner decision 2026-12-11), using the wordings from the last run
// (creatine-04 D1, creatine-07, omega-07). A scripted stand-in model is used; no network, no cost.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './helpers.js';
import { intake, parseDocument } from '../src/index.js';
import { loadRulebook, requiredStatements } from '../src/rulebook.js';
import { createLLM } from '../src/llm/provider.js';
import { fixDocument } from '../src/fix/index.js';
import { buildReport } from '../src/report/build.js';
import { reportHtml } from '../src/report/html.js';
import { voiceProfile } from '../src/voice/index.js';
import { addRewrites, claimCheck, rewriteTargets, REMOVE_OPTION, ADD_SOURCE_OPTION, WORDING_LABEL } from '../src/rewrite/index.js';
import { candidateChecks, benefitWords, hedgesDropped, evidenceWordsAdded, REMOVE_CHECK } from '../src/rewrite/checks.js';
import { REWRITE_SYSTEM, CLAIM_CHECK_SYSTEM, VOICE_SYSTEM } from '../src/rewrite/prompts.js';

const rb = loadRulebook();
const requiredTexts = requiredStatements(rb).map((r) => r.text);
const load = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, `tests/products/${id}.json`), 'utf8'));
const creatine = load('creatine');
const omega = load('omega3');
const AT = '2026-12-11T20:00:00Z';
const between = (u, tag) => u.match(new RegExp(`<${tag}>\\n([\\s\\S]*?)\\n</${tag}>`))[1];

/** Report, voice and the one card for a page with one flagged sentence. */
function page(md, quote, ruleId, product) {
  const d = parseDocument(intake({ name: 'fix.md', bytes: Buffer.from(md) }));
  const off = d.canonicalText.indexOf(quote);
  assert.ok(off >= 0, `quote on the page: ${quote}`);
  const u = d.units.find((x) => off >= x.offset && off < x.offset + x.text.length);
  const rec = rb.ruleById[ruleId];
  const detection = { findings: [{ id: 'F1', citation_id: ruleId, category: rec.category, severity: 'high', state: 'shown', confidence: 0.9, offset: off, length: quote.length, unit_ids: [u.id], location: u.location, evidence_quote: quote, why: 'test', document_level: false }], claims: [] };
  const fix = fixDocument(d, detection, { rb, product, date: AT });
  const rep = buildReport({ doc: d, detection, fix, rb, product, channel: 'landing_page', documentName: 'fix.md', requiredTexts, at: AT, run: { run_id: 'test' } });
  const voice = voiceProfile(d, detection, { product, requiredTexts });
  return { d, u, rep, voice, card: rep.decisions[0] };
}
const checksFor = ({ d, u, voice }, product, kind, ruleId, original, candidate, source = null) => candidateChecks({
  kind, ruleId, original, candidate, doc: d, unit: u, spans: voice.spans, fp: voice.fingerprint, product,
  benefit: benefitWords(original, { exclude: [product.product_name, product.brand].filter(Boolean) }), source,
});
const failing = (checks) => Object.fromEntries(checks.filter((x) => x.ok === false).map((x) => [x.check, x.said]));

/** Stand-in model: rewrite answers from a queue; the claim check lists no benefit claim in the candidate; voice "same". */
function standIn(rewrites, claimFor = () => []) {
  const llm = createLLM({ env: { LLM_PROVIDER: 'anthropic', TOOL_ANTHROPIC_KEY: 'x' }, cacheDir: null, sleep: async () => {},
    send: async (req) => {
      let a;
      if (req.system === REWRITE_SYSTEM) a = rewrites.shift();
      else if (req.system === CLAIM_CHECK_SYSTEM) {
        const o = between(req.user, 'original'); const c = between(req.user, 'candidate');
        a = { original_claims: [{ id: 'O1', quote: o.replace(/[.]$/, ''), claim_type: 'structure_function' }], candidate_claims: claimFor(c) };
      } else if (req.system === VOICE_SYSTEM) a = { noticeable: false, why: 'Same tone.' };
      else if (req.schema?.properties?.claims) a = { claims: [] };
      else a = { findings: [] };
      return { text: JSON.stringify(a), usage: { input: 10, output: 5 } };
    } });
  return llm;
}
const cands = (...texts) => ({ candidates: texts.map((text) => ({ text, what_changed: 'test change' })) });

// creatine-04 D1: no source on the page.
const C04 = 'Creatine may help reduce next-day muscle soreness and speed up recovery between workouts.';
const C04_MD = `# PeakFuel Creatine\n\nPeakFuel Creatine is one scoop of creatine monohydrate a day.\n\n## Recovery\n\n${C04}\n\nShop PeakFuel Creatine today.\n`;
const C04_OLD = ['Creatine may help support recovery between workouts.', 'Creatine may help reduce next-day muscle soreness between workouts.', 'Creatine may help support muscle recovery between workouts.'];

test('creatine-04 D1: with no source on the page the card removes the claim; the three hedged wordings from the last run all fail', async () => {
  const p = page(C04_MD, C04, 'FTC-SUB-01', creatine);
  const [t] = rewriteTargets(p.rep, p.d, creatine);
  assert.equal(t.kind, 'remove'); assert.equal(t.base_kind, 'narrow'); assert.equal(t.support.supported, false);
  for (const old of C04_OLD) {
    const f = failing(checksFor(p, creatine, 'remove', 'FTC-SUB-01', C04, old));
    assert.match(f[REMOVE_CHECK] || '', /the claim remains/, `"${old}" keeps the claim`);
  }
  // Through the whole stage: the old wordings fail, a removal using only page words passes and is recommended.
  const removal = 'Creatine is one scoop a day.';
  const llm = standIn([cands(...C04_OLD.slice(0, 2), removal)]);
  const log = await addRewrites({ rep: p.rep, doc: p.d, rb, product: creatine, channel: 'landing_page', voice: p.voice, llm, verifyLLMs: { decide: llm }, cardIds: [p.card.id] });
  assert.equal(log[0].chosen, 3, 'candidates 1 and 2 (hedged) are dropped; the removal is chosen');
  const opt = p.card.options.find((o) => o.label === REMOVE_OPTION);
  assert.equal(opt.rewrite, removal); assert.equal(opt.recommended, true); assert.equal(opt.wording_label, WORDING_LABEL);
  assert.ok(!p.card.options.some((o) => o.label !== REMOVE_OPTION && typeof o.rewrite === 'string'), 'no hedged wording on any other option');
  assert.ok(p.card.options.some((o) => o.label === ADD_SOURCE_OPTION));
  const html = reportHtml(p.rep);
  assert.ok(html.includes(`<b>${WORDING_LABEL}:</b> “${removal}”`), 'the report labels the wording "Suggested wording. Review before use"');
  assert.match(html, /Removes the claim\. Uses only your own page text/);
});

test('creatine-04 D1: a removal that adds words not on the page, or drops the product name or call to action, fails', () => {
  const p = page(C04_MD, C04, 'FTC-SUB-01', creatine);
  assert.match(failing(checksFor(p, creatine, 'remove', 'FTC-SUB-01', C04, 'Creatine is a trusted daily habit.'))[REMOVE_CHECK], /not on the page or in the product facts: .*"trusted".*"habit"/);
  assert.equal(failing(checksFor(p, creatine, 'remove', 'FTC-SUB-01', C04, 'Creatine is one scoop a day.'))[REMOVE_CHECK], undefined);
  const cta = 'Shop PeakFuel Creatine today for faster recovery.';
  const q = page(`# PeakFuel Creatine\n\nPeakFuel Creatine is one scoop a day.\n\n${cta}\n`, cta, 'FTC-SUB-01', creatine);
  const f = failing(checksFor(q, creatine, 'remove', 'FTC-SUB-01', cta, 'Creatine is one scoop a day.'));
  assert.match(f[REMOVE_CHECK], /drops the call to action "shop"/);
  assert.equal(failing(checksFor(q, creatine, 'remove', 'FTC-SUB-01', cta, 'Shop PeakFuel Creatine today.'))[REMOVE_CHECK], undefined);
});

// creatine-07: no source; the last run's wording made a statement about the evidence ("has limits").
const C07 = 'Creatine may support power across all of them, making it a straightforward addition to a varied routine.';
const C07_OLD = 'Creatine is a straightforward addition to a varied routine, and its support for power across all of them has limits.';
test('creatine-07: "…has limits" is a statement about the evidence and keeps the claim; it fails both checks', () => {
  const md = `# PeakFuel Creatine\n\n## Every sport\n\nRunning, lifting and cycling all ask different things. ${C07}\n`;
  const p = page(md, C07, 'FTC-QUAL-01', creatine);
  const [t] = rewriteTargets(p.rep, p.d, creatine);
  assert.equal(t.kind, 'remove', 'no source sentence: removal, not a hedge');
  assert.deepEqual(evidenceWordsAdded(C07, C07_OLD), ['limits']);
  const f = failing(checksFor(p, creatine, 'remove', 'FTC-QUAL-01', C07, C07_OLD));
  assert.match(f['says nothing about the evidence'], /"limits"/);
  assert.match(f[REMOVE_CHECK], /the claim remains \("power"/);
  // The wider word list: each of these is blocked unless copied from a source sentence.
  for (const w of ['limits', 'limited', 'evidence', 'research', 'established', 'uncertain'])
    assert.deepEqual(evidenceWordsAdded(C07, `Creatine is a straightforward addition, ${w} for power.`), [w], w);
  assert.deepEqual(evidenceWordsAdded(C07, 'Creatine is limited to trained adults.', 'In trained adults, the effect was limited (Lee, 2020).'), [], 'copied from a source sentence');
});

// omega-07: a hedged heading; the last run's wording dropped "may" and "help".
const O07 = 'May Help Protect Your Heart';
const SOURCE = 'In adults, EPA and DHA supported normal heart function (Lee et al., 2019).';
test('omega-07: "Supports your heart" drops "may" and "help" and fails as stronger than the original', () => {
  assert.deepEqual(hedgesDropped(O07, 'Supports your heart'), ['may', 'help']);
  assert.deepEqual(hedgesDropped('Creatine can help.', 'Creatine helps.'), ['can'], 'help/helps count as one word');
  assert.deepEqual(hedgesDropped(O07, 'May help support your heart'), []);
  // With a supporting source on the page: kind limits, the claim stays, so the hedge must stay.
  const md = `# PeakFuel Omega-3\n\n## ${O07}\n\n${SOURCE}\n`;
  const p = page(md, O07, 'FTC-QUAL-01', omega);
  const [t] = rewriteTargets(p.rep, p.d, omega);
  assert.equal(t.kind, 'limits'); assert.equal(t.support.supported, true);
  const f = failing(checksFor(p, omega, 'limits', 'FTC-QUAL-01', O07, 'Supports your heart', t.source));
  assert.equal(f['not stronger than the original'], 'stronger than the original: drops "may", "help"');
  assert.equal(failing(checksFor(p, omega, 'limits', 'FTC-QUAL-01', O07, 'May Help Support Your Heart', t.source))['not stronger than the original'], undefined);
  // Without a source: removal; "Supports your heart" keeps the claim and fails.
  const q = page(`# PeakFuel Omega-3\n\n## ${O07}\n\nTake two softgels with a meal.\n`, O07, 'FTC-QUAL-01', omega);
  const [t2] = rewriteTargets(q.rep, q.d, omega);
  assert.equal(t2.kind, 'remove');
  assert.match(failing(checksFor(q, omega, 'remove', 'FTC-QUAL-01', O07, 'Supports your heart'))[REMOVE_CHECK], /the claim remains \("heart"\)/);
});

test('new-claim check: a "statement about the evidence" always fails; on a removal any remaining benefit claim fails', async () => {
  const llm = (cc) => standIn([], () => cc);
  const ev = await claimCheck(llm([{ quote: 'its support for power across all of them has limits', claim_type: 'scientific_support', same_as: 'O1', relation: 'statement_about_evidence' }]), C07, C07_OLD, { kind: 'limits', doc: { canonicalText: '' } });
  assert.equal(ev.ok, false); assert.match(ev.said, /statement about the evidence/);
  const kept = await claimCheck(llm([{ quote: 'Creatine may help support recovery between workouts', claim_type: 'structure_function', same_as: 'O1', relation: 'weaker_same_area' }]), C04, C04_OLD[0], { kind: 'remove', doc: { canonicalText: '' } });
  assert.equal(kept.ok, false); assert.match(kept.said, /a benefit claim remains/);
  const gone = await claimCheck(llm([]), C04, 'Creatine is one scoop a day.', { kind: 'remove', doc: { canonicalText: '' } });
  assert.equal(gone.ok, true); assert.match(gone.said, /no benefit claim remains/);
  assert.match(CLAIM_CHECK_SYSTEM, /statement_about_evidence/);
  assert.match(REWRITE_SYSTEM, /keep every hedge word/);
});
