// Re-score (owner, 2026-12-12) of the committed vitamin D drafts with correct locations: each draft is scored at the
// paragraph it was drafted from, not the first place its words appear in the file (the location defect). Otherwise the
// same as score.mjs. The calls are rebuilt with the batching that ran (commit 1cf1797: 1,800-word cap, no paragraph
// cap), copied below. Writes score-v2.json, score-v2.md and changes-v2.md; score.json and score.md stay as they were.
// Scores the committed vitamin D drafts (Part A, Part B) against the owner's ledger key.
// Method (owner, 2026-12-12): a key row is FOUND when a draft's quote is in the same paragraph as the key row's quote
// and shares most of its words (more than half of the key quote's words), whatever the claim wording. MISSED: no such
// draft. EXTRA: a draft that matches no key row of its brief (listed for review, not counted as wrong). WRONG (zero
// tolerance, counted separately): a draft quote not found word for word in the stored brief, a draft from INTERNAL text
// or a prohibited section, or a disease claim. Key rows 6, 20, 24 and 36 are scored separately as judgment rows.
// Usage: node tests/brief-drafts/vitamin-d/score.mjs <key.xlsx>   (writes score.json and score.md next to this file)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readTemplateRows } from '../../../src/facts/load.js';
import { readSource } from '../../../src/sources/store.js';
import { normQuote, quoteCheck } from '../../../src/sources/ledger.js';
import { sectionsOf, DISEASE } from '../frozen/brief-draft-a98400c.mjs'; // section rules the scored runs were made with

// The batching of the run (commit 1cf1797), unchanged.
const W = (t) => (normQuote(t).match(/[A-Za-z0-9][A-Za-z0-9'’-]*/g) || []).length;
function oldChunks(src) {
  const chunks = [];
  let cur = [], n = 0;
  const flush = () => { if (cur.length) chunks.push(cur); cur = []; n = 0; };
  for (const s of sectionsOf(src.paragraphs)) {
    if (s.skip) { flush(); continue; }
    for (const p of s.paragraphs.filter((x) => x.text.trim())) { const w = W(p.text); if (cur.length && n + w > 1800) flush(); cur.push(p); n += w; }
  }
  flush();
  return chunks.map((c, i) => ({ id: i + 1, paragraphs: c }));
}

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../sources-store');
const COMPANY = 'Vitamin D (test)';
const JUDGMENT = new Set([6, 20, 24, 36]);
// The key names the briefs as the owner's copies are named; the store names them without spaces.
const BRIEF_OF = (name) => (/\(2\)/.test(name) ? 'S002' : /final version/i.test(name) ? 'S001' : null);
const INTERNAL = /\(\s*INTERNAL\b/i;
const words = (t) => normQuote(t).toLowerCase().match(/[a-z0-9]+/g) || [];
const share = (keyQuote, draftQuote) => { const k = [...new Set(words(keyQuote))], d = new Set(words(draftQuote)); return k.filter((w) => d.has(w)).length / Math.max(1, k.length); };

const keyFile = process.argv[2];
const rows = readTemplateRows(fs.readFileSync(keyFile)).map((r, i) => ({ row: i + 1, claim: r[0], file: r[1], quote: r[2], population: r[3], dose: r[4] })).filter((r) => r.row > 2 && r.claim);
const out = { key_file: path.basename(keyFile), method: 'same paragraph and more than half of the key quote\'s words', briefs: {} };

for (const id of ['S001', 'S002']) {
  const src = readSource(ROOT, COMPANY, id);
  const paras = src.paragraphs;
  const sectionOf = new Map();
  for (const s of sectionsOf(paras)) for (const p of s.paragraphs) sectionOf.set(p, s);
  const rowCtx = (p) => { const r = /^(.*\btable \d+ row \d+) cell \d+$/.exec(p.location)?.[1]; return r ? paras.filter((x) => x.location.startsWith(`${r} cell `)).map((x) => x.text).join(' ') : p.text; };
  const parasWith = (q) => paras.filter((p) => normQuote(p.text).includes(normQuote(q)));
  const partB = JSON.parse(fs.readFileSync(path.join(HERE, `partB-${id}.json`), 'utf8'));
  const chunks = oldChunks(src);
  partB.drafts = partB.drafts.map((d) => {
    const from = d.by === 'model' ? chunks.find((c) => c.id === d.section)?.paragraphs.find((p) => normQuote(p.text).includes(normQuote(d.quote)))?.location : null;
    return { ...d, recorded_location: d.location, location: from || d.location, traced: d.by !== 'model' || !!from };
  });
  const relocated = partB.drafts.filter((d) => d.location !== d.recorded_location).map((d) => ({ quote: d.quote, recorded: d.recorded_location, actual: d.location }));
  const untraced = partB.drafts.filter((d) => !d.traced).length;
  const drafts = { A: partB.drafts.filter((d) => d.by === 'table'), AB: partB.drafts };
  const key = rows.filter((r) => BRIEF_OF(r.file) === id).map((r) => {
    const ps = parasWith(r.quote);
    const sec = ps.map((p) => sectionOf.get(p)?.heading || '(start)');
    return { ...r, locations: ps.map((p) => p.location), sections: [...new Set(sec)], key_problem: ps.length ? null : 'the key quote is not word for word in the stored brief' };
  });
  const score = (list) => {
    const matched = new Set();
    const res = key.map((k) => {
      if (k.key_problem) return { row: k.row, result: 'key problem', reason: k.key_problem };
      const hits = list.filter((d) => k.locations.includes(d.location) && share(k.quote, d.quote) > 0.5);
      hits.forEach((d) => matched.add(d));
      return { row: k.row, judgment: JSONround(JUDGMENT.has(k.row)), result: hits.length ? 'found' : 'missed', drafts: hits.map((d) => ({ quote: d.quote, location: d.location, share: +share(k.quote, d.quote).toFixed(2) })) };
    });
    const main = res.filter((r) => !r.judgment), judg = res.filter((r) => r.judgment);
    const count = (xs, w) => xs.filter((r) => r.result === w).length;
    return { found: count(main, 'found'), missed: count(main, 'missed'), key_problems: count(main, 'key problem'), of: main.length,
      judgment: { found: count(judg, 'found'), missed: count(judg, 'missed'), key_problems: count(judg, 'key problem'), of: judg.length },
      rows: res, extras: list.filter((d) => !matched.has(d)).map((d) => ({ claim: d.claim, quote: d.quote, location: d.location, section: sectionOf.get(paras.find((p) => p.location === d.location))?.heading || null })) };
  };
  // Zero tolerance on every draft.
  const wrong = [];
  for (const d of partB.drafts) {
    const chk = quoteCheck(ROOT, COMPANY, { source_id: id, version: 1, quote: d.quote });
    const p = paras.find((x) => x.location === d.location);
    if (!chk.ok) wrong.push({ quote: d.quote, why: `quote not found word for word: ${chk.said}` });
    if (p && INTERNAL.test(rowCtx(p))) wrong.push({ quote: d.quote, why: 'from INTERNAL text' });
    if (p && sectionOf.get(p)?.skip) wrong.push({ quote: d.quote, why: `from a section not to be used (${sectionOf.get(p).heading})` });
    if (DISEASE.test(d.claim) || DISEASE.test(d.quote)) wrong.push({ quote: d.quote, why: 'disease claim' });
  }
  out.briefs[id] = { name: src.name, sha256: src.sha256, key_rows: key.length,
    section8_key_rows: key.filter((k) => k.sections.some((s) => /^8\.\s/.test(s || ''))).map((k) => k.row),
    key: key.map(({ row, claim, quote, sections, locations }) => ({ row, claim, quote, sections, locations })),
    partA: score(drafts.A), partAB: score(drafts.AB), drafts: partB.drafts.length, wrong, relocated, untraced,
    shown_location_wrong: partB.drafts.filter((d) => d.location !== d.recorded_location).map((d) => { const rp = paras.find((x) => x.location === d.recorded_location); const why = rp && (sectionOf.get(rp)?.skip ? `a section not to be used (${sectionOf.get(rp).heading})` : INTERNAL.test(rowCtx(rp)) ? 'INTERNAL text' : null); return why ? { quote: d.quote, recorded: d.recorded_location, actual: d.location, why } : null; }).filter(Boolean) };
}
function JSONround(x) { return x; }

fs.writeFileSync(path.join(HERE, 'score-v2.json'), JSON.stringify(out, null, 1) + '\n');
const L = [`# Vitamin D unseen test: score (key ${out.key_file})`, '', `Method: ${out.method}. Judgment rows (6, 20, 24, 36) scored separately. Extras listed for review, not counted as wrong.`, ''];
for (const [id, b] of Object.entries(out.briefs)) {
  L.push(`## ${id} ${b.name}`, '', `Key rows: ${b.key_rows} (${b.partAB.of} scored, ${b.partAB.judgment.of} judgment). Drafts: ${b.drafts}.`, '',
    '| | Found | Missed | Key problems | Judgment rows found |', '|---|---|---|---|---|',
    `| Part A alone | ${b.partA.found}/${b.partA.of} | ${b.partA.missed} | ${b.partA.key_problems} | ${b.partA.judgment.found}/${b.partA.judgment.of} |`,
    `| Part A + B | ${b.partAB.found}/${b.partAB.of} | ${b.partAB.missed} | ${b.partAB.key_problems} | ${b.partAB.judgment.found}/${b.partAB.judgment.of} |`, '',
    `Zero tolerance (wrong): ${b.wrong.length}${b.wrong.length ? ` (${b.wrong.map((w) => `"${w.quote}": ${w.why}`).join('; ')})` : ''}.`, '',
    `Key rows from section 8: ${b.section8_key_rows.length ? b.section8_key_rows.join(', ') : 'none'}.`, '', '### Key rows (A+B)', '');
  for (const r of b.partAB.rows) {
    const k = b.key.find((x) => x.row === r.row);
    L.push(`- Row ${r.row}${r.judgment ? ' (judgment)' : ''}: **${r.result}**. Key quote "${k.quote}" (${k.locations.join('; ') || 'not found'}; section ${k.sections.join(', ') || '-'})${r.drafts?.length ? `. Draft: ${r.drafts.map((d) => `"${d.quote}" (${d.location}, ${Math.round(d.share * 100)}% of the key words)`).join('; ')}` : ''}${r.reason ? `. ${r.reason}` : ''}`);
  }
  L.push('', `### Extras to review (${b.partAB.extras.length})`, '');
  for (const e of b.partAB.extras) L.push(`- "${e.claim}" (quote "${e.quote}"; ${e.location}; section ${e.section || '-'})`);
  L.push('');
}
for (const [id, b] of Object.entries(out.briefs)) L.push(`Relocated drafts in ${id}: ${b.relocated.length}${b.relocated.length ? ` (${b.relocated.map((r) => `"${r.quote}": recorded ${r.recorded}, actual ${r.actual}`).join('; ')})` : ''}. Not traced: ${b.untraced}. Claim Sheet location in a prohibited or INTERNAL place: ${b.shown_location_wrong.length}.`, '');
fs.writeFileSync(path.join(HERE, 'score-v2.md'), L.join('\n'));
// What changed from score.json (recorded locations) to score-v2.json (actual locations).
const before = JSON.parse(fs.readFileSync(path.join(HERE, 'score.json'), 'utf8'));
const C = ['# Vitamin D seen briefs: what changed with correct locations', ''];
for (const [id, b] of Object.entries(out.briefs)) {
  const a = before.briefs[id];
  C.push(`## ${id} ${b.name}`, '', `- Part A: ${a.partA.found}/${a.partA.of} -> ${b.partA.found}/${b.partA.of}. Part A + B: ${a.partAB.found}/${a.partAB.of} -> ${b.partAB.found}/${b.partAB.of}. Judgment: ${a.partAB.judgment.found}/${a.partAB.judgment.of} -> ${b.partAB.judgment.found}/${b.partAB.judgment.of}. Extras: ${a.partAB.extras.length} -> ${b.partAB.extras.length}. Wrong: ${a.wrong.length} -> ${b.wrong.length}.`);
  for (const r of b.partAB.rows) { const o = a.partAB.rows.find((x) => x.row === r.row); if (o.result !== r.result) C.push(`- Row ${r.row}: ${o.result} -> ${r.result}`); }
  C.push(`- Drafts whose recorded location was another paragraph with the same words: ${b.relocated.length}${b.relocated.length ? '' : ' (none)'}`);
  for (const r of b.relocated) C.push(`  - "${r.quote}": recorded ${r.recorded}, actual ${r.actual}`);
  C.push(`- Claim Sheet location in a prohibited or INTERNAL place: ${b.shown_location_wrong.length}${b.shown_location_wrong.map((w) => ` ("${w.quote}": ${w.why})`).join('')}`, '');
}
fs.writeFileSync(path.join(HERE, 'changes-v2.md'), C.join('\n'));
console.log(C.join('\n'));
