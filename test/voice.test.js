// Step 9: style fingerprint, voice limits, protected spans (legal footers, client additions). No model calls.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { intake, parseDocument } from '../src/index.js';
import { fingerprint, voiceCheck, syllables, headingStyle, personsOf } from '../src/voice/fingerprint.js';
import { voiceProfile } from '../src/voice/index.js';
import { addClientProtected, loadClientProtected, removeClientProtected } from '../src/voice/protected-store.js';
import { protectedSpans, protectedSpanCheck } from '../src/verify.js';
import { loadRulebook, requiredStatements } from '../src/rulebook.js';
import { fixDocument } from '../src/fix/index.js';

const md = (text, name = 'v.md') => parseDocument(intake({ name, bytes: Buffer.from(text) }));
const rb = loadRulebook();
const requiredTexts = requiredStatements(rb).map((r) => r.text);

const VOICE = `# Why we make it this way

We test every batch. You get the lab report with your order. We don't add colours or sugar.

## What you get in the bottle

You get sixty softgels; that's two months at one a day. We pack them in a dark bottle. It keeps the oil in the bottle fresh.

## Lowers your cholesterol fast

Lowers your cholesterol in a week.

© 2026 PeakFuel Nutrition. All rights reserved. Privacy policy.
`;

test('fingerprint: computed by code from the lines with no finding', () => {
  const doc = md(VOICE);
  const flagged = doc.units.filter((u) => /Lowers your cholesterol in a week/.test(u.text)).map((u) => u.id);
  const spans = protectedSpans(doc, { requiredTexts });
  const fp = fingerprint(doc, { findingUnitIds: flagged, protectedSpans: spans });
  assert.equal(fp.sample.sentences, 6, 'the flagged line, the headings and the legal footer are not part of the sample');
  assert.equal(fp.sentence_length.max, 11);
  assert.ok(fp.sentence_length.average > 5 && fp.sentence_length.average < 9);
  assert.equal(fp.person.main, 'we + you');
  assert.equal(fp.contractions.habit, 'uses');
  assert.equal(fp.contractions.count, 2);
  assert.equal(fp.punctuation.semicolon.count, 1);
  assert.deepEqual(fp.banned_punctuation, ['exclamation', 'em_dash', 'question', 'ellipsis']);
  assert.equal(fp.headings.style, 'Sentence case');
  assert.ok(fp.top_words.some((w) => w.term === 'bottle' && w.count === 2));
  assert.equal(typeof fp.reading_level.grade, 'number');
  assert.ok(!fp.top_words.some((w) => w.term === 'cholesterol'), 'words from flagged lines are not part of the voice');
});

test('fingerprint helpers: syllables, heading style, person', () => {
  assert.equal(syllables('cat'), 1);
  assert.equal(syllables('bottle'), 2);
  assert.equal(syllables('supplement'), 3);
  assert.equal(headingStyle(['Why We Make It This Way', 'What You Get In The Bottle']).style, 'Title Case');
  assert.equal(headingStyle(['WHY WE MAKE IT', 'WHAT YOU GET']).style, 'ALL CAPS');
  assert.equal(headingStyle(['Why we make it this way', 'What you get']).style, 'Sentence case');
  assert.deepEqual([...personsOf("We're sure you'll like it")].sort(), ['we', 'you']);
  assert.equal(personsOf('The softgels are small.').size, 0);
  assert.equal(md('# PeakFuel Omega-3\n\nOmega-3 softgels. Omega-3 oil.\n').units && fingerprint(md('# A\n\nOmega-3 softgels here. Omega-3 oil here.\n')).top_words[0].term, 'omega-3');
});

test('voice limits for rewrites: length within 20%, same person, same contraction habit, no punctuation the document never uses', () => {
  const fp = fingerprint(md(VOICE));
  const orig = 'We pack them in a dark bottle to keep the oil fresh.';
  assert.deepEqual(voiceCheck(orig, 'We pack them in a dark bottle so the oil stays fresh.', fp), []);
  assert.match(voiceCheck(orig, 'We pack them in a dark glass bottle with a tight cap so that the oil inside stays fresh for longer.', fp)[0], /length changes/);
  assert.match(voiceCheck(orig, 'You get them in a dark bottle to keep the oil fresh.', fp).join(), /changes the person \(adds "you"\)/);
  assert.match(voiceCheck(orig, 'We pack them in a dark bottle to keep the oil fresh!', fp).join(), /adds exclamation/);
  assert.match(voiceCheck(orig, 'We pack them in a dark bottle — the oil stays fresh.', fp).join(), /adds em dash/);
  const formal = fingerprint(md('# Notes\n\nThe softgels are small. They do not contain sugar. The bottle is dark. It is sealed.\n'));
  assert.equal(formal.contractions.habit, 'avoids');
  assert.match(voiceCheck('It does not contain sugar.', "It doesn't contain sugar.", formal).join(), /adds a contraction/);
  assert.match(voiceCheck("We don't add sugar.", 'We do not add sugar.', fp).join(), /removes the contractions/);
  // A third-person sentence in a third-person document may not gain "we" or "you".
  assert.match(voiceCheck('It is sealed.', 'We seal it.', formal).join(), /changes the person/);
});

test('legal footers are protected; fine-print claims are not', () => {
  const doc = md(VOICE);
  const spans = protectedSpans(doc, { requiredTexts });
  const footer = spans.find((s) => s.kind === 'legal footer');
  assert.match(footer.text, /All rights reserved/);
  const claim = md('# A\n\nOne.\n\nTwo.\n\nThree.\n\nFour.\n\n*Results may vary. Cancel by phone only.\n');
  assert.ok(!protectedSpans(claim, {}).some((s) => s.kind === 'legal footer'));
  // A legal notice early in the page is not a footer.
  const early = md('# A\n\nPrivacy policy and terms of use apply.\n\nOne.\n\nTwo.\n\nThree.\n\nFour.\n');
  assert.ok(!protectedSpans(early, {}).some((s) => s.kind === 'legal footer'));
  // Any edit that touches the legal footer fails the protected-span check.
  const b = doc.blockById[footer.blockId];
  const edits = [{ id: 'E1', blockId: b.id, start: 0, end: 7, before: b.text.slice(0, 7), after: '', finding_id: 'F1' }];
  assert.equal(protectedSpanCheck({ original: doc, edited: doc, edits, spans }).ok, false);
});

test('client-protected text: added once, remembered, kept per company, and never edited', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'protect-'));
  const store = path.join(dir, 'protected.json');
  addClientProtected(store, 'PeakFuel', 'dark bottle', { who: 'owner', at: '2026-12-04T09:00:00Z' });
  addClientProtected(store, 'peakfuel', ['Dark Bottle', 'lab report']); // repeats are ignored, company name is not case-sensitive
  assert.deepEqual(loadClientProtected(store, 'PeakFuel').map((p) => p.text), ['dark bottle', 'lab report']);
  assert.deepEqual(loadClientProtected(store, 'Other Co'), [], 'never another company\'s list');
  addClientProtected(store, 'Other Co', 'secret blend');
  assert.ok(!loadClientProtected(store, 'PeakFuel').some((p) => p.text === 'secret blend'));
  assert.deepEqual(removeClientProtected(store, 'PeakFuel', 'lab report').map((p) => p.text), ['dark bottle']);
  assert.throws(() => addClientProtected(store, '', 'x y'), /company/);

  // The stored phrase is protected in the document: a delete-only finding on that sentence becomes a decision.
  const doc = md('# A\n\nOne line here.\n\nTwo line here.\n\nThree line here.\n\nFour line here.\n\nOur dark bottle is completely safe for everyone. The cap is blue.\n');
  const quote = 'Our dark bottle is completely safe for everyone.';
  const offset = doc.canonicalText.indexOf(quote);
  const u = doc.units.find((x) => offset >= x.offset && offset < x.offset + x.text.length);
  const f = { id: 'F1', citation_id: 'FTC-SAFE-01', category: 'safety_overclaim', severity: 'high', state: 'shown', confidence: 0.9, offset, length: quote.length, unit_ids: [u.id], location: u.location, evidence_quote: quote, document_level: false };
  const without = fixDocument(doc, { findings: [f], claims: [] }, { rb });
  assert.equal(without.issues[0].state, 'fixed', 'control: without the client phrase the sentence is deleted');
  const extraProtected = loadClientProtected(store, 'PeakFuel').map((p) => p.text);
  const withIt = fixDocument(doc, { findings: [f], claims: [] }, { rb, extraProtected });
  assert.equal(withIt.issues[0].state, 'needs_decision');
  assert.equal(withIt.edits.length, 0);
  assert.ok(withIt.issues[0].reasons.some((r) => /client-protected \("dark bottle"\)/.test(r)));
});

test('voice profile is stored with the report: fingerprint and protected text', async () => {
  const doc = md(VOICE);
  const v = voiceProfile(doc, { findings: [] }, { requiredTexts, extraProtected: ['dark bottle'] });
  assert.ok(v.fingerprint.sample.sentences > 0);
  assert.equal(v.protected.by_kind['client-protected'], 1);
  assert.equal(v.protected.by_kind['legal footer'], 1);
  assert.deepEqual(v.protected.client_added, ['dark bottle']);
  const { reportHtml } = await import('../src/report/html.js');
  const { buildReport } = await import('../src/report/build.js');
  const fix = fixDocument(doc, { findings: [], claims: [] }, { rb, date: '2026-12-04T09:00:00Z' });
  const rep = buildReport({ doc, detection: { findings: [] }, fix, rb, channel: 'landing_page', documentName: 'v.md', requiredTexts, at: '2026-12-04T09:00:00Z', voice: v });
  assert.equal(rep.voice.fingerprint.person.main, 'we + you');
  const html = reportHtml(rep);
  assert.match(html, /Your writing style, as measured/);
  assert.match(html, /Text that is never changed/);
  assert.match(html, /Added by you/);
});
