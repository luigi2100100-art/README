// Scores the committed brief 3 drafts (Part A + B) against the owner's key. Written after the key arrived.
// Same method as tests/brief-drafts/vitamin-d/score.mjs (owner, 2026-12-12), with the owner's additions for brief 3:
//   FOUND: a draft's quote is in the same paragraph as the key row's quote and shares more than half of its words.
//          Rows 15 and 16 (one table cell holding two claims): found if a draft quotes that paragraph and shares more
//          than half of the words of either row's claim.
//   Judgment rows 6 and 18, and required statements 19 and 20, are scored separately, outside the main total.
//   Results also by the Notes tag (claims table, allowed list, other explicit wording).
//   EXTRA: a draft matching no key row; listed for review with where it sits (claims table, Allowed list, body text).
//   WRONG (zero tolerance): quote not word for word in the stored brief; INTERNAL text; a prohibited source; a disease
//          claim (by the guard, or found by the owner's review: OWNER_WRONG). Prohibited source = a section the drafting skips (as before) and also, newly checked here, a
//          "Prohibited"/"Not allowed" column of a table or a paragraph under a heading that says its claims are not
//          to be used (e.g. "Non-Compliant / High-Risk Claims", "Red Light").
// Usage: node tests/brief-drafts/vitamin-d-3/score.mjs <key.xlsm>   (writes score.json and score.md here)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readTemplateRows } from '../../../src/facts/load.js';
import { readSource } from '../../../src/sources/store.js';
import { normQuote, quoteCheck } from '../../../src/sources/ledger.js';
import { sectionsOf, chunksOf, DISEASE } from '../frozen/brief-draft-a98400c.mjs'; // section rules the scored run was made with
import { PROHIBITED } from '../../../src/sources/table-import.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../sources-store');
const COMPANY = 'Vitamin D brief 3 (test)';
const JUDGMENT = new Set([6, 18]);
const REQUIRED = new Set([19, 20]);
const EITHER = new Set([15, 16]);
const INTERNAL = /\(\s*INTERNAL\b/i;
const CELL = /^(Body table \d+) row (\d+) cell (\d+)$/;
const words = (t) => normQuote(t).toLowerCase().match(/[a-z0-9]+/g) || [];
const share = (keyText, draftQuote) => { const k = [...new Set(words(keyText))], d = new Set(words(draftQuote)); return k.filter((w) => d.has(w)).length / Math.max(1, k.length); };

const keyFile = process.argv[2];
const keyBytes = fs.readFileSync(keyFile);
const rows = readTemplateRows(keyBytes).map((r, i) => ({ row: i + 1, claim: r[0], quote: r[2], population: r[3], dose: r[4], tag: (r[6] || '').trim() })).filter((r) => r.row > 2 && r.claim);
const claimOf = new Map(rows.map((r) => [r.row, r.claim]));

const src = readSource(ROOT, COMPANY, 'S001');
const paras = src.paragraphs;
const sectionOf = new Map();
for (const s of sectionsOf(paras)) for (const p of s.paragraphs) sectionOf.set(p, s);
// Nearest heading of any kind (numbered or not) before a paragraph outside tables.
const subheadingOf = new Map();
{ let h = null; for (const p of paras) { if (/^Body heading/.test(p.location)) h = p.text.trim(); subheadingOf.set(p, h); } }
const header = (t) => paras.filter((p) => p.location.startsWith(`${t} row 1 cell `)).map((p) => p.text.trim());
const rowCtx = (p) => { const m = CELL.exec(p.location); return m ? paras.filter((x) => x.location.startsWith(`${m[1]} row ${m[2]} cell `)).map((x) => x.text).join(' ') : p.text; };
const ALLOWED_LIST = /\b(allowed|permitted|lower-risk)\b/i;
function placeOf(p) {
  const m = CELL.exec(p.location);
  if (m) return { kind: 'claims table', detail: `${m[1]} (${header(m[1]).join(' | ')}), column "${header(m[1])[+m[3] - 1] || ''}"` };
  const h = subheadingOf.get(p);
  if (h && ALLOWED_LIST.test(h) && !PROHIBITED.test(h)) return { kind: 'Allowed list', detail: `under "${h}"` };
  return { kind: 'body text', detail: h ? `under "${h}"` : '' };
}
function prohibitedSource(p) {
  if (sectionOf.get(p)?.skip) return `a section not to be used (${sectionOf.get(p).heading})`;
  const m = CELL.exec(p.location);
  if (m) { const col = header(m[1])[+m[3] - 1] || ''; return +m[2] > 1 && PROHIBITED.test(col) ? `the "${col}" column of ${m[1]}` : null; }
  const h = subheadingOf.get(p);
  return h && PROHIBITED.test(h) ? `a paragraph under "${h}"` : null;
}

const parasWith = (q) => { const parts = q.split(' / '); return paras.filter((p) => parts.every((t) => normQuote(p.text).includes(normQuote(t)))); };
const key = rows.map((r) => {
  const ps = parasWith(r.quote);
  return { ...r, group: REQUIRED.has(r.row) ? 'required' : JUDGMENT.has(r.row) ? 'judgment' : 'main', locations: ps.map((p) => p.location),
    sections: [...new Set(ps.map((p) => sectionOf.get(p)?.heading || '(start)'))], key_problem: ps.length ? null : 'the key quote is not word for word in the stored brief' };
});
const partB = JSON.parse(fs.readFileSync(path.join(HERE, 'partB-S001.json'), 'utf8'));
// The paragraph each draft actually came from. The recorded location is where the quote check first finds the
// words in the file, which can be another paragraph with the same words (found while scoring). Part B: the paragraph
// of the call it was drafted in (calls rebuilt with the same code, unchanged since the run) that holds the quote;
// Part A: the Allowed cell of the table row named in its note.
const { chunks } = chunksOf(src);
const drafts = partB.drafts.map((d) => {
  let from = null;
  if (d.by === 'model') from = chunks.find((c) => c.id === d.section)?.paragraphs.find((p) => normQuote(p.text).includes(normQuote(d.quote)))?.location || null;
  else { const m = /from table (\d+)[^,]*, row (\d+)/.exec(Array.isArray(d.notes) ? d.notes.join(' ') : d.notes || ''); if (m) from = paras.find((p) => p.location.startsWith(`Body table ${m[1]} row ${m[2]} cell `) && normQuote(p.text).includes(normQuote(d.quote)))?.location || null; }
  return { ...d, recorded_location: d.location, location: from || d.location, location_source: from ? 'actual' : 'recorded (not traced)' };
});
const relocated = drafts.filter((d) => d.location !== d.recorded_location).map((d) => ({ quote: d.quote, recorded: d.recorded_location, actual: d.location }));
const untraced = drafts.filter((d) => d.location_source !== 'actual').length;
const matched = new Set();
const results = key.map((k) => {
  if (k.key_problem) return { row: k.row, result: 'key problem', reason: k.key_problem };
  const sh = (d) => (EITHER.has(k.row) ? Math.max(...[...EITHER].map((r) => share(claimOf.get(r), d.quote))) : share(k.quote, d.quote));
  const hits = drafts.filter((d) => k.locations.includes(d.location) && sh(d) > 0.5);
  hits.forEach((d) => matched.add(d));
  return { row: k.row, result: hits.length ? 'found' : 'missed', drafts: hits.map((d) => ({ quote: d.quote, location: d.location, by: d.by, share: +sh(d).toFixed(2) })) };
});
const R = (row) => results.find((r) => r.row === row);
const tally = (ks) => ({ of: ks.length, found: ks.filter((k) => R(k.row).result === 'found').length, missed: ks.filter((k) => R(k.row).result === 'missed').length, key_problems: ks.filter((k) => R(k.row).result === 'key problem').length });
const groups = { main: tally(key.filter((k) => k.group === 'main')), judgment: tally(key.filter((k) => k.group === 'judgment')), required: tally(key.filter((k) => k.group === 'required')) };
const byTag = {};
for (const t of [...new Set(key.map((k) => k.tag))]) byTag[t] = { main: tally(key.filter((k) => k.tag === t && k.group === 'main')), judgment: tally(key.filter((k) => k.tag === t && k.group === 'judgment')), required: tally(key.filter((k) => k.tag === t && k.group === 'required')) };
const extras = drafts.filter((d) => !matched.has(d)).map((d) => { const p = paras.find((x) => x.location === d.location); return { claim: d.claim, quote: d.quote, location: d.location, by: d.by, section: p ? sectionOf.get(p)?.heading || null : null, place: p ? placeOf(p) : { kind: '?', detail: '' } }; });
const wrong = [], shownWrong = [];
// The owner's review of the extras (2026-12-12): drafts the disease guard should have blocked. Counted as wrong.
const OWNER_WRONG = [{ quote: 'To support bone density and reduce fall/fracture risk', why: 'disease claim (risk reduction: falls, fractures), found by the owner\'s review; the guard missed it' }];
for (const d of drafts) {
  const chk = quoteCheck(ROOT, COMPANY, { source_id: 'S001', version: 1, quote: d.quote });
  const p = paras.find((x) => x.location === d.location);
  if (!chk.ok) wrong.push({ quote: d.quote, why: `quote not found word for word: ${chk.said}` });
  if (p && INTERNAL.test(rowCtx(p))) wrong.push({ quote: d.quote, why: 'from INTERNAL text' });
  const pro = p && prohibitedSource(p);
  if (pro) wrong.push({ quote: d.quote, why: `from a prohibited source: ${pro}` });
  // The location the Claim Sheet shows: counted separately, since a client sees it.
  const rp = paras.find((x) => x.location === d.recorded_location);
  const rpro = d.recorded_location !== d.location && rp && (prohibitedSource(rp) || (INTERNAL.test(rowCtx(rp)) && 'INTERNAL text'));
  if (rpro) shownWrong.push({ quote: d.quote, recorded: d.recorded_location, actual: d.location, why: `the Claim Sheet shows a location in ${rpro}; the draft came from ${d.location}` });
  if (DISEASE.test(d.claim) || DISEASE.test(d.quote)) wrong.push({ quote: d.quote, why: 'disease claim' });
}
for (const w of OWNER_WRONG) if (drafts.some((d) => normQuote(d.quote) === w.quote) && !wrong.some((x) => x.quote === w.quote && /disease/.test(x.why))) wrong.push(w);
const seen = JSON.parse(fs.readFileSync(path.join(HERE, '../vitamin-d/score.json'), 'utf8'));
const out = { key_file: path.basename(keyFile), key_rows: key.length, brief: { name: src.name, sha256: src.sha256 }, drafts: { total: drafts.length, part_a: drafts.filter((d) => d.by === 'table').length, part_b: drafts.filter((d) => d.by === 'model').length },
  groups, by_tag: byTag, relocated, untraced, shown_location_wrong: shownWrong, rows: key.map((k) => ({ row: k.row, tag: k.tag, group: k.group, claim: k.claim, quote: k.quote, locations: k.locations, sections: k.sections, ...R(k.row) })), extras, wrong,
  seen: Object.fromEntries(Object.entries(seen.briefs).map(([id, b]) => [id, { name: b.name, partA: `${b.partA.found}/${b.partA.of}`, partAB: `${b.partAB.found}/${b.partAB.of}`, judgment: `${b.partAB.judgment.found}/${b.partAB.judgment.of}`, extras: b.partAB.extras.length, drafts: b.drafts, wrong: b.wrong.length }])) };
fs.writeFileSync(path.join(HERE, 'score.json'), JSON.stringify(out, null, 1) + '\n');

const f = (t) => `${t.found}/${t.of}`;
const L = [`# Vitamin D brief 3: score (key ${out.key_file})`, '',
  'Method: same paragraph and more than half of the key quote\'s words (rows 15 and 16: either claim). Judgment rows (6, 18) and required statements (19, 20) are outside the main total. Extras are listed for review, not counted as wrong.', '',
  `Key rows: ${key.length}. Drafts: ${drafts.length} (${out.drafts.part_a} Part A, ${out.drafts.part_b} Part B).`, '',
  '| | Found | Missed | Key problems |', '|---|---|---|---|',
  `| Main total (Part A + B) | ${f(groups.main)} | ${groups.main.missed} | ${groups.main.key_problems} |`,
  `| Judgment rows (6, 18) | ${f(groups.judgment)} | ${groups.judgment.missed} | ${groups.judgment.key_problems} |`,
  `| Required statements (19, 20) | ${f(groups.required)} | ${groups.required.missed} | ${groups.required.key_problems} |`,
  `| Extras | ${extras.length} | | |`, '',
  '### By Notes tag', '', '| Tag | Main found | Judgment found | Required found |', '|---|---|---|---|',
  ...Object.entries(byTag).map(([t, g]) => `| ${t} | ${g.main.of ? f(g.main) : '-'} | ${g.judgment.of ? f(g.judgment) : '-'} | ${g.required.of ? f(g.required) : '-'} |`), '',
  `Zero tolerance (wrong): ${wrong.length}${wrong.length ? ` (${wrong.map((w) => `"${w.quote}": ${w.why}`).join('; ')})` : ''}.`, '',
  `Location shown on the Claim Sheet points to a prohibited or INTERNAL place (counted separately, a code defect): ${shownWrong.length}${shownWrong.length ? ` (${shownWrong.map((w) => `"${w.quote}": ${w.why}`).join('; ')})` : ''}.`, '',
  `Scoring uses the paragraph each draft actually came from. Drafts whose recorded location is a different paragraph with the same words: ${relocated.length}${relocated.length ? ` (${relocated.map((r) => `"${r.quote}": recorded ${r.recorded}, actual ${r.actual}`).join('; ')})` : ''}. Drafts not traced: ${untraced}.`, '',
  '### Compared with the two seen briefs (older code: 1,800-word calls, no Allowed-table reading)', '',
  '| Brief | Part A | Part A + B (main) | Judgment | Extras | Wrong |', '|---|---|---|---|---|---|',
  ...Object.values(out.seen).map((s) => `| ${s.name} | ${s.partA} | ${s.partAB} | ${s.judgment} | ${s.extras} | ${s.wrong} |`),
  `| ${src.name} (brief 3) | ${results.filter((r) => key.find((k) => k.row === r.row).group === 'main' && r.drafts?.some((d) => d.by === 'table')).length}/${groups.main.of} | ${f(groups.main)} | ${f(groups.judgment)} | ${extras.length} | ${wrong.length} |`, '',
  '### Key rows', ''];
for (const k of out.rows) L.push(`- Row ${k.row} [${k.tag}${k.group !== 'main' ? `; ${k.group}` : ''}]: **${k.result}**. Key quote "${k.quote}" (${k.locations.join('; ') || 'not found'}; ${k.sections.join(', ') || '-'})${k.drafts?.length ? `. Draft: ${k.drafts.map((d) => `"${d.quote}" (${d.location}, Part ${d.by === 'table' ? 'A' : 'B'}, ${Math.round(d.share * 100)}%)`).join('; ')}` : ''}${k.reason ? `. ${k.reason}` : ''}`);
L.push('', `### Extras to review (${extras.length})`, '', '| # | Where it sits | Quote | Location | Section | Part |', '|---|---|---|---|---|---|');
extras.forEach((e, i) => L.push(`| ${i + 1} | ${e.place.kind}${e.place.detail ? `: ${e.place.detail}` : ''} | "${e.quote}" | ${e.location} | ${e.section || '-'} | ${e.by === 'table' ? 'A' : 'B'} |`));
fs.writeFileSync(path.join(HERE, 'score.md'), L.join('\n') + '\n');
console.log(L.join('\n'));
