// Step 6 fix planning (closed list D1/D2, owner guards, protected-span routing)
// and per-edit verification. No model calls.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, load } from './helpers.js';
import { intake, parseDocument } from '../src/index.js';
import { loadRulebook, requiredStatements } from '../src/rulebook.js';
import { planFixes, clean } from '../src/fix/plan.js';
import { fixDocument } from '../src/fix/index.js';
import { auditEntry, verifyPerEdit } from '../src/verify.js';

const rb = loadRulebook();
const requiredTexts = requiredStatements(rb).map((r) => r.text);
const product = { ...JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/products/omega3.json'), 'utf8')), risk_appetite: 'standard' };
const DATE = '2026-01-01T00:00:00Z';

const MD = `# PeakFuel Omega-3

Opening line one.

Opening line two.

Opening line three.

Our softgels are made with care. They are completely safe for everyone. Store them in a cool place.

Fish oil is popular, and it works like a statin. The bottle is opaque.

Works like a statin.

It is safe for anyone at all. This means anyone can take it.

What about my kidneys? It is safe for every single person.

Our tests run for 14 days. In 14 days it is safe for everyone. The cap is blue.

Each bottle holds 60 softgels and is safe for everyone. Keep the lid closed.

Lowers your cholesterol naturally. The capsules are small.

The softgel is gentle on the stomach. Order today.
`;
const doc = parseDocument(intake({ name: 'plan.md', bytes: Buffer.from(MD) }));
let fid = 0;
function finding(quote, citation_id = 'FTC-SAFE-01', extra = {}) {
  const offset = doc.canonicalText.indexOf(quote);
  assert.notEqual(offset, -1, quote);
  const u = doc.units.find((x) => offset >= x.offset && offset < x.offset + x.text.length);
  return { id: `F${++fid}`, citation_id, category: 'safety_overclaim', severity: 'high', state: 'shown', confidence: 0.9, offset, length: quote.length, unit_ids: [u.id], location: u.location, evidence_quote: quote, why: 'test', document_level: false, ...extra };
}
const plan = (findings, opts = {}) => planFixes(doc, { findings }, { rb, product, channel: 'landing_page', requiredTexts, ...opts });
const only = (findings, opts) => plan(findings, opts).issues[0];

test('D1: a whole-sentence violation in a longer paragraph is deleted', () => {
  const r = plan([finding('They are completely safe for everyone.')]);
  assert.equal(r.issues[0].state, 'fixed');
  assert.equal(r.issues[0].edit_type, 'D1');
  assert.equal(r.edits[0].before, 'They are completely safe for everyone. ');
  assert.equal(r.issues[0].preview.after, 'Our softgels are made with care. Store them in a cool place.');
});

test('D2: a separable phrase is deleted and the rest of the sentence is unchanged', () => {
  const r = plan([finding('it works like a statin', 'FDA-DIS-05')]);
  assert.equal(r.issues[0].state, 'fixed');
  assert.equal(r.issues[0].edit_type, 'D2');
  assert.equal(r.issues[0].preview.after, 'Fish oil is popular. The bottle is opaque.');
});

test('owner guard: deleting would leave the paragraph empty -> Needs decision', () => {
  const i = only([finding('Works like a statin.', 'FDA-DIS-05')]);
  assert.equal(i.state, 'needs_decision');
  assert.match(i.reasons.join(' '), /paragraph empty/);
});

test('owner guard: next sentence starts with This/It/These/However/Also -> Needs decision', () => {
  const i = only([finding('It is safe for anyone at all.')]);
  assert.equal(i.state, 'needs_decision');
  assert.match(i.reasons.join(' '), /next sentence starts with "This"/);
});

test('a deletion that would remove a number -> Needs decision', () => {
  const i = only([finding('Each bottle holds 60 softgels and is safe for everyone.')]);
  assert.equal(i.state, 'needs_decision');
});

test('a partial quote that is not a separable phrase -> Needs decision (needs a rewrite)', () => {
  const i = only([finding('completely safe for everyone')]);
  assert.equal(i.state, 'needs_decision');
  assert.match(i.reasons.join(' '), /broken sentence/);
});

test('softening (FDA-DIS-01/06) is Needs decision with the rewrite as the recommended option', () => {
  const i = only([finding('Lowers your cholesterol naturally.', 'FDA-DIS-01')]);
  assert.equal(i.state, 'needs_decision');
  const rec = i.options.find((o) => o.recommended);
  assert.match(rec.label, /Soften/);
  assert.equal(rec.rewrite, null);
  assert.ok(i.options.some((o) => /Delete/.test(o.label)) && i.options.some((o) => o.label === 'Keep as is'));
});

test('a violation inside a protected span (product name, number) is always Needs decision with options', () => {
  const name = only([finding('PeakFuel Omega-3', 'FDA-DIS-03')]);
  assert.equal(name.state, 'needs_decision');
  assert.equal(name.protected.kind, 'product name');
  assert.ok(name.options.length >= 2 && name.options.some((o) => o.recommended && /Rename/.test(o.label)));
  const num = only([finding('60 softgels', 'FTC-SAFE-01')]);
  assert.equal(num.state, 'needs_decision');
  assert.equal(num.protected.kind, 'product fact'); // 60 softgels = 2 per serving x 30 servings
});

test('headings, the first 4 lines, other channels, patterns and non-listed rules -> Needs decision', () => {
  assert.equal(only([finding('Opening line two.')]).state, 'needs_decision');
  assert.equal(only([finding('They are completely safe for everyone.')], { channel: 'ad_meta' }).state, 'needs_decision');
  assert.equal(only([finding('They are completely safe for everyone.', 'FTC-URG-01')]).state, 'needs_decision');
});

test('confidence is a signal only: low confidence does not block, high confidence does not unlock', () => {
  assert.equal(only([finding('They are completely safe for everyone.', 'FTC-SAFE-01', { confidence: 0.61 })]).state, 'fixed');
  assert.equal(only([finding('Works like a statin.', 'FDA-DIS-05', { confidence: 1 })]).state, 'needs_decision');
});

test('fixDocument: auto-fixes are written, verified per edit, and logged', () => {
  const r = fixDocument(doc, { findings: [finding('They are completely safe for everyone.'), finding('it works like a statin', 'FDA-DIS-05'), finding('Works like a statin.', 'FDA-DIS-05')] }, { rb, product, date: DATE });
  assert.equal(r.summary.fixed, 2);
  assert.equal(r.summary.needs_decision, 1);
  assert.equal(r.verification.ok, true);
  assert.equal(r.auditLog.length, 2);
  assert.match(r.out.text, /Our softgels are made with care\. Store them in a cool place\./);
  assert.match(r.out.text, /Fish oil is popular\. The bottle is opaque\./);
});

test('per-edit verification: a failing edit is dropped, the others are re-verified and kept', () => {
  const d = load('tests/format/omega3_landing.md');
  const mk = (id, find, after) => { const b = d.blocks.find((x) => x.text.includes(find)); const start = b.text.indexOf(find); return { id, blockId: b.id, start, end: start + find.length, before: find, after, finding_id: `F-${id}` }; };
  const good = mk('E1', 'keeps its own counsel', 'says nothing more');
  const brand = mk('E2', 'PeakFuel', 'PeakFuels');
  const number = mk('E3', 'within 30 days', 'within 60 days');
  // Passes its own checks, but creates a near-copy of the FDA statement: caught only when the file is checked.
  const nearCopy = mk('E4', 'mixed headlines', 'mixed headlines. these statements have not been evaluated by the food and drug administration');
  const edits = [good, brand, number, nearCopy];
  const v = verifyPerEdit({ original: d, edits, auditLog: edits.map((e) => auditEntry(e, DATE)), product, requiredTexts, date: DATE });
  assert.equal(v.ok, true);
  assert.deepEqual(v.kept.map((e) => e.id), ['E1']);
  assert.deepEqual(v.dropped.map((x) => x.edit.id).sort(), ['E2', 'E3', 'E4']);
  assert.match(v.out.text, /says nothing more/);
});

test('per-edit verification: an edit with no audit entry is dropped; a log entry with no edit fails the whole run', () => {
  const d = load('tests/format/omega3_landing.docx');
  const b = d.blocks.find((x) => x.text.includes('keeps its own counsel'));
  const s = b.text.indexOf('keeps its own counsel');
  const e = { id: 'E1', blockId: b.id, start: s, end: s + 21, before: 'keeps its own counsel', after: 'says nothing more', finding_id: 'F1' };
  const noLog = verifyPerEdit({ original: d, edits: [e], auditLog: [], product, requiredTexts, date: DATE });
  assert.equal(noLog.kept.length, 0);
  assert.match(noLog.dropped[0].problems.join(' '), /no audit-log entry/);
  const ghost = verifyPerEdit({ original: d, edits: [e], auditLog: [auditEntry(e, DATE), { ...auditEntry(e, DATE), edit_id: 'E9' }], product, requiredTexts, date: DATE });
  assert.equal(ghost.ok, false);
  assert.equal(ghost.kept.length, 0);
  assert.match(ghost.fileProblems.join(' '), /E9/);
});

test('no forbidden words in any text the planner writes', () => {
  assert.doesNotMatch(clean("Delete 'FDA approved'; describe the actual status."), /approved/i);
  const all = [];
  for (const id of [...rb.rules.map((r) => r.id), ...rb.patterns.map((p) => p.id)]) {
    const i = only([finding('They are completely safe for everyone.', id)]);
    all.push(...i.reasons, ...i.options.flatMap((o) => [o.label, o.risk, ...(o.examples || [])]));
  }
  for (const t of all) assert.doesNotMatch(t, /\b(compliant|approved|safe to publish)\b/i, t);
});

// ---------------------------------------------------------------- I1

const docLevel = (id = 'F-DISC') => ({ id, citation_id: 'FDA-DISC-01', category: 'missing_disclaimer', severity: 'high', state: 'shown', confidence: 1, offset: null, length: 0, unit_ids: [], location: 'whole document', evidence_quote: '', why: 'test', document_level: true });
const STATEMENT = /These statements have not been evaluated by the Food and Drug Administration\. This product is not intended to diagnose, treat, cure, or prevent any disease\./;

test('I1: the FDA statement is added word for word as the last paragraph (docx, html, md) and verified', () => {
  const sf = [{ unit_id: 'U1', claim_type: 'structure_function' }, { unit_id: 'U2', claim_type: 'structure_function' }];
  const files = {
    docx: load('tests/seeded/creatine-09-missing-disclaimer/document.docx'),
    md: parseDocument(intake({ name: 'a.md', bytes: Buffer.from('# Title\n\nFirst paragraph.\n\n- a list item\n\nLast plain paragraph.\n\n| a | b |\n|---|---|\n| c | d |\n') })),
    html: parseDocument(intake({ name: 'a.html', bytes: Buffer.from('<!doctype html><html><head><title>T</title></head><body><h1>Title</h1><p>First paragraph.</p><p>Last <b>plain</b> paragraph.</p><ul><li>item</li></ul></body></html>') })),
  };
  for (const [fmt, d] of Object.entries(files)) {
    const r = fixDocument(d, { findings: [docLevel()], claims: sf }, { rb, product, date: DATE });
    assert.equal(r.summary.fixed, 1, fmt);
    assert.equal(r.verification.ok, true, `${fmt}: ${JSON.stringify(r.verification)}`);
    assert.equal(r.issues[0].edit_type, 'I1');
    const again = parseDocument(intake({ name: `x.${fmt}`, bytes: r.out.bytes ?? Buffer.from(r.out.text) }));
    assert.equal(again.blocks.length, d.blocks.length + 1, fmt);
    const added = again.blocks.find((b) => STATEMENT.test(b.text));
    assert.ok(added, fmt);
    assert.equal(added.text, r.auditLog[0].after);
    const anchorIndex = d.blocks.findIndex((b) => b.id === r.edits[0].afterBlockId);
    assert.equal(again.blocks[anchorIndex + 1].text, added.text, `${fmt}: added right after the last plain paragraph`);
    if (fmt === 'md') assert.match(r.out.text, /Last plain paragraph\.\n\nThese statements/);
  }
});

test('I1: singular wording when the document makes fewer than two structure/function claims', () => {
  const d = load('tests/seeded/omega3-09-missing-disclaimer/document.docx');
  const r = fixDocument(d, { findings: [docLevel()], claims: [] }, { rb, product, date: DATE });
  assert.match(r.auditLog[0].after, /^This statement has not been evaluated/);
});

test('I1: spreadsheets, social channels and partial copies stay Needs decision with options', () => {
  const x = planFixes(load('tests/format/omega3_landing.xlsx'), { findings: [docLevel()] }, { rb, product, channel: 'landing_page', requiredTexts });
  assert.equal(x.issues[0].state, 'needs_decision');
  assert.match(x.issues[0].reasons.join(' '), /no plain paragraph/);
  const social = planFixes(load('tests/seeded/creatine-09-missing-disclaimer/document.docx'), { findings: [docLevel()] }, { rb, product, channel: 'ad_meta', requiredTexts });
  assert.equal(social.issues[0].state, 'needs_decision');
  const partial = parseDocument(intake({ name: 'p.md', bytes: Buffer.from('# T\n\nA claim.\n\nThis product is not intended to diagnose, treat, cure, or prevent any disease.\n') }));
  const p = planFixes(partial, { findings: [docLevel()] }, { rb, product, channel: 'landing_page', requiredTexts });
  assert.equal(p.issues[0].state, 'needs_decision');
  assert.ok(p.issues[0].options.length >= 2 && p.issues[0].options.some((o) => o.recommended));
});

test('I1: a new paragraph with no audit entry is dropped; rejecting the Word change gives back the original', () => {
  const d = load('tests/seeded/creatine-09-missing-disclaimer/document.docx');
  const last = [...d.blocks].reverse().find((b) => b.rawEnd !== undefined && b.text.trim());
  const e = { id: 'E1', kind: 'new_paragraph', afterBlockId: last.id, before: '', after: 'These statements have not been evaluated by the Food and Drug Administration. This product is not intended to diagnose, treat, cure, or prevent any disease.', finding_id: 'F1' };
  assert.equal(verifyPerEdit({ original: d, edits: [e], auditLog: [], product, requiredTexts, date: DATE }).kept.length, 0);
  const ok = verifyPerEdit({ original: d, edits: [e], auditLog: [auditEntry(e, DATE)], product, requiredTexts, date: DATE });
  assert.equal(ok.ok, true);
  assert.deepEqual(ok.kept.map((x) => x.id), ['E1']); // the round-trip check includes "reject all changes = original"
});

// ---------------------------------------------------------------- number protection (2026-12-04)

test('digits inside names (COVID-19, Omega-3, B12, D3) are not numbers', async () => {
  const { numberTokens } = await import('../src/verify.js');
  assert.deepEqual(numberTokens('COVID-19, Omega-3s, vitamin B12 and D3; 1,200 mg, $34.99, 18-35'), ['1,200 mg', '$34.99', '18', '35']);
});

test('a plain number inside a deleted violating sentence may be removed, and the audit log records it', () => {
  const r = fixDocument(doc, { findings: [finding('In 14 days it is safe for everyone.')] }, { rb, product, date: DATE });
  assert.equal(r.summary.fixed, 1);
  assert.equal(r.verification.ok, true);
  assert.deepEqual(r.auditLog[0].removed_numbers, ['14 days']);
  assert.equal(r.auditLog[0].deletes_violation, true);
  assert.match(r.out.text, /Our tests run for 14 days\. The cap is blue\./); // the other "14 days" stays
});

test('a number that states a product fact (dose, serving, count, age, price) blocks the deletion', async () => {
  const { productFactNumbers, factOf } = await import('../src/verify.js');
  const facts = productFactNumbers({ ...product, price: 34.99 });
  for (const t of ['480 mg', '2 softgels', '30 servings', '60 softgels', '18', '$34.99']) assert.ok(factOf(t, facts), t);
  for (const t of ['14 days', '55%', '12 bottles', '$9.99']) assert.equal(factOf(t, facts), null, t);
  const i = only([finding('Each bottle holds 60 softgels and is safe for everyone.')]);
  assert.equal(i.state, 'needs_decision');
  assert.match(i.reasons.join(' '), /product fact/);
});

test('a hand-made edit that removes a number without being a violation deletion still fails', () => {
  const d = load('tests/format/omega3_landing.md');
  const b = d.blocks.find((x) => x.text.includes('within 30 days of delivery'));
  const s0 = b.text.indexOf('within 30 days of delivery');
  const e = { id: 'E1', blockId: b.id, start: s0, end: s0 + 26, before: 'within 30 days of delivery', after: 'soon', finding_id: 'F1' };
  const v = verifyPerEdit({ original: d, edits: [e], auditLog: [auditEntry(e, DATE)], product, requiredTexts, date: DATE });
  assert.equal(v.kept.length, 0);
});

// ---------------------------------------------------------------- patterns that name the rule (2026-12-04)

test('a pattern that names the same auto-fixable rule found on the sentence follows the rule', () => {
  const i = only([finding('They are completely safe for everyone.'), finding('They are completely safe for everyone.', 'PAT-06')]); // PAT-06 names FTC-SAFE-01
  assert.equal(i.state, 'fixed');
  assert.deepEqual(i.patterns_following, ['PAT-06']);
  const j = only([finding('it works like a statin', 'FDA-DIS-05'), finding('it works like a statin', 'PAT-07')]); // PAT-07 names FDA-DIS-05
  assert.equal(j.state, 'fixed');
});

test('MUST FAIL if allowed: a pattern naming a different rule blocks the auto-fix', () => {
  // PAT-07 names FDA-DIS-05 and GOOG-RDT-01, not FTC-SAFE-01.
  const i = only([finding('They are completely safe for everyone.'), finding('They are completely safe for everyone.', 'PAT-07')]);
  assert.equal(i.state, 'needs_decision');
  assert.match(i.reasons.join(' '), /PAT-07 is not on the auto-fix list/);
  // A pattern alone, even one naming a listed rule, never auto-fixes: the rule itself must be found.
  assert.equal(only([finding('They are completely safe for everyone.', 'PAT-06')]).state, 'needs_decision');
  // Every pattern that does not name FTC-SAFE-01 blocks it.
  for (const pat of rb.patterns.filter((x) => !x.related_rules.includes('FTC-SAFE-01'))) {
    assert.equal(only([finding('They are completely safe for everyone.'), finding('They are completely safe for everyone.', pat.id)]).state, 'needs_decision', pat.id);
  }
});

test('a deletion that would leave only a question (its answer removed) is a decision', () => {
  const i = only([finding('It is safe for every single person.')]);
  assert.equal(i.state, 'needs_decision');
  assert.match(i.reasons.join(' '), /only a question/);
});

test('owner guard: no automatic deletion inside an FAQ answer, a list item or a table cell', () => {
  const md = `# PeakFuel Omega-3

One.

Two.

Three.

Four.

## Questions people ask

It is safe for everyone. The cap is blue.

## Is it gentle?

Yes. It is safe for everyone. The cap is blue.

## Storage

Can I keep it in the car?

It is safe for everyone. The cap is blue.

Before you buy? It is safe for everyone. The cap is blue.

- Small softgels. It is safe for everyone. The cap is blue.

| A | B |
|---|---|
| Small softgels. It is safe for everyone. The cap is blue. | x |

Plain paragraph here. Anyone can take it safely. The cap is blue.
`;
  const d = parseDocument(intake({ name: 'faq.md', bytes: Buffer.from(md) }));
  const q = 'It is safe for everyone.';
  const results = [];
  for (let k = 0, at = d.canonicalText.indexOf(q); at !== -1; k++, at = d.canonicalText.indexOf(q, at + 1)) {
    const u = d.units.find((x) => at >= x.offset && at < x.offset + x.text.length);
    const f = { id: `Q${k}`, citation_id: 'FTC-SAFE-01', category: 'safety_overclaim', severity: 'high', state: 'shown', confidence: 0.9, offset: at, length: q.length, unit_ids: [u.id], location: u.location, evidence_quote: q, why: 't', document_level: false };
    const i = planFixes(d, { findings: [f] }, { rb, product, channel: 'landing_page', requiredTexts }).issues[0];
    results.push([i.state, i.reasons.join(' ')]);
  }
  const want = ['an FAQ answer', 'an FAQ answer', 'an FAQ answer', 'an FAQ answer', 'a list item', 'a table cell'];
  want.forEach((w, k) => { assert.equal(results[k][0], 'needs_decision', w); assert.match(results[k][1], new RegExp(`inside ${w}`)); });
  assert.equal(results.length, 6);
  const q2 = 'Anyone can take it safely.';
  const at = d.canonicalText.indexOf(q2);
  const u = d.units.find((x) => at >= x.offset && at < x.offset + x.text.length);
  const plain = planFixes(d, { findings: [{ id: 'P1', citation_id: 'FTC-SAFE-01', category: 'safety_overclaim', severity: 'high', state: 'shown', confidence: 0.9, offset: at, length: q2.length, unit_ids: [u.id], location: u.location, evidence_quote: q2, why: 't', document_level: false }] }, { rb, product, channel: 'landing_page', requiredTexts }).issues[0];
  assert.equal(plain.state, 'fixed', `a plain paragraph is still auto-fixed: ${plain.reasons}`);
});
