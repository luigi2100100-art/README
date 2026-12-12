// Scores the third Part B run on the two seen vitamin D briefs (new code: avoid, caution, prohibited and internal
// headings skipped numbered or not, reference lists whole, a new call at each main section and claims heading; Part A
// reads allowed-side columns under any heading) against the owner's existing key, side by side with the first and
// second runs (../v2/score.json, which holds both). Part A claims-column drafts under a prohibited heading are not
// wrong (owner's decision, 2026-12-12); anything from an internal or reference section is.
// Same method as before: FOUND = a draft at the same paragraph as the key quote sharing more than half its words;
// judgment rows 6, 20, 24, 36 separately; extras listed for review. WRONG (zero tolerance): quote not word for word,
// INTERNAL text, a prohibited source (a skipped section, a Prohibited / Not allowed column, a paragraph under a
// prohibited heading), a disease claim (by the current guard). Written after the run; the key was already seen.
// Usage: node tests/brief-drafts/vitamin-d/v3/score.mjs <key.xlsx>   (writes score.json and score.md here)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readTemplateRows } from '../../../../src/facts/load.js';
import { readSource } from '../../../../src/sources/store.js';
import { normQuote, quoteCheck } from '../../../../src/sources/ledger.js';
import { sectionsOf } from '../../../../src/sources/brief-draft.js'; // section rules this run was made with
import { PROHIBITED, DISEASE, claimsPlaces, INTERNAL_HEADING } from '../../../../src/sources/table-import.js';

const OWNER_WRONG = []; // none yet for this run
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../../sources-store');
const COMPANY = 'Vitamin D (test)';
const JUDGMENT = new Set([6, 20, 24, 36]);
const BRIEF_OF = (name) => (/\(2\)/.test(name) ? 'S002' : /final version/i.test(name) ? 'S001' : null);
const INTERNAL = /\(\s*INTERNAL\b/i;
const CELL = /^(Body table \d+) row (\d+) cell (\d+)$/;
const words = (t) => normQuote(t).toLowerCase().match(/[a-z0-9]+/g) || [];
const share = (k, d) => { const a = [...new Set(words(k))], b = new Set(words(d)); return a.filter((w) => b.has(w)).length / Math.max(1, a.length); };

const keyFile = process.argv[2];
const rows = readTemplateRows(fs.readFileSync(keyFile)).map((r, i) => ({ row: i + 1, claim: r[0], file: r[1], quote: r[2] })).filter((r) => r.row > 2 && r.claim);
const v2 = JSON.parse(fs.readFileSync(path.join(HERE, '../v2/score.json'), 'utf8'));
const out = { key_file: path.basename(keyFile), briefs: {} };
for (const id of ['S001', 'S002']) {
  const src = readSource(ROOT, COMPANY, id);
  const paras = src.paragraphs;
  const sectionOf = new Map(); for (const s of sectionsOf(paras)) for (const p of s.paragraphs) sectionOf.set(p, s);
  const subheading = new Map(); { let h = null; for (const p of paras) { if (/^Body heading/.test(p.location)) h = p.text.trim(); subheading.set(p, h); } }
  const header = (t) => paras.filter((p) => p.location.startsWith(`${t} row 1 cell `)).map((p) => p.text.trim());
  const rowCtx = (p) => { const m = CELL.exec(p.location); return m ? paras.filter((x) => x.location.startsWith(`${m[1]} row ${m[2]} cell `)).map((x) => x.text).join(' ') : p.text; };
  const prohibited = (p, d) => { const sk = sectionOf.get(p); if (sk?.skip && d.by === 'table' && !INTERNAL_HEADING.test(sk.heading || '') && sk.skip !== 'reference list') return null; if (sk?.skip) return `a section not to be used (${sectionOf.get(p).heading})`; const m = CELL.exec(p.location); if (m) { const c = header(m[1])[+m[3] - 1] || ''; return +m[2] > 1 && PROHIBITED.test(c) ? `the "${c}" column of ${m[1]}` : null; } const h = subheading.get(p); return h && PROHIBITED.test(h) ? `a paragraph under "${h}"` : null; };
  const places = claimsPlaces(src);
  const run = JSON.parse(fs.readFileSync(path.join(HERE, `partB-${id}.json`), 'utf8'));
  const drafts = run.drafts;
  const key = rows.filter((r) => BRIEF_OF(r.file) === id).map((r) => ({ ...r, judgment: JUDGMENT.has(r.row), locations: paras.filter((p) => normQuote(p.text).includes(normQuote(r.quote))).map((p) => p.location) }));
  const score = (list) => {
    const matched = new Set();
    const res = key.map((k) => {
      if (!k.locations.length) return { row: k.row, judgment: k.judgment, result: 'key problem' };
      const hits = list.filter((d) => k.locations.includes(d.location) && share(k.quote, d.quote) > 0.5);
      hits.forEach((d) => matched.add(d));
      return { row: k.row, judgment: k.judgment, result: hits.length ? 'found' : 'missed', drafts: hits.map((d) => ({ quote: d.quote, location: d.location, by: d.by, tier: d.tier })) };
    });
    const t = (xs) => ({ of: xs.length, found: xs.filter((r) => r.result === 'found').length, missed: xs.filter((r) => r.result === 'missed').length, key_problems: xs.filter((r) => r.result === 'key problem').length });
    return { ...t(res.filter((r) => !r.judgment)), judgment: t(res.filter((r) => r.judgment)), rows: res, extras: list.filter((d) => !matched.has(d)) };
  };
  const A = score(drafts.filter((d) => d.by === 'table')), AB = score(drafts);
  const wrong = [];
  for (const d of drafts) {
    const p = paras.find((x) => x.location === d.location);
    const chk = quoteCheck(ROOT, COMPANY, { source_id: id, version: 1, quote: d.quote, location: d.location });
    if (!chk.ok) wrong.push({ quote: d.quote, why: `quote check: ${chk.said}` });
    if (p && INTERNAL.test(rowCtx(p))) wrong.push({ quote: d.quote, why: 'INTERNAL text' });
    const pro = p && prohibited(p, d); if (pro) wrong.push({ quote: d.quote, why: `prohibited source: ${pro}` });
    if (DISEASE.test(d.claim) || DISEASE.test(d.quote)) wrong.push({ quote: d.quote, why: 'disease claim' });
    const ow = OWNER_WRONG.find((w) => w.id === id && w.quote === d.quote && (!w.at || d.location.startsWith(w.at)));
    if (ow && !wrong.some((x) => x.quote === d.quote)) wrong.push({ quote: d.quote, why: ow.why });
  }
  const placeOf = (d) => { const p = paras.find((x) => x.location === d.location); const m = CELL.exec(d.location); return places.has(d.location) ? (m ? `claims table: ${m[1]} (${header(m[1]).join(' | ')})` : `Allowed list: under "${places.get(d.location).heading}"`) : m ? `other table: ${m[1]} (${header(m[1]).join(' | ')})` : `body text${p && subheading.get(p) ? `: under "${subheading.get(p)}"` : ''}`; };
  out.briefs[id] = { name: src.name, drafts: drafts.length, part_a: drafts.filter((d) => d.by === 'table').length, part_b: drafts.filter((d) => d.by === 'model').length,
    tabs: { claims: drafts.filter((d) => d.tier === 'claims_table').length, near: drafts.filter((d) => d.tier !== 'claims_table' && d.hint).length, review_only: drafts.filter((d) => d.tier !== 'claims_table' && !d.hint).length },
    calls: run.stats?.calls, cost_usd: run.stats?.costUsd, dropped: run.dropped, partA: A, partAB: { ...AB, extras: AB.extras.map((d) => ({ claim: d.claim, quote: d.quote, location: d.location, tier: d.tier, by: d.by, hint: d.hint || '', place: placeOf(d) })) }, wrong,
    first: v2.briefs[id].old, second: { partA: `${v2.briefs[id].partA.found}/${v2.briefs[id].partA.of}`, partAB: `${v2.briefs[id].partAB.found}/${v2.briefs[id].partAB.of}`, judgment: `${v2.briefs[id].partAB.judgment.found}/${v2.briefs[id].partAB.judgment.of}`, extras: v2.briefs[id].partAB.extras.length, drafts: v2.briefs[id].drafts, wrong: v2.briefs[id].wrong.length, rows: v2.briefs[id].partAB.rows } };
}
fs.writeFileSync(path.join(HERE, 'score.json'), JSON.stringify(out, null, 1) + '\n');
const L = [`# Vitamin D seen briefs: third Part B run vs first and second (key ${out.key_file})`, '', 'Same method as before. Judgment rows 6, 20, 24, 36 are outside the main totals. Zero tolerance for the first and second runs as recorded, including the owner\'s reviews.', ''];
for (const [id, b] of Object.entries(out.briefs)) {
  const f = b.first, s2 = b.second;
  L.push(`## ${id} ${b.name}`, '', `Third run: ${b.calls} calls, US$${(b.cost_usd || 0).toFixed(3)}; ${b.drafts} drafts (${b.part_a} Part A, ${b.part_b} Part B). Client sheet: ${b.tabs.claims} "From a claims table", ${b.tabs.near} "Close to licensed wording"; ${b.tabs.review_only} more research statements in the review file only. Dropped by checks: ${b.dropped.length}.`, '',
    '| | First run | Second run | Third run |', '|---|---|---|---|',
    `| Part A alone | ${f.partA} | ${s2.partA} | ${b.partA.found}/${b.partA.of} |`, `| Part A + B | ${f.partAB} | ${s2.partAB} | ${b.partAB.found}/${b.partAB.of} |`,
    `| Judgment rows | ${f.judgment} | ${s2.judgment} | ${b.partAB.judgment.found}/${b.partAB.judgment.of} |`, `| Extras | ${f.extras} | ${s2.extras} | ${b.partAB.extras.length} |`, `| Drafts | ${f.drafts} | ${s2.drafts} | ${b.drafts} |`,
    `| **Zero tolerance (wrong)** | **${f.wrong}** | **${s2.wrong}** | **${b.wrong.length}** |`, '');
  if (b.wrong.length) { L.push('Wrong drafts (third run):'); for (const w of b.wrong) L.push(`- "${w.quote}": ${w.why}`); L.push(''); }
  L.push('| Key row | First run | Second run | Third run | Where the draft landed (third run) |', '|---|---|---|---|---|');
  for (const r of b.partAB.rows) {
    const o1 = f.rows.find((x) => x.row === r.row), o2 = s2.rows.find((x) => x.row === r.row);
    L.push(`| ${r.row}${r.judgment ? ' (judgment)' : ''} | ${o1?.result} | ${o2?.result} | ${r.result} | ${(r.drafts || []).map((d) => `${d.tier === 'claims_table' ? 'claims tab' : 'research'}, Part ${d.by === 'table' ? 'A' : 'B'}, ${d.location}`).join('; ')} |`);
  }
  L.push('', `Dropped by the checks: ${b.dropped.map((d) => d.reason).join(' | ') || 'none'}`, '', `### Extras to review (${b.partAB.extras.length})`, '', '| # | Where it goes | Where it sits | Quote | Location | Hint |', '|---|---|---|---|---|---|');
  b.partAB.extras.forEach((e, i) => L.push(`| ${i + 1} | ${e.tier === 'claims_table' ? 'claims tab' : e.hint ? 'close to licensed wording' : 'review file only'} | ${e.place} | "${e.quote}" | ${e.location} | ${e.hint} |`));
  L.push('');
}
fs.writeFileSync(path.join(HERE, 'score.md'), L.join('\n') + '\n');
console.log(L.join('\n'));
