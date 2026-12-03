// Stage 7 code-only checks (diff, protected spans, required statements,
// numbers, format round-trip). No model calls.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, load, editFor, allTestFiles } from './helpers.js';
import { intake, parseDocument, writeDocument } from '../src/index.js';
import { loadRulebook, requiredStatements } from '../src/rulebook.js';
import { verifyEdits, auditEntry, protectedSpans, numberTokens, diffCheck, roundTripCheck } from '../src/verify.js';

const DATE = { date: '2026-01-01T00:00:00Z' };
const FORMATS = ['docx', 'html', 'md', 'xlsx'];
const product = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/products/omega3.json'), 'utf8'));
const requiredTexts = requiredStatements(loadRulebook()).map((r) => r.text);

function reparse(doc, out) {
  const bytes = out.bytes ?? Buffer.from(out.text, 'utf8');
  return parseDocument(intake({ name: `out.${doc.format}`, bytes }));
}
/** Write the edits, reparse, run every check. `log` defaults to one audit entry per edit. */
function run(doc, edits, { log, tamper } = {}) {
  const out = writeDocument(doc, edits, DATE);
  if (tamper) tamper(out);
  const auditLog = log ?? edits.map((e) => auditEntry(e, DATE.date));
  let edited;
  try { edited = reparse(doc, out); } catch { edited = { blocks: [], canonicalText: '' }; }
  return verifyEdits({ original: doc, edited, edits, auditLog, out, product, requiredTexts });
}
const failed = (r) => r.checks.filter((c) => !c.ok).map((c) => c.name);
const withFinding = (e, f = 'F1') => ({ ...e, finding_id: f });

for (const ext of FORMATS) {
  test(`${ext}: a logged, harmless edit passes all five checks`, () => {
    const doc = load(`tests/format/omega3_landing.${ext}`);
    const e = withFinding(editFor(doc, 'keeps its own counsel', 'says nothing more'));
    const r = run(doc, [e]);
    assert.deepEqual(failed(r), [], JSON.stringify(r.checks, null, 1));
    assert.equal(r.ok, true);
  });

  test(`${ext}: text changed without a log entry fails the diff check`, () => {
    const doc = load(`tests/format/omega3_landing.${ext}`);
    const e = withFinding(editFor(doc, 'keeps its own counsel', 'says nothing more'));
    const out = writeDocument(doc, [e], DATE);
    const edited = reparse(doc, out);
    // The file was changed, but the change is not in the edit list or the audit log.
    const r = diffCheck({ original: doc, edited, edits: [], auditLog: [] });
    assert.equal(r.ok, false);
    assert.match(r.problems.join('\n'), /changed without a logged edit/);
    // And the round-trip check also sees bytes that no edit explains.
    assert.equal(roundTripCheck({ original: doc, edits: [], out }).ok, false);
  });

  test(`${ext}: editing the brand name fails the protected-span check`, () => {
    const doc = load(`tests/format/omega3_landing.${ext}`);
    const e = withFinding(editFor(doc, 'PeakFuel', 'PeakFuels'));
    const r = run(doc, [e]);
    assert.ok(failed(r).includes('protected-span check'));
    assert.equal(r.ok, false);
  });

  test(`${ext}: removing the FDA statement fails the required-statement check`, () => {
    const doc = load(`tests/format/omega3_landing.${ext}`);
    const e = withFinding(editFor(doc, 'not been evaluated by the Food', 'not been reviewed by the Food'));
    const r = run(doc, [e]);
    assert.ok(failed(r).includes('required-statement check'));
    assert.ok(failed(r).includes('protected-span check'));
  });

  test(`${ext}: changing a number fails the number check`, () => {
    const doc = load(`tests/format/omega3_landing.${ext}`);
    const e = withFinding(editFor(doc, 'within 30 days of delivery', 'within 60 days of delivery'));
    const r = run(doc, [e]);
    assert.ok(failed(r).includes('number check'));
    assert.ok(failed(r).includes('protected-span check'));
  });
}

test('an edit with no audit-log entry, or a log entry with no edit, fails', () => {
  const doc = load('tests/format/omega3_landing.md');
  const e = withFinding(editFor(doc, 'keeps its own counsel', 'says nothing more'));
  assert.ok(failed(run(doc, [e], { log: [] })).includes('diff check'));
  const ghost = { ...auditEntry(e, DATE.date), edit_id: 'E9' };
  assert.ok(failed(run(doc, [e], { log: [auditEntry(e, DATE.date), ghost] })).includes('diff check'));
  const noFinding = editFor(doc, 'keeps its own counsel', 'says nothing more');
  assert.ok(failed(run(doc, [noFinding])).includes('diff check'));
  const wrongLog = { ...auditEntry(e, DATE.date), after: 'something else' };
  assert.ok(failed(run(doc, [e], { log: [wrongLog] })).includes('diff check'));
});

test('a new number added by an edit fails the number check', () => {
  const doc = load('tests/format/omega3_landing.md');
  const e = withFinding(editFor(doc, 'keeps its own counsel', 'is backed by 12 studies'));
  assert.ok(failed(run(doc, [e])).includes('number check'));
});

test('an intended number change (number_change) passes the number and protected-span checks', () => {
  const doc = load('tests/format/omega3_landing.md');
  const e = { ...withFinding(editFor(doc, '30 days', '60 days')), number_change: true };
  assert.deepEqual(failed(run(doc, [e])), []);
});

test('an output file that does not open fails the round-trip check', () => {
  const doc = load('tests/format/omega3_landing.docx');
  const e = withFinding(editFor(doc, 'keeps its own counsel', 'says nothing more'));
  const r = run(doc, [e], { tamper: (out) => { out.bytes = out.bytes.slice(0, 200); } });
  assert.ok(failed(r).includes('format round-trip check'));
  assert.match(r.checks.find((c) => c.name === 'format round-trip check').problems.join('\n'), /does not open/);
});

test('a tampered text output fails the round-trip and diff checks', () => {
  const doc = load('tests/format/omega3_landing.md');
  const e = withFinding(editFor(doc, 'keeps its own counsel', 'says nothing more'));
  const r = run(doc, [e], { tamper: (out) => { out.text = out.text.replace('mixed headlines', 'big headlines'); out.bytes = Buffer.from(out.text, 'utf8'); } });
  assert.ok(failed(r).includes('format round-trip check'));
  assert.ok(failed(r).includes('diff check'));
});

test('protected spans: brand, product, ingredients, numbers, URLs, required statement, attributed quotes', () => {
  const doc = load('tests/format/omega3_landing.md');
  const spans = protectedSpans(doc, { product, requiredTexts, extra: ['rTG'] });
  const kinds = (k) => spans.filter((s) => s.kind === k).map((s) => s.text);
  assert.ok(kinds('product name').includes('PeakFuel Omega-3'));
  assert.ok(kinds('brand name').includes('PeakFuel'));
  assert.ok(kinds('ingredient name').some((t) => t === 'EPA'));
  assert.ok(kinds('ingredient name').some((t) => t.toLowerCase() === 'mixed tocopherols'));
  assert.ok(kinds('number').includes('2018'));
  assert.ok(kinds('number').some((t) => /^30 days$/.test(t)));
  assert.ok(kinds('required statement').length >= 1);
  assert.ok(kinds('client-protected').includes('rTG'));
  const html = protectedSpans({ blocks: [{ id: 'b1', text: 'See https://example.com/coa and “two softgels daily” (Smith, 2020).' }] }, {});
  assert.ok(html.some((s) => s.kind === 'URL' && s.text === 'https://example.com/coa'));
  assert.ok(html.some((s) => s.kind === 'attributed quotation'));
});

test('number tokens keep units, prices and percentages', () => {
  assert.deepEqual(numberTokens('2 softgels, $34.99, 55% and 1,200 mg; 2.5 inches'), ['2 softgels', '$34.99', '55%', '1,200 mg', '2.5 inches']);
});

test('no false alarms: every test-set file with no edits passes all five checks', () => {
  for (const rel of allTestFiles()) {
    const doc = load(rel);
    const r = run(doc, []);
    assert.deepEqual(failed(r), [], `${rel}: ${JSON.stringify(r.checks.filter((c) => !c.ok))}`);
  }
});
