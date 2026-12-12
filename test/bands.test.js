// Step 8 part 4 (code only, no model calls): the page's claims compared with the company's claim ledger.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { intake, parseDocument } from '../src/index.js';
import { addSource } from '../src/sources/store.js';
import { addEntry, recordMatch, listMatchDecisions } from '../src/sources/ledger.js';
import { LABELS, MATCH_NOTE, differences, overlap, compareWithSources, isGenericPopulation } from '../src/sources/bands.js';
import { sourcesRecord } from '../src/report/run.js';
import { loadRulebook } from '../src/rulebook.js';
import { fixDocument } from '../src/fix/index.js';
import { buildReport, SOURCES_BANNER, RULES_ONLY_BANNER, notChecked } from '../src/report/build.js';
import { reportHtml } from '../src/report/html.js';

const AT = '2026-12-12T12:00:00Z';
const rb = loadRulebook();
const FORBIDDEN = /\b(green|approved|compliant|safe)\b/i;
const QUOTE = 'In trained adults, creatine with resistance training may help increase lean muscle mass';
const S = {
  exact: `${QUOTE}.`,
  reworded: 'Creatine increases lean muscle mass in trained adults doing resistance training.',
  dose: 'Take 3 to 5 g a day with water.',
  disease: 'PeakFuel Creatine cures arthritis.',
  other: 'Our tub has a screw-top lid for easy travel.',
};
const PAGE = `# PeakFuel Creatine\n\n${S.exact}\n\n${S.reworded}\n\n${S.dose}\n\n${S.disease}\n\n${S.other}\n\n${S.exact}\n`;
const doc = parseDocument(intake({ name: 'page.md', bytes: Buffer.from(PAGE) }));
const unitsOf = (t) => doc.units.filter((u) => u.text.trim() === t);
const claims = [['exact', 'structure_function'], ['reworded', 'structure_function'], ['dose', 'dose'], ['disease', 'disease'], ['other', 'structure_function']]
  .flatMap(([k, type]) => unitsOf(S[k]).map((u) => ({ unit_id: u.id, claim_type: type })));

function store() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bands-'));
  addSource(root, 'PeakFuel', { name: 'brief.txt', bytes: Buffer.from(`${QUOTE} (Kreider et al., 2017).\n\nTake 3 to 5 g a day with water.\n`), kind: 'research_brief', who: 'Ana', at: AT });
  addEntry(root, 'PeakFuel', { claim_text: 'Creatine may help trained adults increase lean muscle mass with resistance training.', source_id: 'S001', source_quote: QUOTE, population: 'trained adults' }, { who: 'Ana', at: AT });
  addEntry(root, 'PeakFuel', { claim_text: 'Take 3 to 5 g a day.', source_id: 'S001', source_quote: 'Take 3 to 5 g a day', dose_or_condition: '3 to 5 g a day' }, { who: 'Ana', at: AT });
  return root;
}
function report(root, company = 'PeakFuel', findings = []) {
  const detection = { findings, claims };
  const fix = fixDocument(doc, detection, { rb });
  return buildReport({ doc, detection, fix, rb, channel: 'landing_page', documentName: 'page.md', requiredTexts: [], at: AT, sources: sourcesRecord(root, company) });
}
const row = (rep, k) => rep.claims_and_sources.find((r) => r.claim === S[k]);

test('labels: three plain results; a wording match always says it is not a judgement of the evidence', () => {
  assert.deepEqual(LABELS, { matches: "Matches your source's wording", check: 'Check this against your source', possible: 'Check this against your source: possible match', none: 'No matching source' });
  assert.equal(MATCH_NOTE, 'This does not say your source is enough evidence');
  const rep = report(store());
  assert.equal(rep.claims_and_sources.length, 5, 'one row per claim: the sentence on two lines is listed once');
  const ex = row(rep, 'exact');
  assert.equal(ex.lines.length, 2);
  assert.deepEqual([ex.label, ex.note, ex.matched_by, ex.entry.id, ex.reasons], [LABELS.matches, MATCH_NOTE, 'wording', 'L001', []]);
  for (const r of rep.claims_and_sources.filter((x) => x.label === LABELS.matches)) assert.equal(r.note, MATCH_NOTE);
  const html = reportHtml(rep);
  assert.match(html, /Matches your source's wording<\/b><br><small><b>This does not say your source is enough evidence\.<\/b>/);
  assert.equal(rep.meta.mode, SOURCES_BANNER);
  assert.match(rep.not_checked[0], /by wording only[\s\S]*Whether a source is enough evidence for a claim is not judged/);
});

test('check against your source: marketing copy, an added benefit, a dropped hedge, a missing group or dose, a new number, a high-severity line', () => {
  const rep = report(store());
  const dose = row(rep, 'dose');
  assert.equal(dose.label, LABELS.check);
  assert.deepEqual(dose.reasons, ['your source for this is marketing copy, not a cited study or label fact']);
  const e = { claim_text: 'Creatine may help trained adults increase lean muscle mass.', source_quote: QUOTE, population: 'trained adults', dose_or_condition: '3 to 5 g a day', source_strength: 'cited_study' };
  const r = differences('Creatine increases lean muscle mass and endurance in 2 weeks.', e);
  assert.ok(r.some((x) => /says "endurance"/.test(x)), 'an added benefit');
  assert.ok(r.some((x) => /drops "may", "help"/.test(x)), 'a dropped hedge');
  assert.ok(r.some((x) => /leaves out who it is for/.test(x)));
  assert.ok(r.some((x) => /leaves out dose or condition/.test(x)));
  assert.ok(r.some((x) => /has 2 weeks, which your source does not/.test(x)), 'a new number');
  const high = report(store(), 'PeakFuel', [{ id: 'F1', citation_id: 'FTC-SUB-03', severity: 'high', state: 'shown', unit_ids: [unitsOf(S.exact)[0].id], evidence_quote: S.exact, offset: unitsOf(S.exact)[0].offset, length: S.exact.length, location: unitsOf(S.exact)[0].location, confidence: 0.9 }]);
  assert.equal(row(high, 'exact').label, LABELS.check);
  assert.match(row(high, 'exact').reasons.join(), /high-severity issue/);
});

test('no matching source: a disease claim whatever the source, and a claim with nothing in common with the ledger', () => {
  const rep = report(store());
  assert.equal(row(rep, 'disease').label, LABELS.none);
  assert.match(row(rep, 'disease').reasons[0], /disease claim cannot be used for a supplement/);
  assert.equal(row(rep, 'other').label, LABELS.none);
});

test('possible match by word overlap: only a suggestion; the client confirms or rejects it, recorded with who and when', () => {
  const root = store();
  assert.ok(overlap(S.reworded, 'Creatine may help trained adults increase lean muscle mass with resistance training.').possible);
  assert.ok(!overlap(S.other, 'Take 3 to 5 g a day.').possible);
  let rw = row(report(root), 'reworded');
  assert.equal(rw.label, LABELS.possible);
  assert.equal(rw.entry, null, 'never matched automatically');
  assert.deepEqual(rw.possible.map((p) => p.id), ['L001']);
  assert.deepEqual(rw.options.map((o) => o.decision), ['confirmed', 'rejected']);
  // Confirmed: now a match by the client's confirmation; the differences from the source are listed.
  const m = recordMatch(root, 'PeakFuel', { claim: S.reworded, entry_id: 'L001', decision: 'confirmed' }, { who: 'Ana (marketing)', at: AT });
  assert.deepEqual([m.who, m.at, m.decision], ['Ana (marketing)', AT, 'confirmed']);
  rw = row(report(root), 'reworded');
  assert.deepEqual([rw.label, rw.matched_by, rw.entry.id], [LABELS.check, 'your confirmation', 'L001']);
  assert.match(rw.reasons.join(), /drops "may", "help"/);
  // The client checked it against the source: recorded, and only then it reads as matching.
  recordMatch(root, 'PeakFuel', { claim: S.reworded, entry_id: 'L001', decision: 'accepted' }, { who: 'Ana (marketing)', at: AT });
  rw = row(report(root), 'reworded');
  assert.deepEqual([rw.label, rw.note, rw.confirmed], [LABELS.matches, MATCH_NOTE, { who: 'Ana (marketing)', at: AT }]);
  assert.match(reportHtml(report(root)), /Confirmed by Ana \(marketing\), 2026-12-12T12:00:00Z/);
  // Rejected on a fresh store: the suggestion is not offered again.
  const r2 = store();
  recordMatch(r2, 'PeakFuel', { claim: S.reworded, entry_id: 'L001', decision: 'rejected' }, { who: 'Ana', at: AT });
  assert.equal(row(report(r2), 'reworded').label, LABELS.none);
  assert.equal(listMatchDecisions(r2, 'PeakFuel').length, 1);
  assert.throws(() => recordMatch(r2, 'PeakFuel', { claim: S.reworded, entry_id: 'L001', decision: 'yes' }, { who: 'Ana', at: AT }), /must be one of/);
  assert.throws(() => recordMatch(r2, 'PeakFuel', { claim: S.reworded, entry_id: 'L001', decision: 'confirmed' }, { at: AT }), /who made the choice/);
  assert.throws(() => recordMatch(r2, 'Rival Labs', { claim: S.reworded, entry_id: 'L001', decision: 'confirmed' }, { who: 'Bo', at: AT }), /not found for this company/);
});

test('an acceptance is tied to the source version: a new version of the source asks again', async () => {
  const { addSourceAndRecheck } = await import('../src/sources/ledger.js');
  const root = store();
  recordMatch(root, 'PeakFuel', { claim: S.dose, entry_id: 'L002', decision: 'accepted' }, { who: 'Ana', at: AT });
  assert.equal(row(report(root), 'dose').label, LABELS.matches);
  addSourceAndRecheck(root, 'PeakFuel', { name: 'brief.txt', bytes: Buffer.from(`${QUOTE} (Kreider et al., 2017).\n\nTake 3 to 5 g a day with water or juice.\n`) }, { who: 'Ana', at: AT, kind: 'research_brief' });
  assert.equal(row(report(root), 'dose').label, LABELS.check);
});

test('"Green", "approved", "compliant" and "safe" never appear in what the tool writes about claims and sources', () => {
  const root = store();
  recordMatch(root, 'PeakFuel', { claim: S.reworded, entry_id: 'L001', decision: 'confirmed' }, { who: 'Ana', at: AT });
  const rep = report(root);
  const ours = [...Object.values(LABELS), MATCH_NOTE, SOURCES_BANNER, notChecked({ sourcesUsed: true })[0],
    ...rep.claims_and_sources.flatMap((r) => [r.label, r.note || '', ...r.reasons, ...r.options.map((o) => o.label)])];
  for (const t of ours) assert.doesNotMatch(t, FORBIDDEN, t);
  const html = reportHtml(rep);
  const section = html.slice(html.indexOf('<h2>Claims and your sources'), html.indexOf('<h2>Left untouched'));
  assert.ok(section.length > 100);
  assert.doesNotMatch(section, FORBIDDEN);
  assert.doesNotMatch(rep.meta.mode, FORBIDDEN);
});

test('another company\'s ledger is never used: its report stays in Rules-only mode with no claims-and-sources list', () => {
  const root = store();
  const rep = report(root, 'Rival Labs');
  assert.deepEqual(rep.claims_and_sources, []);
  assert.equal(rep.meta.mode, RULES_ONLY_BANNER);
  assert.doesNotMatch(reportHtml(rep), /Claims and your sources|brief\.txt|lean muscle mass \(/);
  // The comparison itself takes only the entries it is given, and never changes the document.
  const before = doc.canonicalText;
  compareWithSources({ doc, claims, entries: [] });
  assert.equal(doc.canonicalText, before);
});

test('a generic "who it is for" such as "General adult population" is no restriction; a named group still is', () => {
  const quote = 'Omega-3 fatty acids are incorporated into cell membranes throughout the body.';
  const entry = (population) => ({ claim_text: quote, source_quote: quote, source_paragraph: quote, population, dose_or_condition: null, source_strength: 'label_fact' });
  for (const p of ['General adult population', 'General population', 'Adults', 'All adults']) {
    assert.ok(isGenericPopulation(p), p);
    assert.deepEqual(differences(quote, entry(p)), [], p);
  }
  for (const p of ['Adults 19+', 'Older adults performing resistance training', 'Vegetarians', 'Healthy individuals']) {
    assert.ok(!isGenericPopulation(p), p);
    assert.match(differences(quote, entry(p)).join(' '), /leaves out who it is for/, p);
  }
});
