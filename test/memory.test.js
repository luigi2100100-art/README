// Step 10: memory (client rules) and the "Accept all recommended" flow. No model calls.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { intake, parseDocument } from '../src/index.js';
import { loadRulebook, requiredStatements } from '../src/rulebook.js';
import { fixDocument } from '../src/fix/index.js';
import { buildReport } from '../src/report/build.js';
import { reportHtml } from '../src/report/html.js';
import { recordChoice, listChoices, undoChoice, choiceStatus, findChoice, alwaysKeep, decisionOf, MemoryError } from '../src/memory/store.js';
import { decisionsFrom, recordDecisions } from '../src/memory/decide.js';

const rb = loadRulebook();
const requiredTexts = requiredStatements(rb).map((r) => r.text);
const AT = '2026-12-04T10:00:00Z';
const tmpStore = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'memory-')), 'client-rules.json');
const MD = `# PeakFuel Omega-3

Opening line one.

Opening line two.

Opening line three.

Opening line four.

Lowers your cholesterol naturally. The capsules are small.

Only 3 left at this price. The bottle is opaque.
`;
const doc = parseDocument(intake({ name: 'm.md', bytes: Buffer.from(MD) }));
function finding(quote, citation_id, id) {
  const offset = doc.canonicalText.indexOf(quote);
  const u = doc.units.find((x) => offset >= x.offset && offset < x.offset + x.text.length);
  return { id, citation_id, category: 'x', severity: rb.ruleById[citation_id].severity, state: 'shown', confidence: 0.9, offset, length: quote.length, unit_ids: [u.id], location: u.location, evidence_quote: quote, document_level: false };
}
const FINDINGS = () => [finding('Lowers your cholesterol naturally.', 'FDA-DIS-01', 'F1'), finding('Only 3 left at this price.', 'FTC-URG-01', 'F2')];
function report(store, company = 'PeakFuel', at = AT) {
  const detection = { findings: FINDINGS(), claims: [] };
  const fix = fixDocument(doc, detection, { rb, date: at });
  return buildReport({ doc, detection, fix, rb, channel: 'landing_page', documentName: 'm.md', requiredTexts, at, company, clientRules: store ? listChoices(store, company) : [] });
}
const card = (rep, rule) => rep.decisions.find((d) => d.rule_ids.includes(rule));

test('a choice is stored with the claim, decision, approved wording, date and who; companies are kept separate', () => {
  const store = tmpStore();
  const c = recordChoice(store, 'PeakFuel', { claim: 'Lowers your cholesterol naturally.', rule_ids: ['FDA-DIS-01'], decision: 'replace', approved_wording: 'Supports healthy cholesterol levels already within the normal range.*', date: AT, who: 'Ana (marketing)' });
  for (const k of ['id', 'claim', 'decision', 'approved_wording', 'date', 'who', 'type', 'rule_ids', 'status', 'history']) assert.ok(k in c, k);
  assert.equal(c.type, 'claim');
  assert.equal(c.status, 'active');
  assert.deepEqual(listChoices(store, 'peakfuel').map((x) => x.id), ['R001'], 'company names are not case-sensitive');
  assert.deepEqual(listChoices(store, 'Other Co'), [], 'never another company\'s choices');
  recordChoice(store, 'Other Co', { claim: 'Lowers your cholesterol naturally.', rule_ids: ['FDA-DIS-01'], decision: 'keep', date: AT, who: 'Ben' });
  assert.equal(listChoices(store, 'PeakFuel').length, 1);
  // The other company's "keep" never applies to PeakFuel's report.
  assert.equal(report(store, 'PeakFuel').kept_earlier.length, 0);
  // Required fields.
  assert.throws(() => recordChoice(store, 'PeakFuel', { claim: 'x y', rule_ids: [], decision: 'keep', date: AT }), MemoryError);
  assert.throws(() => recordChoice(store, 'PeakFuel', { claim: 'x y', rule_ids: [], decision: 'replace', date: AT, who: 'A' }), /approved wording/);
  assert.throws(() => recordChoice(store, '', { claim: 'x y', decision: 'keep', date: AT, who: 'A' }), /company/);
});

test('expiry: a choice older than 12 months, or made before its rule was last reviewed, is asked again', () => {
  const reviewed = rb.ruleById['FTC-URG-01'].last_reviewed;
  const base = { claim: 'Only 3 left at this price.', rule_ids: ['FTC-URG-01'], decision: 'keep', who: 'Ana' };
  assert.equal(choiceStatus({ ...base, date: `${reviewed}T12:00:00Z`, status: 'active' }, { at: AT, rb }).status, 'valid');
  assert.equal(choiceStatus({ ...base, date: '2025-11-01T00:00:00Z', status: 'active' }, { at: AT, rb }).status, 'expired');
  assert.equal(choiceStatus({ ...base, date: '2026-11-20T00:00:00Z', status: 'active' }, { at: AT, rb }).status, 'rule_reviewed');
  const store = tmpStore();
  recordChoice(store, 'PeakFuel', { ...base, date: '2025-11-01T00:00:00Z' });
  const rep = report(store);
  assert.equal(rep.kept_earlier.length, 0);
  assert.ok(card(rep, 'FTC-URG-01').reasons.some((r) => /more than 12 months old/.test(r) && /reference R001/.test(r)));
  // Exactly 12 months still applies; one day more does not.
  // (Tested without a rule, since this rule was reviewed within the last 12 months.)
  assert.equal(choiceStatus({ ...base, rule_ids: [], date: '2025-12-04T10:00:00Z', status: 'active' }, { at: AT, rb }).applies, true);
  assert.equal(choiceStatus({ ...base, rule_ids: [], date: '2025-12-03T09:00:00Z', status: 'active' }, { at: AT, rb }).status, 'expired');
});

test('an earlier "Keep as is" is applied (no text changes); undo brings the card back and keeps the history', () => {
  const store = tmpStore();
  const reviewed = rb.ruleById['FTC-URG-01'].last_reviewed;
  const c = recordChoice(store, 'PeakFuel', { claim: 'Only 3 left at this price.', rule_ids: ['FTC-URG-01'], decision: 'keep', date: `${reviewed}T12:00:00Z`, who: 'Ana' });
  const kept = report(store);
  assert.equal(kept.kept_earlier.length, 1);
  assert.equal(kept.kept_earlier[0].choice_id, c.id);
  assert.match(kept.kept_earlier[0].note, /To undo it, ask for choice R001 to be undone/);
  assert.ok(!card(kept, 'FTC-URG-01'));
  const undone = undoChoice(store, 'PeakFuel', c.id, { who: 'Ana', date: AT });
  assert.equal(undone.status, 'undone');
  assert.deepEqual(undone.history.map((h) => h.event), ['recorded', 'undone']);
  assert.equal(listChoices(store, 'PeakFuel').length, 1, 'nothing is deleted');
  const back = report(store);
  assert.equal(back.kept_earlier.length, 0);
  assert.ok(card(back, 'FTC-URG-01'), 'the card is asked again');
  assert.throws(() => undoChoice(store, 'PeakFuel', c.id, { who: 'Ana' }), /already undone/);
  assert.throws(() => undoChoice(store, 'Other Co', c.id, { who: 'Ana' }), /no choice R001 for Other Co/);
});

test('any other earlier choice is pre-selected on the card but never applied to the text', () => {
  const store = tmpStore();
  const wording = 'Supports healthy cholesterol levels already within the normal range.*';
  recordChoice(store, 'PeakFuel', { claim: 'Lowers your cholesterol naturally.', rule_ids: ['FDA-DIS-01'], decision: 'replace', approved_wording: wording, date: AT, who: 'Ana' });
  const rep = report(store);
  const c = card(rep, 'FDA-DIS-01');
  assert.equal(c.options[c.preselected].label, `Use your approved wording: “${wording}”`);
  assert.equal(c.options.filter((o) => o.recommended).length, 1, 'still exactly one recommended option');
  assert.match(c.earlier_choice.note, /pre-selected; nothing in your document changes until you confirm it/);
  assert.equal(rep.counts.fixed, 0);
  const html = reportHtml(rep);
  assert.match(html, /Your earlier choice:/);
  assert.match(html, new RegExp(`value="${c.preselected}" data-remember="on" checked`));
  // A newer choice on the same claim and rule replaces the older one.
  recordChoice(store, 'PeakFuel', { claim: 'Lowers your cholesterol naturally.', rule_ids: ['FDA-DIS-01'], decision: 'delete', option_label: 'Delete the disease reference', date: '2026-12-04T11:00:00Z', who: 'Ana' });
  assert.deepEqual(listChoices(store, 'PeakFuel').map((x) => x.status), ['replaced', 'active']);
  const rep2 = report(store, 'PeakFuel', '2026-12-04T12:00:00Z');
  const c2 = card(rep2, 'FDA-DIS-01');
  assert.equal(decisionOf(c2.options[c2.preselected].label), 'delete');
});

test('Accept all recommended: selects the recommended option on every card and remembers it; nothing in the document changes', () => {
  const store = tmpStore();
  const rep = report(store);
  const decisions = decisionsFrom(rep, { acceptAll: true });
  assert.equal(decisions.length, rep.decisions.length);
  assert.ok(decisions.every((d) => d.recommended && d.via === 'accept all recommended' && d.remember));
  const { recorded, log } = recordDecisions(store, 'PeakFuel', decisions, { who: 'Ana', at: AT, document: 'm.md' });
  assert.equal(log.length, rep.decisions.length);
  assert.equal(recorded.length, rep.decisions.reduce((n, d) => n + d.lines.filter((l) => l.quote).length, 0));
  assert.ok(recorded.every((r) => r.who === 'Ana' && r.date === AT && r.source.document === 'm.md'));
  assert.equal(findChoice(listChoices(store, 'PeakFuel'), { quote: 'Lowers your cholesterol naturally.', citation_ids: ['FDA-DIS-01'] }).decision, 'soften');
  // Next report: the softening choice is pre-selected, still a decision, no text changed.
  const next = report(store);
  assert.ok(card(next, 'FDA-DIS-01').earlier_choice);
  assert.equal(next.counts.fixed, 0);
});

test('"Keep as is" on a high-severity line is not remembered unless the box is ticked; per-card choices override Accept all', () => {
  const store = tmpStore();
  const rep = report(store);
  const high = card(rep, 'FDA-DIS-01');
  const keepIndex = high.options.findIndex((o) => o.label === 'Keep as is');
  const [d] = decisionsFrom(rep, { choose: { [high.id]: keepIndex } });
  assert.equal(d.decision, 'keep');
  assert.equal(d.remember, false);
  assert.equal(recordDecisions(store, 'PeakFuel', [d], { who: 'Ana', at: AT }).recorded.length, 0);
  const [ticked] = decisionsFrom(rep, { choose: { [high.id]: keepIndex }, remember: { [high.id]: true } });
  assert.equal(recordDecisions(store, 'PeakFuel', [ticked], { who: 'Ana', at: AT }).recorded.length, 1);
  // Accept all plus one override.
  const mixed = decisionsFrom(rep, { acceptAll: true, choose: { [high.id]: keepIndex } });
  assert.equal(mixed.find((x) => x.card_id === high.id).decision, 'keep');
  assert.ok(mixed.filter((x) => x.card_id !== high.id).every((x) => x.recommended));
  assert.throws(() => decisionsFrom(rep, { choose: { [high.id]: 9 } }), /there is no option 10/);
});

test('"always keep" phrases join the protected text', () => {
  const store = tmpStore();
  recordChoice(store, 'PeakFuel', { type: 'always_keep', claim: 'opaque bottle', decision: 'keep', date: AT, who: 'Ana' });
  assert.deepEqual(alwaysKeep(listChoices(store, 'PeakFuel')), ['opaque bottle']);
  assert.deepEqual(alwaysKeep(listChoices(store, 'Other Co')), []);
});
