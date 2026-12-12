// The edited-file step for confirmed choices: every applied edit passes the per-edit checks and gets an
// audit-log entry; a failing edit is dropped and becomes Needs decision. No model calls.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { intake, parseDocument } from '../src/index.js';
import { loadRulebook, requiredStatements } from '../src/rulebook.js';
import { fixDocument } from '../src/fix/index.js';
import { buildReport } from '../src/report/build.js';
import { recordChoice, listChoices } from '../src/memory/store.js';
import { decisionsFrom, recordDecisions } from '../src/memory/decide.js';
import { applyChoices, ApplyError, STATES, actionOf } from '../src/fix/apply.js';
import { readZip, text as zipText } from '../src/zip.js';

const rb = loadRulebook();
const requiredTexts = requiredStatements(rb).map((r) => r.text);
const AT = '2026-12-11T10:00:00Z';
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
const CLAIM = 'Lowers your cholesterol naturally.';
const URGENCY = 'Only 3 left at this price.';
const WORDING = 'Supports healthy cholesterol levels already within the normal range.';
function report({ clientRules = [], company = 'PeakFuel' } = {}) {
  const detection = { findings: [finding(CLAIM, 'FDA-DIS-01', 'F1'), finding(URGENCY, 'FTC-URG-01', 'F2')], claims: [] };
  const fix = fixDocument(doc, detection, { rb, date: AT });
  const rep = buildReport({ doc, detection, fix, rb, channel: 'landing_page', documentName: 'm.md', requiredTexts, at: AT, company, clientRules });
  // The wording step's output on the softening option (as src/rewrite/index.js attaches it).
  const opt = rep.decisions.find((d) => d.rule_ids.includes('FDA-DIS-01')).options.find((o) => /^Replace/.test(o.label));
  Object.assign(opt, { rewrite: WORDING, rewrite_for: CLAIM, rewrite_status: 'written and checked' });
  return rep;
}
const cardOf = (rep, rule) => rep.decisions.find((d) => d.rule_ids.includes(rule));
const choose = (rep, rule, labelRe, extra = {}) => { const c = cardOf(rep, rule); return { card: c.number, label: c.label, option: c.options.find((o) => labelRe.test(o.label)).label, who: 'Ana (marketing)', at: AT, via: 'chosen', ...extra }; };
const text = (r) => r.out.text;

test('a confirmed wording replaces the line; the edit passes the per-edit checks and has an audit-log entry with who decided', () => {
  const rep = report();
  const r = applyChoices(doc, rep, [choose(rep, 'FDA-DIS-01', /^Replace/)], { rb, date: AT });
  assert.ok(r.out, 'an edited file is produced');
  assert.match(text(r), new RegExp(WORDING.replace(/[.]/g, '\\.')));
  assert.ok(!text(r).includes(CLAIM));
  assert.match(text(r), /The capsules are small\./, 'the rest of the paragraph is untouched');
  assert.match(text(r), /Only 3 left at this price\./, 'an undecided card changes nothing');
  assert.equal(r.verification.ok, true);
  assert.equal(r.edits.length, 1);
  assert.equal(r.auditLog.length, 1);
  const a = r.auditLog[0];
  assert.equal(a.edit_id, r.edits[0].id);
  assert.equal(a.before, CLAIM); assert.equal(a.after, WORDING);
  assert.equal(a.who_decided, 'Ana (marketing)');
  assert.equal(a.state, STATES.changed);
  assert.match(a.recheck, /pending/);
  assert.equal(cardOf(rep, 'FTC-URG-01').number, r.outcomes.find((o) => o.state === STATES.needs_decision).card);
  assert.equal(r.summary.lines_changed, 1);
  // Re-parsing the output gives the intended text (round trip).
  const again = parseDocument(intake({ name: 'm.md', bytes: Buffer.from(text(r)) }));
  assert.ok(again.units.some((u) => u.text.trim() === WORDING));
});

test('"Remove the line" deletes the sentence, its number included; "Keep as is" changes nothing', () => {
  const rep = report();
  const r = applyChoices(doc, rep, [choose(rep, 'FTC-URG-01', /^Remove the line/), choose(rep, 'FDA-DIS-01', /^Keep as is/)], { rb, date: AT });
  assert.ok(r.out);
  assert.match(text(r), /\n\nThe bottle is opaque\.\n$/);
  assert.match(text(r), /Lowers your cholesterol naturally\./);
  assert.equal(r.outcomes.find((o) => o.card === cardOf(rep, 'FDA-DIS-01').number).state, STATES.kept);
  assert.equal(r.auditLog.length, 1);
  assert.deepEqual(r.auditLog[0].removed_numbers, ['3']);
});

test('a failing edit is dropped and becomes Needs decision with the reason; the other edits are re-verified and kept', () => {
  const rep = report();
  // The client protected the claim's wording, so replacing it fails the protected-text check.
  const r = applyChoices(doc, rep, [choose(rep, 'FDA-DIS-01', /^Replace/), choose(rep, 'FTC-URG-01', /^Remove the line/)],
    { rb, date: AT, extraProtected: ['Lowers your cholesterol'] });
  assert.equal(r.verification.dropped.length, 1);
  const claim = r.outcomes.find((o) => o.card === cardOf(rep, 'FDA-DIS-01').number);
  assert.equal(claim.state, STATES.needs_decision);
  assert.match(claim.lines[0].reason, /failed our checks and was dropped: .*protected/);
  assert.equal(r.edits.length, 1, 'the deletion is kept');
  assert.equal(r.auditLog.length, 1, 'no audit-log entry for a dropped edit');
  assert.match(text(r), /Lowers your cholesterol naturally\./);
  assert.ok(!text(r).includes(URGENCY));
  // Wording that adds a number is never applied.
  const r2 = applyChoices(doc, rep, [choose(rep, 'FDA-DIS-01', /^Replace/, { approved_wording: 'Supports healthy cholesterol in 2 weeks.' })], { rb, date: AT });
  assert.equal(r2.out, null);
  assert.match(r2.outcomes.find((o) => o.option).lines[0].reason, /adds or changes a number \(2 weeks\)/);
  // Wording that uses a word this tool never writes.
  const r3 = applyChoices(doc, rep, [choose(rep, 'FDA-DIS-01', /^Replace/, { approved_wording: 'Our approved cholesterol support formula.' })], { rb, date: AT });
  assert.equal(r3.out, null);
  assert.match(r3.outcomes.find((o) => o.option).lines[0].reason, /never writes/);
});

test('choices are applied only to the document that was reviewed; a choice without "who" is refused', () => {
  const rep = report();
  const other = parseDocument(intake({ name: 'm.md', bytes: Buffer.from(MD.replace('small', 'tiny')) }));
  assert.throws(() => applyChoices(other, rep, [choose(rep, 'FTC-URG-01', /^Remove the line/)], { rb }), ApplyError);
  const old = { ...rep, meta: { ...rep.meta, document_sha256: undefined } };
  assert.throws(() => applyChoices(doc, old, [], { rb }), /produce the report again/);
  const noWho = { ...choose(rep, 'FTC-URG-01', /^Remove the line/), who: '' };
  assert.throws(() => applyChoices(doc, rep, [noWho], { rb }), /who made the choice/);
});

test('a choice that needs the client\'s own wording, or a later choice, is handled as the log says', () => {
  const rep = report();
  const r = applyChoices(doc, rep, [choose(rep, 'FDA-DIS-01', /^Replace/, { option: 'Replace with your own wording' })], { rb, date: AT });
  assert.equal(r.out, null);
  assert.match(r.outcomes.find((o) => o.card === cardOf(rep, 'FDA-DIS-01').number).lines[0].reason, /not on this card/);
  assert.equal(actionOf({ label: 'Rename the product' }, {}).type, 'own_edit');
  assert.equal(actionOf({ label: 'Confirm the claim is true' }, {}).type, 'keep');
  // The latest entry for a card wins.
  const r2 = applyChoices(doc, rep, [choose(rep, 'FTC-URG-01', /^Remove the line/), choose(rep, 'FTC-URG-01', /^Keep as is/)], { rb, date: AT });
  assert.equal(r2.out, null);
  assert.equal(r2.outcomes.find((o) => o.card === cardOf(rep, 'FTC-URG-01').number).state, STATES.kept);
  assert.equal(actionOf({ label: 'Remove the symptom language or reword to a normal-function benefit' }, {}).type, 'own_edit');
  assert.equal(actionOf({ label: 'Delete the disease reference' }, {}).type, 'delete_phrase');
});

test('a remembered choice other than "Keep as is" is pre-selected but never applied until the client confirms it', () => {
  const store = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'apply-')), 'client-rules.json');
  recordChoice(store, 'PeakFuel', { claim: CLAIM, rule_ids: ['FDA-DIS-01'], decision: 'replace', approved_wording: WORDING, date: '2026-12-01T09:00:00Z', who: 'Ana (marketing)' });
  const rep = report({ clientRules: listChoices(store, 'PeakFuel') });
  const c = cardOf(rep, 'FDA-DIS-01');
  assert.ok(c.earlier_choice, 'the earlier choice is shown');
  assert.match(c.options[c.preselected].label, /^Use your approved wording/, 'and pre-selected');
  assert.equal(rep.kept_earlier.length, 0, 'not applied by the report');
  // Applying with no confirmation in the decisions log changes nothing.
  const r = applyChoices(doc, rep, [], { rb, date: AT });
  assert.equal(r.out, null);
  assert.equal(r.edits.length, 0);
  assert.equal(r.auditLog.length, 0);
  const o = r.outcomes.find((x) => x.card === c.number);
  assert.equal(o.state, STATES.needs_decision);
  assert.match(o.reason, /pre-selected but not applied; confirm it/);
  // Once the client confirms (here via "Accept all recommended" on that card choice), it is applied.
  const decisions = decisionsFrom(rep, { choose: { [c.id]: { option: c.preselected } } });
  const { log } = recordDecisions(path.join(path.dirname(store), 'other.json'), 'PeakFuel', decisions, { who: 'Ana (marketing)', at: AT });
  const r2 = applyChoices(doc, rep, log, { rb, date: AT });
  assert.ok(r2.out);
  assert.match(text(r2), /Supports healthy cholesterol levels already within the normal range\./);
  assert.equal(r2.auditLog[0].who_decided, 'Ana (marketing)');
});

test('in a Word file the confirmed wording is a tracked change and passes the same checks', () => {
  const bytes = fs.readFileSync('tests/seeded/creatine-12-repeated-hedged-claim/document.docx');
  const wd = parseDocument(intake({ name: 'document.docx', bytes }));
  const q = 'Creatine may help you build muscle with every workout.';
  const offset = wd.canonicalText.indexOf(q);
  const u = wd.units.find((x) => offset >= x.offset && offset < x.offset + x.text.length);
  const detection = { findings: [{ id: 'F1', citation_id: 'FTC-SUB-03', category: 'x', severity: 'high', state: 'shown', confidence: 0.9, offset, length: q.length, unit_ids: [u.id], location: u.location, evidence_quote: q, document_level: false }], claims: [] };
  const fix = fixDocument(wd, detection, { rb, date: AT });
  const rep = buildReport({ doc: wd, detection, fix, rb, channel: 'landing_page', documentName: 'document.docx', requiredTexts, at: AT });
  const c = rep.decisions[0];
  const wording = 'Creatine may help you build muscle with resistance training.';
  const r = applyChoices(wd, rep, [{ card: c.number, option: c.options[0].label, approved_wording: wording, who: 'Ana', at: AT, via: 'chosen' }], { rb, date: AT });
  assert.ok(r.out, JSON.stringify(r.verification));
  const xml = zipText(readZip(r.out.bytes), 'word/document.xml');
  assert.match(xml, /<w:ins [^>]*>[\s\S]*?resistance training\.<\/w:t>/, 'the new wording is a tracked insertion');
  assert.match(xml, /<w:del [^>]*>[\s\S]*?every workout\.<\/w:delText>/, 'the old wording is a tracked deletion');
  const again = parseDocument(intake({ name: 'document.docx', bytes: r.out.bytes }));
  assert.ok(again.canonicalText.includes(wording));
  assert.equal(r.auditLog.length, 1);
});

test('an edit from the client\'s own wording says, next to it, that it is not re-checked yet; suggested wording does not', async () => {
  const { OWN_WORDING_NOTE } = await import('../src/fix/apply.js');
  const { applyReportHtml } = await import('../src/report/apply-html.js');
  const { reportHtml } = await import('../src/report/html.js');
  const rep = report();
  const own = 'Our capsules fit easily into a morning routine.';
  const r = applyChoices(doc, rep, [choose(rep, 'FDA-DIS-01', /^Replace/, { approved_wording: own })], { rb, date: AT });
  assert.ok(r.out);
  const line = r.outcomes.flatMap((o) => o.lines).find((l) => l.edit_id);
  assert.equal(line.own_wording, true);
  assert.equal(line.note, OWN_WORDING_NOTE);
  assert.match(OWN_WORDING_NOTE, /Not re-checked yet/);
  assert.equal(r.auditLog[0].note, OWN_WORDING_NOTE);
  const html = applyReportHtml(r, { document: 'm.md' });
  assert.ok(html.includes(`“${own}”<br><span class="own"><b>${OWN_WORDING_NOTE}</b>`), 'the note sits next to the edit');
  assert.match(html, /1 edit\(s\) use your own wording and are not re-checked yet/);
  // The tool's own suggested wording carries no "your own wording" note.
  const r2 = applyChoices(doc, rep, [choose(rep, 'FDA-DIS-01', /^Replace/)], { rb, date: AT });
  assert.ok(!r2.outcomes.flatMap((o) => o.lines).some((l) => l.own_wording));
  assert.ok(!applyReportHtml(r2).includes(OWN_WORDING_NOTE));
  // In the main report, an option that uses the client's approved wording says so too.
  const store = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'apply-')), 'client-rules.json');
  recordChoice(store, 'PeakFuel', { claim: CLAIM, rule_ids: ['FDA-DIS-01'], decision: 'replace', approved_wording: own, date: '2026-12-01T09:00:00Z', who: 'Ana (marketing)' });
  const main = reportHtml(report({ clientRules: listChoices(store, 'PeakFuel') }));
  const at = main.indexOf('Use your approved wording');
  assert.ok(at > 0);
  assert.match(main.slice(at, main.indexOf('</label>', at)), /Your own wording\. Not re-checked yet\./);
});
