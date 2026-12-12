// Owner request 2026-12-12 (code only, stand-in model, no paid calls): draft locations are the paragraph drafted from;
// Part A reads "Use Instead" columns and splits " / " cells; drafts are tiered by code (claims table first, research
// statements on their own tab, empty decision = Reject); a "close to licensed wording" hint that never merges; 2-3 word
// quotes only when they are the whole cell or paragraph; disclaimers are left out (the FDA statement is rule I1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT } from './helpers.js';
import { createLLM } from '../src/llm/provider.js';
import { addSource, readSource } from '../src/sources/store.js';
import { addEntry, quoteCheck, checkClaimSheet, importClaimSheet, listEntries, DECISION_HEADER, WHERE_HEADER, RESEARCH_TAB, CLAIMS_TAB, RESEARCH_LABEL } from '../src/sources/ledger.js';
import { draftBrief, chunksOf, addHints, sheetRows, DRAFT_SYSTEM } from '../src/sources/brief-draft.js';
import { draftRows, draftSheetXlsx, claimsCells, claimsPlaces, allowedColumn, DISEASE } from '../src/sources/table-import.js';
import { readSheets, xlsxFromSheets } from '../src/facts/load.js';

const AT = '2026-12-12T10:00:00Z';
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'tiers-'));
function standIn(answers) {
  const sent = [];
  const llm = createLLM({ env: { LLM_PROVIDER: 'anthropic', TOOL_ANTHROPIC_KEY: 'x' }, cacheDir: null, sleep: async () => {},
    send: async (req) => { sent.push(req); const a = typeof answers === 'function' ? answers : answers.shift(); return { text: JSON.stringify(typeof a === 'function' ? a(req) : a ?? { entries: [] }), usage: { input: 10, output: 5 } }; } });
  return { llm, sent };
}
const pid = (req, text) => [...req.user.matchAll(/<para id="(p\d+)"[^>]*>\n([^<]*)\n<\/para>/g)].find((m) => m[2].includes(text))?.[1];
const entry = (over) => ({ para_id: 'p1', claim: 'x', source_quote: 'x', population: '', dose_or_condition: '', claim_type: 'structure_function', ...over });
const fake = (cells) => ({ source_id: 'S009', name: 'brief.docx', version: 1, paragraphs: cells.map(([location, text], idx) => ({ location, text, idx })) });
const table = (n, rows) => rows.flatMap((r, i) => r.map((t, j) => [`Body table ${n} row ${i + 1} cell ${j + 1}`, t]));
// The real check's rule for a located quote: in that paragraph, or (2-3 words) the whole of it.
const check = (src) => (q, loc) => { const p = src.paragraphs.find((x) => x.location === loc); return p && p.text.includes(q) ? { ok: true, location: loc } : { ok: false, said: `not in ${loc}` }; };

const MED = 'Certain medicines can interfere with vitamin D absorption or metabolism.';
const BRIEF = ['Vitamin Brief', '1. Summary', 'Vitamin D supports normal immune function in adults.', '“Supports bone health.”',
  'Our bones need several nutrients, and vitamin D supports bone health in adults.',
  '8. Who Should Avoid It', MED, '9. Common Problems', `Medication interactions: ${MED}`,
  'These statements have not been evaluated by the Food and Drug Administration. This product is not intended to diagnose, treat, cure, or prevent any disease.',
  'Consult your healthcare professional before starting any new supplement regimen.'].join('\n\n') + '\n';
function store() { const root = tmp(); addSource(root, 'Co', { name: 'vit.txt', bytes: Buffer.from(BRIEF), kind: 'research_brief', who: 'Ana', at: AT }); return root; }

test('(1) a draft is located at the paragraph it was drafted from, never the first place its words appear', async () => {
  const root = store();
  const src = readSource(root, 'Co', 'S001');
  const sec8 = src.paragraphs.find((p) => p.text === MED), sec9 = src.paragraphs.find((p) => p.text.startsWith('Medication interactions'));
  // Section 8 is never sent; the same words in section 9 are.
  assert.ok(!chunksOf(src).chunks.some((c) => c.paragraphs.some((p) => p.location === sec8.location)));
  const { llm } = standIn((req) => ({ entries: pid(req, 'Medication interactions') ? [entry({ para_id: pid(req, 'Medication interactions'), claim: 'can interfere with vitamin D absorption or metabolism', source_quote: 'can interfere with vitamin D absorption or metabolism', claim_type: 'safety' })] : [] }));
  const r = await draftBrief(root, 'Co', 'S001', { llm });
  const d = r.drafts.find((x) => /interfere/.test(x.quote));
  assert.equal(d.location, sec9.location);
  assert.notEqual(d.location, sec8.location);
  assert.match(d.notes.join(' '), new RegExp(`from ${sec9.location}`));
  // The quote check with a location looks only there; without one it still returns the first place (unchanged).
  assert.equal(quoteCheck(root, 'Co', { source_id: 'S001', quote: 'can interfere with vitamin D absorption', location: sec9.location }).location, sec9.location);
  assert.equal(quoteCheck(root, 'Co', { source_id: 'S001', quote: 'can interfere with vitamin D absorption' }).location, sec8.location);
  assert.equal(quoteCheck(root, 'Co', { source_id: 'S001', quote: 'can interfere with vitamin D absorption', location: 'Body paragraph 1' }).ok, false);
  // A ledger entry imported with "Where in the source" keeps that paragraph.
  const e = addEntry(root, 'Co', { claim_text: 'Can interfere with vitamin D absorption or metabolism', source_id: 'S001', source_quote: 'can interfere with vitamin D absorption or metabolism', location: sec9.location }, { who: 'Ana', at: AT });
  assert.equal(e.source_location, sec9.location);
});

test('(2) Part A reads "Use Instead" (never "Prohibited Claim") and splits a " / " cell into one draft per wording', () => {
  assert.equal(allowedColumn(['Prohibited Claim', 'Use Instead']), 1);
  assert.equal(allowedColumn(['Use instead', 'Prohibited claims']), 0);
  assert.equal(allowedColumn(['Prohibited Claim', 'Reason', 'Use Instead']), -1);
  const src = fake([['Body paragraph 1', '5. Claim Guidelines'],
    ...table(1, [['Prohibited Claim', 'Use Instead'],
      ['Cures low energy fast', '“Supports normal energy-yielding metabolism” / “Helps maintain normal muscle function daily”'],
      ['Prevents bone loss', '“Supports bone health”'],
      ['Treats insomnia', '“Supports healthy sleep” / “May help support restful sleep quality”'],
      ['Boosts immunity (INTERNAL: legal)', '“Supports normal immune system function”'],
      ['Treats autism', 'Not usable in any form — no compliant substitute; do not reference it'], ['Cures asthma', 'No compliant alternative']])]);
  const r = draftRows(src, check(src));
  assert.deepEqual(r.drafts.map((d) => [d.claim, d.location]), [
    ['Supports normal energy-yielding metabolism', 'Body table 1 row 2 cell 2'], ['Helps maintain normal muscle function daily', 'Body table 1 row 2 cell 2'],
    ['Supports bone health', 'Body table 1 row 3 cell 2'], ['Supports healthy sleep', 'Body table 1 row 4 cell 2'], ['May help support restful sleep quality', 'Body table 1 row 4 cell 2']]);
  const all = JSON.stringify(r.drafts);
  for (const bad of ['Cures', 'Prevents', 'Treats', 'Boosts']) assert.ok(!all.includes(bad), bad);
  // Guards unchanged: INTERNAL row; a 3-word part of a split cell is not a whole cell.
  assert.ok(r.skipped.some((x) => /INTERNAL/.test(x.reason)));
  // Each part of a " / " cell is a whole wording (2 words at least).
  assert.ok(!r.skipped.some((x) => x.wording === 'Supports healthy sleep'));
  assert.equal(r.skipped.filter((x) => /no usable wording/.test(x.reason)).length, 2);
  assert.ok(!all.includes('Not usable') && !all.includes('No compliant'));
  assert.ok(r.drafts.every((d) => d.tier === 'claims_table'));
  assert.deepEqual([...claimsCells(src).keys()], ['Body table 1 row 2 cell 2', 'Body table 1 row 3 cell 2', 'Body table 1 row 4 cell 2', 'Body table 1 row 5 cell 2', 'Body table 1 row 6 cell 2', 'Body table 1 row 7 cell 2']);
});

test('(5) a 2-3 word quote only when it is the whole cell or paragraph; never 1 word', async () => {
  const root = store();
  const whole = quoteCheck(root, 'Co', { source_id: 'S001', quote: 'Supports bone health' });
  assert.ok(whole.ok);
  assert.equal(readSource(root, 'Co', 'S001').paragraphs.find((p) => p.location === whole.location).text, '“Supports bone health.”');
  assert.equal(quoteCheck(root, 'Co', { source_id: 'S001', quote: 'vitamin D supports', location: 'Body paragraph 5' }).ok, false);
  assert.match(quoteCheck(root, 'Co', { source_id: 'S001', quote: 'bones' }).said, /at least 4/);
  // Part B: the whole paragraph passes; the same words inside a longer paragraph are retried, then dropped.
  const { llm } = standIn((req) => ({ entries: [pid(req, '“Supports bone health.”') && entry({ para_id: pid(req, '“Supports bone health.”'), claim: 'Supports bone health', source_quote: 'Supports bone health' }),
    pid(req, 'Our bones need') && entry({ para_id: pid(req, 'Our bones need'), claim: 'Supports bone health', source_quote: 'supports bone health' })].filter(Boolean) }));
  const r = await draftBrief(root, 'Co', 'S001', { llm });
  assert.deepEqual(r.drafts.filter((d) => /bone health/i.test(d.quote)).map((d) => d.location), [whole.location]);
  assert.ok(r.dropped.some((x) => /3 word\(s\); at least 4 are needed, unless it is the whole paragraph/.test(x.reason)));
});

test('(6) disclaimers are never drafted; the FDA statement is left to rule I1', async () => {
  assert.match(DRAFT_SYSTEM, /disclaimers or required statements/);
  const root = store();
  const fda = 'These statements have not been evaluated by the Food and Drug Administration.';
  const consult = 'Consult your healthcare professional before starting any new supplement regimen.';
  const { llm } = standIn((req) => ({ entries: [pid(req, 'Food and Drug') && entry({ para_id: pid(req, 'Food and Drug'), claim: fda, source_quote: fda, claim_type: 'other' }),
    pid(req, 'Consult your') && entry({ para_id: pid(req, 'Consult your'), claim: consult, source_quote: consult, claim_type: 'safety' })].filter(Boolean) }));
  const r = await draftBrief(root, 'Co', 'S001', { llm });
  assert.equal(r.drafts.filter((d) => /Food and Drug|Consult your/.test(d.quote)).length, 0);
  assert.equal(r.dropped.filter((x) => /handled by rule I1/.test(x.reason)).length, 2);
  const src = fake([['Body paragraph 1', '5. Claims'], ...table(1, [['Allowed', 'Not allowed'], [fda, 'Cures disease']])]);
  assert.match(draftRows(src, check(src)).skipped[0].reason, /handled by rule I1/);
});

const OMEGA = 'Executive_Research_Brief_Omega-3_V5.1_Writer-Facing.docx';
test('(3) tiers set by code: claims-table drafts first; research statements on their own tab, empty decision = Reject', async () => {
  const root = tmp();
  addSource(root, 'Co', { name: OMEGA, bytes: fs.readFileSync(path.join(ROOT, 'tests/clean', `Copy of ${OMEGA}`)), kind: 'research_brief', who: 'Ana', at: AT });
  const FACT = 'Total “fish oil” weight is not the same as EPA+DHA content';
  const BODY = 'The strongest evidence supports omega-3 fatty acids as structural components of cell membranes';
  const LIC = 'EPA and DHA can alter membrane composition and influence cell signalling';
  const answer = (req) => ({ entries: [[FACT, 'other'], [BODY, 'structure_function'], [LIC, 'structure_function']].map(([q, t]) => pid(req, q) && entry({ para_id: pid(req, q), claim: q, source_quote: q, claim_type: t })).filter(Boolean) });
  const src = readSource(root, 'Co', 'S001');
  const { llm } = standIn(chunksOf(src).chunks.map(() => answer));
  const r = await draftBrief(root, 'Co', 'S001', { llm });
  // The model's copy of a licensed wording is merged with the Part A draft; the model said nothing about tiers.
  assert.equal(r.drafts.filter((d) => d.quote.includes(LIC)).length, 1);
  assert.deepEqual(r.drafts.map((d) => d.tier), ['claims_table', 'claims_table', 'claims_table', 'claims_table', 'research', 'research']);
  assert.deepEqual(r.drafts.filter((d) => d.tier === 'research').map((d) => d.location), [src.paragraphs.find((p) => p.text.includes(BODY)).location, 'Body table 4 row 2 cell 1']);
  const sheet = draftSheetXlsx(sheetRows(r.drafts), { includeResearch: true });
  const tabs = readSheets(sheet);
  assert.deepEqual(tabs.map((t) => t.name), [CLAIMS_TAB, RESEARCH_TAB]);
  assert.equal(tabs[0].rows.length - 2, 4);
  assert.equal(tabs[1].rows.length - 2, 2);
  const K = tabs[1].rows[0].indexOf('Kind of draft'), D = tabs[1].rows[0].indexOf(DECISION_HEADER), W = tabs[1].rows[0].indexOf(WHERE_HEADER);
  assert.ok(tabs[1].rows.slice(2).every((x) => x[K] === RESEARCH_LABEL && !x[D]), 'labelled, never preselected');
  const chk = checkClaimSheet(root, 'Co', sheet).rows;
  assert.ok(chk.filter((x) => x.tab === RESEARCH_TAB).every((x) => !x.accepted && x.rejected_by_you && /counts as Reject/.test(x.reason)));
  // The client accepts one research statement: it is imported, at the paragraph it came from.
  tabs[1].rows[3][D] = 'Accept';
  const filled = xlsxFromSheets(tabs.map((t) => ({ name: t.name, rows: t.rows })));
  const imp = importClaimSheet(root, 'Co', filled, { who: 'Ana', at: AT });
  assert.deepEqual(imp.added.map((e) => [e.source_quote, e.source_location]), [[tabs[1].rows[3][2], tabs[1].rows[3][W]]]);
  assert.equal(listEntries(root, 'Co').entries.length, 1);
});

test('(4) "close to licensed wording" hint: from the ledger or a claims-table draft; never a match or a merge', () => {
  const root = tmp();
  addSource(root, 'Co', { name: 'b.txt', bytes: Buffer.from('Supports normal immune system function in adults.\n\nOther text.\n'), kind: 'research_brief', who: 'Ana', at: AT });
  addEntry(root, 'Co', { claim_text: 'Supports normal immune system function in adults', source_id: 'S001', source_quote: 'Supports normal immune system function in adults' }, { who: 'Ana', at: AT });
  const drafts = [
    { claim: 'Supports normal muscle function in older adults', tier: 'claims_table', location: 'Body table 1 row 2 cell 1' },
    { claim: 'Supports normal immune function in adults', tier: 'research', location: 'Body paragraph 9' },
    { claim: 'May support normal muscle function', tier: 'research', location: 'Body paragraph 10' },
    { claim: 'Magnesium is a cofactor in vitamin D metabolism', tier: 'research', location: 'Body paragraph 11' },
  ];
  addHints(drafts, root, 'Co');
  assert.equal(drafts[1].hint, 'close to licensed wording: "Supports normal immune system function in adults" (ledger L001)');
  assert.equal(drafts[2].hint, 'close to licensed wording: "Supports normal muscle function in older adults" (claims-table draft, Body table 1 row 2 cell 1)');
  assert.equal(drafts[3].hint, '');
  // A hint changes nothing else: every draft is still there, with its own claim, tier and location.
  assert.deepEqual(drafts.map((d) => [d.tier, d.location]), [['claims_table', 'Body table 1 row 2 cell 1'], ['research', 'Body paragraph 9'], ['research', 'Body paragraph 10'], ['research', 'Body paragraph 11']]);
  assert.equal(listEntries(root, 'Co').entries.length, 1);
});

// ---- Owner decisions 2026-12-12 (second set)

test('Allowed lists: paragraphs under an Allowed / Lower-Risk … Claims / Use Instead heading go on the claims tab; never under Prohibited, Not allowed, Red Light or Non-Compliant', async () => {
  const brief = ['Zinc Brief', '1. Summary', 'Zinc supports normal immune function in adults, as several trials report.',
    '5. Claim Guidelines', 'Lower-Risk Structure/Function Claims', '“Supports normal immune system function”', '“Helps maintain normal skin health”',
    'Non-Compliant / High-Risk Claims', '“Boosts immunity against every infection”', 'Compliant alternatives', '“Contributes to normal cognitive function”',
    'Red Light Claims', '“Makes colds go away overnight for everyone”', '6. Strength of Evidence', 'Zinc contributes to normal protein synthesis in adults.'].join('\n\n') + '\n';
  const root = tmp();
  addSource(root, 'Co', { name: 'zinc.txt', bytes: Buffer.from(brief), kind: 'research_brief', who: 'Ana', at: AT });
  const src = readSource(root, 'Co', 'S001');
  const placeOf = (t) => src.paragraphs.find((p) => p.text.includes(t)).location;
  const places = claimsPlaces(src);
  for (const t of ['Supports normal immune system function', 'Helps maintain normal skin health', 'Contributes to normal cognitive function']) assert.ok(places.has(placeOf(t)), t);
  for (const t of ['Boosts immunity', 'Makes colds go away', 'Zinc supports normal immune function', 'protein synthesis']) assert.ok(!places.has(placeOf(t)), t);
  // The model says nothing about tiers; code sets them from the heading text.
  const quotes = ['Supports normal immune system function', 'Contributes to normal cognitive function', 'Zinc contributes to normal protein synthesis in adults', 'Zinc supports normal immune function in adults'];
  const { llm } = standIn((req) => ({ entries: quotes.map((q) => pid(req, q) && entry({ para_id: pid(req, q), claim: q, source_quote: q })).filter(Boolean) }));
  const r = await draftBrief(root, 'Co', 'S001', { llm });
  const tiers = Object.fromEntries(r.drafts.map((d) => [d.quote, d.tier]));
  assert.deepEqual(tiers, { 'Supports normal immune system function': 'claims_table', 'Contributes to normal cognitive function': 'claims_table',
    'Zinc supports normal immune function in adults': 'research', 'Zinc contributes to normal protein synthesis in adults': 'research' });
  assert.deepEqual(r.drafts.map((d) => d.tier), ['claims_table', 'claims_table', 'research', 'research'], 'claims tab first');
});

test('disease guard: reducing a risk, preventing or protecting against a condition or event is never drafted (invented sentences)', async () => {
  for (const t of ['To support joint strength and reduce fall/fracture risk', 'May lower the risk of heart problems in adults', 'Helps protect your body against seasonal colds',
    'Reduces your risk of falls as you age', 'Cuts fracture risk in older adults', 'Wards off winter sniffles', 'Risk reduction for people over 60', 'Prevents muscle cramps after exercise']) assert.ok(DISEASE.test(t), t);
  for (const t of ['Supports normal immune system function', 'Supports bone health and calcium absorption', 'Lower-risk structure/function claims', 'High intake can increase the risk of side effects',
    'Supports healthy blood sugar already within normal range']) assert.ok(!DISEASE.test(t), t);
  // Part B: dropped at once (no retry), with the reason.
  const brief = ['Calcium Brief', '1. Summary', 'For older adults: to support bone density and reduce fall/fracture risk, per guidance.', 'Calcium helps protect the body against brittle bones in later life.', 'Calcium supports normal bone structure in adults.'].join('\n\n') + '\n';
  const root = tmp();
  addSource(root, 'Co', { name: 'ca.txt', bytes: Buffer.from(brief), kind: 'research_brief', who: 'Ana', at: AT });
  const qs = ['to support bone density and reduce fall/fracture risk', 'Calcium helps protect the body against brittle bones', 'Calcium supports normal bone structure in adults'];
  const { llm, sent } = standIn((req) => ({ entries: qs.map((q) => pid(req, q) && entry({ para_id: pid(req, q), claim: q, source_quote: q })).filter(Boolean) }));
  const r = await draftBrief(root, 'Co', 'S001', { llm });
  assert.deepEqual(r.drafts.map((d) => d.quote), ['Calcium supports normal bone structure in adults']);
  assert.equal(r.dropped.filter((x) => /disease claim \(including reducing a risk/.test(x.reason)).length, 2);
  assert.equal(sent.length, 1, 'no retry for a disease claim');
  // Part A: a claims-table wording with risk reduction is skipped.
  const fsrc = fake([['Body paragraph 1', '5. Claims'], ...table(1, [['Allowed', 'Not allowed'], ['May reduce the risk of bone fractures', 'Cures osteoporosis'], ['Supports normal bone structure', 'Builds new bone']])]);
  const a = draftRows(fsrc, check(fsrc));
  assert.deepEqual(a.drafts.map((d) => d.claim), ['Supports normal bone structure']);
  assert.match(a.skipped[0].reason, /disease claim/);
});

test('" / " parts: each is a whole wording for the quote check too (2 words at least, still word for word)', () => {
  const root = tmp();
  addSource(root, 'Co', { name: 'b.txt', bytes: Buffer.from('Use instead:\n\n“Supports healthy pregnancy” / “Supports healthy blood sugar already within normal range”\n\nOther text here for context.\n'), kind: 'research_brief', who: 'Ana', at: AT });
  assert.ok(quoteCheck(root, 'Co', { source_id: 'S001', quote: 'Supports healthy pregnancy' }).ok);
  assert.equal(quoteCheck(root, 'Co', { source_id: 'S001', quote: 'Supports healthy pregnancies' }).ok, false);
  assert.equal(quoteCheck(root, 'Co', { source_id: 'S001', quote: 'healthy pregnancy' }).ok, false, 'a piece of a part is not a whole part');
  assert.ok(quoteCheck(root, 'Co', { source_id: 'S001', quote: 'Supports healthy blood sugar already within normal range' }).ok);
});

test('the "close to licensed wording" hint shows on Research-tab rows of the sheet', async () => {
  const brief = ['Zinc Brief', '1. Summary', 'Across trials, zinc supports normal immune system function in adults.', '5. Claim Guidelines', 'Lower-Risk Structure/Function Claims', '“Supports normal immune system function in adults”'].join('\n\n') + '\n';
  const root = tmp();
  addSource(root, 'Co', { name: 'zinc.txt', bytes: Buffer.from(brief), kind: 'research_brief', who: 'Ana', at: AT });
  const qs = ['zinc supports normal immune system function in adults', 'Supports normal immune system function in adults'];
  const { llm } = standIn((req) => ({ entries: qs.map((q) => pid(req, q) && entry({ para_id: pid(req, q), claim: q, source_quote: q })).filter(Boolean) }));
  const r = await draftBrief(root, 'Co', 'S001', { llm });
  const tabs = readSheets(draftSheetXlsx(sheetRows(r.drafts)));
  const H = tabs[1].rows[0].indexOf('Close to licensed wording');
  assert.equal(tabs[1].name, 'Close to licensed wording', 'a research row with a hint is on the client sheet');
  assert.equal(tabs[1].rows.length - 2, 1);
  const claimsAt = r.drafts.find((d) => d.tier === 'claims_table').location;
  assert.equal(tabs[1].rows[2][H], `close to licensed wording: "Supports normal immune system function in adults" (claims-table draft, ${claimsAt})`);
  // A hint never moves a row or merges it: both rows stay, each on its own tab.
  assert.equal(tabs[0].rows.length - 2, 1);
});
