// Step 7: report and audit log (no model calls).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './helpers.js';
import { intake, parseDocument } from '../src/index.js';
import { loadRulebook, requiredStatements } from '../src/rulebook.js';
import { fixDocument } from '../src/fix/index.js';
import { buildReport, auditCsv, choicesOf } from '../src/report/build.js';
import { reportHtml } from '../src/report/html.js';
import { readableDate, plainReason, INTERNAL_WORDS, RULE_CODE } from '../src/report/plain.js';

const rb = loadRulebook();
const requiredTexts = requiredStatements(rb).map((r) => r.text);
const product = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/products/omega3.json'), 'utf8'));
const AT = '2026-12-04T09:15:00Z';
const MD = `# PeakFuel Omega-3

Opening line one.

Opening line two.

Opening line three.

Only 3 left at this price. Cancel by phone only.

Our softgels are made with care. They are completely safe for everyone. Store them in a cool place.

Lowers your cholesterol naturally. The capsules are small.

Lowers your cholesterol naturally. The bottle is opaque.

More text here.

More text here too.

Still more text.

The last body line.

*Results may vary. Only 3 left at this price. Cancel by phone only.

These statements have not been evaluated by the Food and Drug Administration. This product is not intended to diagnose, treat, cure, or prevent any disease.
`;
const doc = parseDocument(intake({ name: 'r.md', bytes: Buffer.from(MD) }));
let fid = 0;
function finding(quote, citation_id, nth = 0, extra = {}) {
  let offset = -1;
  for (let k = 0; k <= nth; k++) offset = doc.canonicalText.indexOf(quote, offset + 1);
  assert.notEqual(offset, -1, quote);
  const u = doc.units.find((x) => offset >= x.offset && offset < x.offset + x.text.length);
  return { id: `F${++fid}`, citation_id, category: 'x', severity: 'high', state: 'shown', confidence: 0.9, offset, length: quote.length, unit_ids: [u.id], location: u.location, evidence_quote: quote, why: 'test', document_level: false, ...extra };
}
function report(findings) {
  const detection = { findings, claims: [] };
  const fix = fixDocument(doc, detection, { rb, product, date: AT });
  return { fix, rep: buildReport({ doc, detection, fix, rb, product, channel: 'landing_page', documentName: 'r.md', requiredTexts, at: AT, run: { run_id: 'test' } }) };
}

const FINDINGS = () => [
  finding('Only 3 left at this price.', 'FTC-URG-01', 0), finding('Cancel by phone only.', 'FTC-NEG-01', 0), // body: two cards
  finding('Only 3 left at this price.', 'FTC-URG-01', 1), finding('Cancel by phone only.', 'FTC-NEG-01', 1), // footer line: one grouped card
  finding('They are completely safe for everyone.', 'FTC-SAFE-01'), // auto-fix D1
  finding('Lowers your cholesterol naturally.', 'FDA-DIS-01', 0), finding('Lowers your cholesterol naturally.', 'FDA-DIS-01', 1), // same claim twice: one card, two lines
  finding('This product is not intended to diagnose, treat, cure, or prevent any disease.', 'PAT-10'), // on the FDA statement: not counted
];

test('decision cards: one per claim, one grouped card for the same footer line, one recommended option each', () => {
  const { rep } = report(FINDINGS());
  assert.equal(rep.counts.fixed, 1);
  assert.equal(rep.counts.left_untouched, 0, 'the FDA statement is not an issue');
  assert.equal(rep.counts.statement_findings, 1);
  const grouped = rep.decisions.filter((d) => d.grouped);
  assert.equal(grouped.length, 1);
  assert.equal(grouped[0].lines.length, 2);
  assert.match(grouped[0].group_reason, /same footer line/);
  const body = rep.decisions.filter((d) => !d.grouped && d.lines.some((l) => /Only 3|Cancel/.test(l.quote)));
  assert.equal(body.length, 2, 'the same two sentences in a body paragraph stay separate');
  const cholesterol = rep.decisions.find((d) => d.rule_ids.includes('FDA-DIS-01'));
  assert.equal(cholesterol.lines.length, 2, 'the same claim in two places is one card');
  for (const d of rep.decisions) {
    assert.equal(d.options.filter((o) => o.recommended).length, 1, d.id);
    assert.ok(d.options.length >= 2 && d.options.length <= 3, d.id);
    assert.equal(d.options.at(-1).label, 'Keep as is');
    assert.equal(d.remember_choice, true);
    assert.ok(d.why.length > 10);
  }
  // Options come from the rule's fix patterns; disease claims recommend the softened statement.
  assert.ok(cholesterol.options.find((o) => o.recommended).label.startsWith('Replace with a structure/function statement'));
  assert.ok(cholesterol.options.find((o) => o.recommended).examples.length > 0);
  assert.deepEqual(rep.decisions.map((d) => d.severity), [...rep.decisions.map((d) => d.severity)].sort((a, b) => (a === 'high' ? -1 : 0) - (b === 'high' ? -1 : 0)));
  assert.match(rep.summary_line, /^\d+ issues: 1 fixed automatically, \d+ need your decision \(\d+ cards\), 0 left untouched\.$/);
});

test('fix patterns split into separate choices', () => {
  assert.deepEqual(choicesOf('Remove results-based testimonials, or add the generally expected results with evidence.'), ['Remove results-based testimonials', 'Add the generally expected results with evidence']);
  assert.deepEqual(choicesOf('Flag for a decision: rename the product, change the URL slug or drop the hashtag.'), ['Rename the product', 'Change the URL slug', 'Drop the hashtag']);
  assert.deepEqual(choicesOf('Ask the company to confirm the claim is true; otherwise remove it.'), ['Confirm the claim is true', 'Remove the line']);
});

test('left untouched, not checked, and the report gate', () => {
  const bad = [finding('Still more text.', 'FTC-NOT-A-RULE'), { ...finding('Lowers your cholesterol naturally.', 'FDA-DIS-01'), evidence_quote: 'a quote that is not in the document' }];
  const { rep } = report([...FINDINGS(), ...bad]);
  assert.equal(rep.left_untouched.length, 0);
  assert.match(rep.statement_notes[0].note, /decision/);
  assert.ok(rep.not_checked.some((x) => /Video and image/.test(x)));
  assert.ok(rep.not_checked.some((x) => /paid-partnership/.test(x)));
  assert.ok(rep.not_checked.some((x) => /^Ingredient lists, allergens and warnings were not compared: no product facts file was given/.test(x)), 'without product facts');
  assert.ok(rep.not_checked.some((x) => /not re-checked yet/.test(x)));
  assert.ok(rep.counts.report_gate_dropped >= 1);
  const shownIds = rep.decisions.flatMap((d) => d.rule_ids);
  assert.ok(!shownIds.includes('FTC-NOT-A-RULE'));
  for (const d of rep.decisions) for (const l of d.lines) assert.ok(!l.quote || doc.canonicalText.includes(l.quote));
  for (const d of rep.decisions) if (d.precedent) assert.ok(rb.precedentById[d.precedent.id]);
});

test('audit log: one entry per issue, SPEC fields, same timestamp as the tracked changes', () => {
  const { rep, fix } = report(FINDINGS());
  const log = rep.audit_log;
  assert.equal(log.length, rep.counts.fixed + rep.counts.decision_issues + rep.counts.left_untouched + rep.counts.statement_findings);
  for (const e of log) for (const k of ['id', 'location', 'before', 'after', 'rule_or_precedent', 'reason', 'state', 'who_decided', 'at']) assert.ok(k in e, k);
  assert.ok(log.every((e) => e.at === AT));
  assert.ok(fix.auditLog.every((e) => e.at === AT));
  const fixedEntry = log.find((e) => e.state === 'Fixed');
  assert.equal(fixedEntry.before, 'They are completely safe for everyone. ');
  assert.equal(fixedEntry.who_decided, 'tool (automatic fix)');
  assert.equal(fixedEntry.edit_type, 'D1', 'the internal edit type stays in the JSON');
  assert.match(fixedEntry.reason, /^Deleted the sentence\. Not re-checked yet\.$/);
  assert.ok(log.filter((e) => e.state === 'Needs decision').every((e) => /awaiting your decision \(decision \d+\)/.test(e.who_decided)));
  const st = log.find((e) => e.rule_or_precedent === 'PAT-10');
  assert.equal(st.state, 'Left untouched');
  assert.match(st.reason, /not counted as an issue\. The contradiction is described on decision \d+\./);
  const csv = auditCsv(log);
  assert.match(csv.split('\r\n')[0], /^id,issue_id,edit_id,location,before,after,rule_or_precedent,reason,state,who_decided,at$/);
  assert.equal(csv.trim().split('\r\n').length, log.length + 1);
});

test('the Word output carries the same date and time as the audit log', async () => {
  const d = parseDocument(intake({ name: 'document.docx', bytes: fs.readFileSync(path.join(ROOT, 'tests/seeded/omega3-09-missing-disclaimer/document.docx')) }));
  const f = { id: 'F1', citation_id: 'FDA-DISC-01', category: 'missing_disclaimer', severity: 'high', state: 'shown', confidence: 1, offset: null, length: 0, unit_ids: [], location: 'whole document', evidence_quote: '', document_level: true };
  const fix = fixDocument(d, { findings: [f], claims: [] }, { rb, product, date: AT });
  const { readZip } = await import('../src/zip.js');
  const xml = Buffer.from(readZip(fix.out.bytes)['word/document.xml']).toString();
  assert.deepEqual([...new Set([...xml.matchAll(/w:date="([^"]+)"/g)].map((m) => m[1]))], [AT]);
  assert.equal(fix.auditLog[0].at, AT);
});

test('no forbidden words in any text the report writes (document quotes excluded)', () => {
  const { rep } = report([...FINDINGS(), finding('Opening line two.', 'FTC-FDA-01')]);
  const ours = JSON.stringify({ ...rep, decisions: rep.decisions.map((d) => ({ ...d, lines: [] })), fixed: rep.fixed.map((f) => ({ ...f, quote: '', before: '', after: '' })), left_untouched: rep.left_untouched.map((u) => ({ ...u, quote: '' })), audit_log: rep.audit_log.map((e) => ({ ...e, before: '', after: '' })) });
  assert.doesNotMatch(ours, /\b(compliant|approved|safe to publish)\b/i);
  const html = reportHtml(rep);
  assert.match(html, /Accept all recommended/);
  assert.match(html, /not legal advice/);
  assert.match(html, /Rules-only mode/);
});

// ---------------------------------------------------------------- remember my choice, earlier keeps (2026-12-04)

test('"Remember my choice" defaults off for "Keep as is" on a high-severity finding, on otherwise', () => {
  const { rep } = report(FINDINGS());
  for (const d of rep.decisions) {
    const keep = d.options.find((o) => o.label === 'Keep as is');
    assert.equal(keep.remember_default, d.severity !== 'high', d.id);
    assert.ok(d.options.filter((o) => o.label !== 'Keep as is').every((o) => o.remember_default === true));
    assert.equal(d.remember_choice, true, 'the recommended option is never Keep, so the box starts on');
  }
  const html = reportHtml(rep);
  assert.match(html, /data-remember="off"/);
  assert.match(html, /data-remember-for=/);
});

test('earlier remembered keeps: shown in their own list, not as a card; expired or rule-reviewed choices are asked again', () => {
  const rule = (date, extra = {}) => ({ company: 'PeakFuel', claim: 'Only 3 left at this price.', rule_ids: ['FTC-URG-01'], decision: 'keep', date, who: 'owner', ...extra });
  const kept = report(FINDINGS());
  const base = kept.rep.decisions.length;
  const build = (clientRules, company = 'PeakFuel') => { const detection = { findings: FINDINGS(), claims: [] }; const fix = fixDocument(doc, detection, { rb, product, date: AT }); return buildReport({ doc, detection, fix, rb, product, channel: 'landing_page', documentName: 'r.md', requiredTexts, at: AT, clientRules, company }); };
  const lastReviewed = rb.ruleById['FTC-URG-01'].last_reviewed;
  const valid = build([rule(`${lastReviewed}T12:00:00Z`)]);
  assert.equal(valid.kept_earlier.length, 2, 'the same claim in the body and the footer is kept by the earlier choice');
  assert.equal(valid.decisions.length, base - 1, 'the body card goes; the footer card keeps its other line');
  assert.match(valid.summary_line, /2 kept because of your earlier choice/);
  assert.match(valid.kept_earlier[0].note, /earlier choice/);
  const entry = valid.audit_log.find((e) => e.state === 'Kept (earlier choice)');
  assert.match(entry.who_decided, /owner \(earlier choice/);
  assert.match(reportHtml(valid), /Kept because of your earlier choice \(2\)/);
  // Another company's choice never applies.
  assert.equal(build([rule(`${lastReviewed}T12:00:00Z`, { company: 'Other Co' })]).kept_earlier.length, 0);
  // Older than 12 months: asked again, with the reason on the card.
  const old = build([rule('2025-06-01T00:00:00Z')]);
  assert.equal(old.kept_earlier.length, 0);
  assert.ok(old.decisions.some((d) => d.reasons.some((x) => /more than 12 months old/.test(x))));
  // The rule was reviewed after the choice: asked again.
  const before = new Date(new Date(`${lastReviewed}T00:00:00Z`) - 86400000).toISOString();
  const reviewed = build([rule(before)]);
  assert.equal(reviewed.kept_earlier.length, 0);
  assert.ok(reviewed.decisions.some((d) => d.reasons.some((x) => /reviewed on/.test(x))));
});

test('cards that recommend softening say the softened wording is not written yet; Accept all is explained', () => {
  const { rep } = report(FINDINGS());
  const soft = rep.decisions.find((d) => d.rule_ids.includes('FDA-DIS-01'));
  assert.equal(soft.softening_pending, true);
  const html = reportHtml(rep);
  assert.match(html, /Softened wording is not written yet/);
  assert.match(html, /\(softened wording not written yet\)/);
  assert.match(html, /only selects the recommended option on every card\. It saves nothing and changes no file/);
  assert.match(html, /no softened text is created and the line stays as it is/);
});

// ---------------------------------------------------------------- wording and layout (owner request 2026-12-04)

test('each card starts with a plain label; rule codes appear only in small text', () => {
  const { rep } = report(FINDINGS());
  const cholesterol = rep.decisions.find((d) => d.rule_ids.includes('FDA-DIS-01'));
  assert.equal(cholesterol.label, 'Disease claim');
  assert.ok(rep.decisions.every((d) => d.label && !RULE_CODE.test(d.label)));
  const html = reportHtml(rep);
  assert.match(html, /<h3>Disease claim<\/h3>/);
  // Strip the small code labels, attributes and the script: no rule code is left in the visible text.
  const visible = html.replace(/<script>[\s\S]*?<\/script>/, '').replace(/<small class="codes">[^<]*<\/small>/g, '').replace(/<[^>]+>/g, ' ');
  const quotes = [...rep.decisions.flatMap((d) => d.lines.map((l) => l.sentence)), ...rep.fixed.map((f) => f.after)].filter(Boolean);
  let text = visible; for (const q of quotes) text = text.split(q).join(' ');
  assert.doesNotMatch(text, RULE_CODE);
});

test('the whole sentence is shown with the phrase marked, plus the nearest heading, not "Body paragraph N"', () => {
  const { rep } = report([finding('completely safe', 'FTC-SAFE-01', 0, { evidence_quote: 'completely safe' }), finding('Lowers your cholesterol naturally.', 'FDA-DIS-01')]);
  const line = rep.audit_log.length && [...rep.decisions.flatMap((d) => d.lines), ...rep.fixed].find((l) => l.quote === 'completely safe');
  assert.equal(line.sentence, 'They are completely safe for everyone.');
  assert.equal(line.sentence.slice(...line.mark), 'completely safe');
  assert.equal(line.heading, 'PeakFuel Omega-3');
  assert.equal(line.where, 'Under “PeakFuel Omega-3”');
  const html = reportHtml(rep);
  assert.match(html, /They are <mark>completely safe<\/mark> for everyone\./);
  assert.doesNotMatch(html, /Body paragraph/);
  assert.ok(rep.audit_log.every((e) => !/Body paragraph/.test(e.location)));
});

test('the FDA statement is not counted; its contradiction is described on the claim card', () => {
  const { rep } = report(FINDINGS());
  const cholesterol = rep.decisions.find((d) => d.rule_ids.includes('FDA-DIS-01'));
  assert.match(cholesterol.contradiction.note, /contradict/);
  assert.ok(rep.decisions.filter((d) => d !== cholesterol).every((d) => !d.contradiction), 'only disease claims get the note');
  assert.ok(!rep.decisions.some((d) => d.rule_ids.includes('PAT-10')));
  assert.doesNotMatch(rep.summary_line, /1 left untouched/);
  const html = reportHtml(rep);
  assert.match(html, /Contradicts your FDA statement:/);
  assert.match(html, /About your FDA statement/);
  // With no disease claim on the page, the flag is a note only, still not counted.
  const none = report([finding('This product is not intended to diagnose, treat, cure, or prevent any disease.', 'PAT-10')]).rep;
  assert.equal(none.counts.left_untouched, 0);
  assert.match(none.summary_line, /^0 issues/);
  assert.match(none.statement_notes[0].note, /no matching claim/);
});

test('client-facing text uses plain reasons: no internal terms on the page or in the audit log reasons', () => {
  const { rep } = report([...FINDINGS(), finding('Opening line two.', 'FTC-FDA-01'), finding('Our softgels are made with care.', 'FTC-NEG-01')]);
  const html = reportHtml(rep).replace(/<style>[\s\S]*?<\/style>/, '').replace(/<script>[\s\S]*?<\/script>/, '').replace(/<[^>]+>/g, ' ');
  assert.doesNotMatch(html, INTERNAL_WORDS);
  for (const e of rep.audit_log) { assert.doesNotMatch(e.reason, INTERNAL_WORDS, e.reason); assert.doesNotMatch(e.who_decided, INTERNAL_WORDS); }
  for (const d of rep.decisions) for (const x of d.reasons) assert.doesNotMatch(x, RULE_CODE, x);
  assert.ok(rep.fixed.every((f) => f.status === 'Not re-checked yet'));
  assert.match(reportHtml(rep), /Not re-checked yet\./);
  // Every planner reason has a plain version.
  for (const r of ['FTC-NEG-01 is not on the auto-fix list', 'softening a claim needs the Claim Sheet (step 8); until then it is a decision', 'channel social_post: auto-fix waits for the social and ad channel work', 'the edit failed verification: number check'])
    assert.doesNotMatch(plainReason(r), INTERNAL_WORDS, r);
});

test('tables stack as cards on narrow screens; dates are readable', () => {
  const { rep } = report(FINDINGS());
  const html = reportHtml(rep);
  assert.match(html, /@media \(max-width:600px\)/);
  assert.match(html, /<td data-label="Where">/);
  assert.match(html, /Generated 4 December 2026, 09:15 UTC\./);
  assert.equal(readableDate('2026-12-04'), '4 December 2026');
  assert.equal(readableDate('2026-01-31T23:05:00Z'), '31 January 2026, 23:05 UTC');
  assert.doesNotMatch(html, /\d{4}-\d{2}-\d{2}T/);
});
