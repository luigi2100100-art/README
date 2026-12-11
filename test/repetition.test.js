// Fix 1 (owner decision 2026-12-11): a sentence on 3 or more lines is a repetition finding raised by code (no per-line
// model vote; the model only says whether it is a health claim), and lines carrying the same claim join its card
// whatever their own second check said. A disease claim never joins or merges with another kind. No network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './helpers.js';
import { intake, parseDocument } from '../src/index.js';
import { loadRulebook, requiredStatements } from '../src/rulebook.js';
import { detectDocument, gate } from '../src/detect/detect.js';
import { repeatedSentences, raiseRepetition, joinSameClaim, undoJoins, pieceOf, isRunningCopy } from '../src/detect/repetition.js';
import { reportRuns } from '../src/report/run.js';
import { reportHtml } from '../src/report/html.js';
import os from 'node:os';
import { restate } from '../src/detect/adjudicate.js';
import { REPEAT_SYSTEM, repeatSchema } from '../src/detect/prompts.js';
import { fixDocument } from '../src/fix/index.js';
import { buildReport } from '../src/report/build.js';
import { rewriteTargets } from '../src/rewrite/index.js';
import { loadDoc, testSetItems } from '../src/detect/run.js';

const rb = loadRulebook();
const requiredTexts = requiredStatements(rb).map((r) => r.text);
const AT = '2026-12-11T20:00:00Z';
const FDA = 'These statements have not been evaluated by the Food and Drug Administration.';
const MD = `# PeakFuel Magnesium

## Evening

It may help you unwind at night.

Our powder mixes fast. It may help you unwind at night.

## Shipping

Free shipping on all orders over forty dollars.

Free shipping on all orders over forty dollars.

Free shipping on all orders over forty dollars.

Lee et al. 2020 sleep review.

Lee et al. 2020 sleep review.

Lee et al. 2020 sleep review.

## Research

It may help you unwind at night, as one small study suggests (Lee et al., 2020).

## Mind

It calms a busy mind.

Many users say it calms a busy mind before bed.

Every scoop calms a busy mind.

Magnesium calms a busy mind and eases symptoms of insomnia.

${FDA}

${FDA}

${FDA}
`;
const doc = parseDocument(intake({ name: 'rep.md', bytes: Buffer.from(MD) }));
const unitsWith = (t) => doc.units.filter((u) => u.text.includes(t));
const allIds = new Set(doc.units.map((u) => u.id));

let fid = 0;
function f(quote, citation_id, nth = 0, extra = {}) {
  let offset = -1;
  for (let k = 0; k <= nth; k++) offset = doc.canonicalText.indexOf(quote, offset + 1);
  assert.notEqual(offset, -1, quote);
  const u = doc.units.find((x) => offset >= x.offset && offset < x.offset + x.text.length);
  const rec = rb.ruleById[citation_id] || rb.patterns.find((p) => p.id === citation_id);
  return { id: `F${String(++fid).padStart(3, '0')}`, pass: 2, model: 'stand-in', citation_id, kind: 'rule', category: rec.category, severity: rec.severity, state: 'shown', confidence: 0.8, offset, length: quote.length, unit_ids: [u.id], location: u.location, evidence_quote: quote, why: 'test', document_level: false, ...extra };
}
/** A stand-in for the repetition question only: answers by sentence. */
function repeatLLM(answer) {
  const calls = [];
  return { calls, async call(task, req) { calls.push({ task, req }); return answer(req); } };
}

test('repeated sentences: 3 or more lines (whole line or inside a longer one); never citations or required statements; 2 is not enough', () => {
  const g = repeatedSentences(doc, requiredTexts);
  const unwind = g.find((x) => x.key === 'it may help you unwind at night');
  assert.ok(unwind, 'found');
  assert.equal(unwind.units.length, 3, 'whole line, inside a longer line, and next to the source');
  assert.ok(g.some((x) => x.key.startsWith('free shipping')), 'without claim labels every repeated line counts');
  assert.ok(!g.some((x) => /lee et al/.test(x.key)), 'a source citation is never a repetition');
  assert.ok(!g.some((x) => /food and drug/.test(x.key)), 'the required statement is never a repetition');
  assert.ok(!g.some((x) => /calms a busy mind/.test(x.key)), 'no single line wording appears 3 times');
  // Only claim lines are counted when pass 1 labels are given.
  const claims = new Set(doc.units.filter((u) => !/shipping/i.test(u.text)).map((u) => u.id));
  assert.ok(!repeatedSentences(doc, requiredTexts, claims).some((x) => x.key.startsWith('free shipping')));
  // A series file counts each post on its own.
  const series = parseDocument(intake({ name: 's.md', bytes: Buffer.from('# Series\n\n## Post 1\n\nIt may help you unwind at night.\n\n## Post 2\n\nIt may help you unwind at night.\n\n## Post 3\n\nIt may help you unwind at night.\n\n## Post 4\n\nIt may help you unwind at night. Sleep well.\n\nIt may help you unwind at night.\n\nIt may help you unwind at night!\n') }));
  assert.equal(pieceOf(series, series.units.find((u) => u.text.includes('unwind'))), 'piece:post 1');
  const sg = repeatedSentences(series, requiredTexts);
  assert.equal(sg.length, 1); assert.equal(sg[0].units.length, 3, 'three times within Post 4 only');
});

test('the repetition finding is raised by code on every line; one model question per sentence, no per-line vote', async () => {
  const out = { findings: [], discarded: [], needsDecision: [] };
  const record = (x) => gate(doc, rb, x, out);
  // The model's own per-line repetition finding is replaced by the code finding.
  record({ pass: 5, citation_id: 'PAT-08', unit_ids: [unitsWith('It may help you unwind at night.')[0].id], evidence_quote: 'It may help you unwind at night.', why: 'repeated', confidence: 0.4, model: 'stand-in' });
  const llm = repeatLLM((req) => ({ ok: true, model: 'stand-in', data: { health_claim: /unwind/.test(req.user), why: 'Test answer.' } }));
  const notes = await raiseRepetition(doc, out, { llm, record, requiredTexts, claimIds: allIds });
  assert.equal(llm.calls.length, 4, 'two calls per repeated sentence (unwind, shipping)');
  assert.ok(llm.calls.every((c) => c.task === 'adjudicate' && c.req.system === REPEAT_SYSTEM));
  assert.deepEqual(llm.calls.map((c) => c.req.cacheTag), ['repeat-run-1', 'repeat-run-2', 'repeat-run-1', 'repeat-run-2'], 'two separate runs, not one cached answer');
  assert.deepEqual(llm.calls[0].req.schema, repeatSchema());
  assert.ok(llm.calls.every((c) => !/S\d+ \(/.test(c.req.user)), 'the sentence is asked about once, not line by line');
  const unwind = out.findings.filter((x) => x.citation_id === 'PAT-08' && /unwind/i.test(x.evidence_quote));
  assert.equal(unwind.length, 3);
  assert.ok(unwind.every((x) => x.model === 'code' && x.pass === 'code-repeat' && x.state === 'shown' && x.confidence === 1));
  assert.equal(new Set(unwind.map((x) => x.claim_group)).size, 1, 'one claim group');
  assert.ok(out.discarded.some((d) => d.reason === 'replaced by the code repetition check'));
  const ship = out.findings.filter((x) => /shipping/i.test(x.evidence_quote));
  assert.equal(ship.length, 3);
  assert.ok(ship.every((x) => x.state === 'set_aside'), 'not a health claim: set aside');
  assert.equal(notes.find((n) => /unwind/i.test(n.sentence)).health_claim, true);
  // An answer that fails validation: the lines stay shown (uncertain means shown) and a Needs decision item is logged.
  const out2 = { findings: [], discarded: [], needsDecision: [] };
  const bad = repeatLLM(() => ({ ok: false, reason: 'failed validation after 2 retries' }));
  await raiseRepetition(doc, out2, { llm: bad, record: (x) => gate(doc, rb, x, out2), requiredTexts, claimIds: allIds });
  assert.ok(out2.findings.filter((x) => x.citation_id === 'PAT-08').every((x) => x.state === 'shown'));
  assert.ok(out2.needsDecision.some((n) => n.pass === 'repeat'));
});

test('detection raises the repetition finding by code (wired into Stage 3)', async () => {
  const calls = [];
  const llm = { async call(task, req) {
    calls.push({ task, system: req.system });
    if (req.system === REPEAT_SYSTEM) return { ok: true, model: 'stand-in', data: { health_claim: true, why: 'An effect on sleep.' } };
    if (req.schema?.properties?.claims) return { ok: true, model: 'stand-in', data: { claims: [...req.user.matchAll(/^(S\d+) /gm)].map((m) => ({ sentence: m[1], claim_type: 'structure_function' })) } };
    return { ok: true, model: 'stand-in', data: { findings: [] } };
  } };
  const r = await detectDocument(doc, { llm, rb, channel: 'landing_page' });
  const rep = r.findings.filter((x) => x.pass === 'code-repeat' && x.state === 'shown');
  assert.equal(rep.length, 3 + 3, 'unwind (3 lines) and shipping (3 lines; the stand-in says health claim)');
  assert.ok(rep.every((x) => /^F\d{3}$/.test(x.id)));
  assert.equal(calls.filter((c) => c.system === REPEAT_SYSTEM).length, 4, 'two runs for each of the two sentences');
  assert.equal(r.repetition.length, 2);
});

test('lines carrying the same claim join its card whatever their own second check said; a disease line never joins', () => {
  const lead = f('calms a busy mind', 'FTC-SUB-01', 0);
  const rejected = f('calms a busy mind', 'FTC-SUB-01', 1, { state: 'set_aside', adjudication: { verdict: 'reject', confidence: 0.8 } });
  const disease = f('eases symptoms of insomnia', 'FDA-DIS-01');
  const result = { findings: [lead, rejected, disease], claims: [] };
  joinSameClaim(doc, result);
  assert.equal(rejected.state, 'shown', 'the rejected line joins');
  assert.equal(rejected.join.prior_state, 'set_aside');
  const added = result.findings.filter((x) => x.pass === 'code-join');
  assert.equal(added.length, 1, 'the line with no finding gets one');
  assert.match(added[0].evidence_quote, /calms a busy mind/);
  assert.ok(unitsWith('Every scoop')[0].id === added[0].unit_ids[0]);
  assert.equal(added[0].model, 'code');
  assert.ok(!result.findings.some((x) => x.unit_ids[0] === disease.unit_ids[0] && x.citation_id === 'FTC-SUB-01'), 'the disease line is not joined');
  assert.equal(new Set([lead, rejected, added[0]].map((x) => x.claim_group)).size, 1);
  // Idempotent, and undone cleanly.
  joinSameClaim(doc, result);
  assert.equal(result.findings.filter((x) => x.pass === 'code-join').length, 1);
  undoJoins(result);
  assert.equal(rejected.state, 'set_aside');
  assert.equal(result.findings.length, 3);
  assert.ok(!lead.claim_group);
  // On saved results, restate re-derives states from the verdicts and joins again (no model calls).
  const saved = { findings: [f('calms a busy mind', 'FTC-SUB-01', 0, { adjudication: { verdict: 'confirm', confidence: 0.9 } }), f('calms a busy mind', 'FTC-SUB-01', 1, { adjudication: { verdict: 'reject', confidence: 0.9 } })], claims: [] };
  for (let k = 0; k < 2; k++) {
    restate(doc, saved, rb);
    // No disease finding on the insomnia line here, so it carries the same claim too: 4 lines.
    assert.equal(saved.findings.filter((x) => x.state === 'shown').length, 4, `restate run ${k + 1}`);
  }
});

test('joined lines are one card even with different claim types; a disease claim never merges with another kind', () => {
  const lead = f('calms a busy mind', 'FTC-SUB-01', 0);
  const other = f('calms a busy mind', 'FTC-SUB-01', 1, { state: 'set_aside' });
  const disease = f('eases symptoms of insomnia', 'FDA-DIS-01');
  const dline = f('calms a busy mind', 'FTC-SUB-01', 3, { claim_group: `claim:${lead.id}` });
  const result = { findings: [lead, other, disease], claims: [
    { unit_id: lead.unit_ids[0], claim_type: 'structure_function' }, { unit_id: other.unit_ids[0], claim_type: 'testimonial' }] };
  joinSameClaim(doc, result);
  // A finding of the same group on the disease line (as an older run might hold) still never merges.
  result.findings.push(dline);
  const fix = fixDocument(doc, result, { rb, product: null, date: AT });
  const rep = buildReport({ doc, detection: result, fix, rb, channel: 'landing_page', documentName: 'rep.md', requiredTexts, at: AT, run: { run_id: 'test' } });
  const mind = rep.decisions.find((c) => c.lines.some((l) => /^It calms a busy mind/.test(l.sentence)));
  assert.equal(mind.lines.length, 3, 'three lines on one card');
  const dis = rep.decisions.find((c) => c.rule_ids.includes('FDA-DIS-01'));
  assert.notEqual(dis, mind);
  assert.equal(dis.lines.length, 1);
});

test('fix 2: a repetition card recommends "keep once", names the line that stays (next to the source), and gets no rewrite', async () => {
  const out = { findings: [], discarded: [], needsDecision: [] };
  const llm = repeatLLM(() => ({ ok: true, model: 'stand-in', data: { health_claim: true, why: 'Test answer.' } }));
  await raiseRepetition(doc, out, { llm, record: (x) => gate(doc, rb, x, out), requiredTexts, claimIds: new Set(unitsWith('unwind').map((u) => u.id)) });
  out.findings.forEach((x, i) => { x.id = `F${String(i + 1).padStart(3, '0')}`; });
  const detection = { ...out, claims: [] };
  const fix = fixDocument(doc, detection, { rb, product: null, date: AT });
  const rep = buildReport({ doc, detection, fix, rb, channel: 'landing_page', documentName: 'rep.md', requiredTexts, at: AT, run: { run_id: 'test' } });
  assert.equal(rep.decisions.length, 1);
  const c = rep.decisions[0];
  assert.equal(c.repetition, true);
  assert.equal(c.lines.length, 3);
  assert.match(c.keep_once.stays.sentence, /Lee et al/, 'the line next to the source stays');
  assert.equal(c.keep_once.why, 'it is the one next to your cited source');
  const rec = c.options.filter((o) => o.recommended);
  assert.equal(rec.length, 1);
  assert.ok(rec[0].keep_once);
  assert.match(rec[0].label, /keep the line under “Research” and remove the other 2/);
  assert.equal(c.options[c.preselected].keep_once, true);
  assert.equal(rewriteTargets(rep, doc).length, 0);
});

test('repetition few-shot examples never repeat a test document', () => {
  const few = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/fewshot/repetition_examples.json'), 'utf8'));
  const shingles = (t) => { const w = t.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean); const s = new Set(); for (let i = 0; i + 5 <= w.length; i++) s.add(w.slice(i, i + 5).join(' ')); return s; };
  const ex = new Set(few.examples.flatMap((e) => [...shingles(e.sentence)]));
  const all = [...testSetItems({ set: 'all' }), ...testSetItems({ set: 'holdout-v4' }), ...testSetItems({ set: 'fresh' })];
  for (const i of all) for (const s of shingles(loadDoc(i.file).canonicalText)) assert.ok(!ex.has(s), `example overlaps ${i.id}: "${s}"`);
});

// ---- Owner fixes 2026-12-11 (after the first repetition run): running copy only; the new question asked twice;
// set-aside repetitions in the report (no crash, once per sentence).

test('repetition counts only running copy: table cells, alt text, captions and "Text:" / "Alt text:" lines never count', () => {
  const md = `# Page

It may help you unwind at night.

Our powder mixes fast. It may help you unwind at night.

| Claim | Note |
|---|---|
| It may help you unwind at night. | cell |

Text: It may help you unwind at night.

Alt text: It may help you unwind at night.

![It may help you unwind at night.](a.png)
`;
  const d = parseDocument(intake({ name: 'layers.md', bytes: Buffer.from(md) }));
  const u = (t, el) => d.units.find((x) => x.text.startsWith(t) && (!el || x.blockId && d.blockById[x.blockId].kind === el));
  assert.equal(isRunningCopy(d, d.units.find((x) => x.text === 'It may help you unwind at night.' && d.blockById[x.blockId].kind === 'p')), true);
  assert.equal(isRunningCopy(d, u('It may help you unwind at night.', 'cell')), false, 'table cell');
  assert.equal(isRunningCopy(d, u('Text: ')), false, 'on-image text line');
  assert.equal(isRunningCopy(d, u('Alt text: ')), false, 'alt text line');
  assert.equal(isRunningCopy(d, u('It may help you unwind at night.', 'attr')), false, 'image alt text');
  assert.deepEqual(repeatedSentences(d, requiredTexts), [], 'only 2 running-copy lines: no repetition');
  // A heading counts as running copy.
  const d2 = parseDocument(intake({ name: 'h.md', bytes: Buffer.from(`# Page\n\n## It may help you unwind at night\n\nIt may help you unwind at night.\n\n| A | B |\n|---|---|\n| x | y |\n\nIt may help you unwind at night.\n`) }));
  assert.equal(repeatedSentences(d2, requiredTexts)[0]?.units.length, 3);
  // The clean Instagram series: the membrane sentences sit in table cells, "Text:" lines and captions; only running copy is counted.
  const ig = loadDoc('tests/clean/Copy of PeakFuel_Omega3_Instagram_Series_Lite5_v4.docx');
  const keys = repeatedSentences(ig, requiredTexts).map((g) => g.key);
  assert.ok(!keys.some((k) => /cell membranes|membrane composition/.test(k)), keys.join(' | '));
});

test('the repetition question is the owner\'s wording, asked twice: a health claim only if both runs say yes; disagreement is logged', async () => {
  assert.match(REPEAT_SYSTEM, /Does this sentence promise or imply a benefit or effect on the customer's own health, body function or performance\? Ingredient descriptions, cell-level mechanisms, label facts, directions and usage are not benefit claims\./);
  const few = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/fewshot/repetition_examples.json'), 'utf8'));
  assert.ok(few.examples.some((e) => /cofactor/.test(e.sentence) && e.health_claim === false), 'a cell-level mechanism example says no');
  const ask = async (answers) => {
    const out = { findings: [], discarded: [], needsDecision: [] };
    const llm = repeatLLM((req) => answers[req.cacheTag]);
    const claims = new Set(unitsWith('unwind').map((x) => x.id));
    const notes = await raiseRepetition(doc, out, { llm, record: (x) => gate(doc, rb, x, out), requiredTexts, claimIds: claims });
    return { out, note: notes[0], calls: llm.calls.length };
  };
  const yes = { ok: true, model: 'stand-in', data: { health_claim: true, why: 'Implies the customer will sleep better.' } };
  const no = { ok: true, model: 'stand-in', data: { health_claim: false, why: 'Describes usage.' } };
  const both = await ask({ 'repeat-run-1': yes, 'repeat-run-2': yes });
  assert.equal(both.calls, 2);
  assert.equal(both.note.health_claim, true); assert.equal(both.note.agree, true); assert.ok(!both.note.disagreement);
  assert.ok(both.out.findings.every((x) => x.state === 'shown'));
  const split = await ask({ 'repeat-run-1': yes, 'repeat-run-2': no });
  assert.equal(split.note.health_claim, false, 'one yes and one no is not a health claim');
  assert.equal(split.note.agree, false);
  assert.match(split.note.disagreement, /run 1 said yes, run 2 said no/);
  assert.deepEqual(split.note.runs.map((x) => x.health_claim), [true, false], 'both answers kept in the log');
  assert.ok(split.out.findings.every((x) => x.state === 'set_aside'));
  const failed = await ask({ 'repeat-run-1': yes, 'repeat-run-2': { ok: false, reason: 'failed validation after 2 retries' } });
  assert.equal(failed.note.health_claim, null);
  assert.ok(failed.out.findings.every((x) => x.state === 'shown'), 'unsure: stays shown');
  assert.ok(failed.out.needsDecision.some((n) => n.pass === 'repeat'));
});

test('reports rebuild from the saved first repetition run (Instagram, TikTok, email); set-aside repetitions are listed and counted once per sentence', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rep-run-'));
  fs.copyFileSync(path.join(ROOT, 'test/fixtures/repetition-first-run.json'), path.join(dir, 'run.json'));
  const saved = JSON.parse(fs.readFileSync(path.join(dir, 'run.json'), 'utf8'));
  const rows = reportRuns([dir], { at: AT });
  assert.equal(rows.length, 3);
  for (const row of rows) {
    const res = saved.results.find((r) => r.id === row.id).result;
    const asideRepeat = res.findings.filter((f) => f.state === 'set_aside' && f.pass === 'code-repeat');
    const groups = new Set(asideRepeat.map((f) => f.claim_group));
    const other = res.findings.filter((f) => f.state === 'set_aside' && f.pass !== 'code-repeat').length;
    assert.ok(groups.size >= 1, `${row.id}: has set-aside repetitions`);
    assert.equal(row.report.set_aside.length, groups.size + other, `${row.id}: one entry per repeated sentence`);
    assert.equal(row.report.counts.set_aside, groups.size + other, `${row.id}: counted once per sentence`);
    for (const e of row.report.set_aside.filter((x) => x.repeat_count)) {
      const note = res.repetition.find((n) => n.sentence === e.quote || e.lines.length === n.count);
      assert.equal(e.lines.length, e.repeat_count);
      assert.ok(e.second_check.why.length > 5);
      assert.ok(note);
    }
    assert.match(reportHtml(row.report), /the same sentence on \d+ lines/);
  }
  const tiktok = rows.find((r) => /TikTok/.test(r.id));
  assert.equal(tiktok.report.set_aside.filter((x) => x.repeat_count).length, 5, 'five repeated sentences, not 14 lines');
});
