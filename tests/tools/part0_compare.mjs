// Before/after table for Part 0 (cards by claim, severity by claim), from two snapshots of the same saved runs.
// node tests/tools/part0_compare.mjs <before.json> <after.json> [--out file.md]
import fs from 'node:fs';
import { QUALIFIER } from '../../src/detect/detect.js';

const args = process.argv.slice(2);
const oi = args.indexOf('--out');
const out = oi >= 0 ? args.splice(oi, 2)[1] : null;
const [B, A] = args.map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
const esc = (t) => String(t ?? '').replace(/\|/g, '/').replace(/\s+/g, ' ').trim();
const L = ['# Part 0 before and after (same saved model answers, code only)', '',
  'Before = the code before Part 0; after = cards by claim with one primary rule, "keep it once", disclaimer notes, FTC-SUB-01 severity by claim, and rejected medium health claims kept under "worth a look". No model calls: every number comes from the saved runs listed.', '',
  '| Run | Strict high / all (before → after) | Any rule high / all | Clean docs: cards (before → after) | Cards | Cards per 1,000 words | Docs over 8 per 1,000 words | Highest per 1,000 words | Disclaimer lines as their own card | Worth a look | Set aside |',
  '|---|---|---|---|---|---|---|---|---|---|---|'];
const problems = [];
const changes = [];
for (const label of Object.keys(B)) {
  const b = B[label], a = A[label];
  const sum = (s, k) => Object.values(s.docs).reduce((n, d) => n + (typeof k === 'function' ? k(d) : d[k]), 0);
  const words = sum(b, 'words');
  const per = (d) => (d.words ? 1000 * d.cards / d.words : 0);
  const over = (s) => Object.values(s.docs).filter((d) => per(d) > 8).length;
  const max = (s) => Math.max(...Object.values(s.docs).map(per)).toFixed(1);
  const cleanCards = (s) => sum(s, (d) => (d.kind === 'clean' ? d.cards : 0));
  const disc = (s) => sum(s, (d) => d.card_list.filter((c) => QUALIFIER.test(c.quote)).length);
  const st = (s, k) => sum(s, (d) => d.states[k]);
  L.push(`| ${label} | ${b.metrics.found_high}/${b.metrics.expected_high}, ${b.metrics.found}/${b.metrics.expected} → ${a.metrics.found_high}/${a.metrics.expected_high}, ${a.metrics.found}/${a.metrics.expected} | ${b.metrics.any_high}/${b.metrics.expected_high}, ${b.metrics.any}/${b.metrics.expected} → ${a.metrics.any_high}/${a.metrics.expected_high}, ${a.metrics.any}/${a.metrics.expected} | ${cleanCards(b)} → ${cleanCards(a)} | ${sum(b, 'cards')} → ${sum(a, 'cards')} | ${(1000 * sum(b, 'cards') / words).toFixed(2)} → ${(1000 * sum(a, 'cards') / words).toFixed(2)} | ${over(b)} → ${over(a)} | ${max(b)} → ${max(a)} | ${disc(b)} → ${disc(a)} | ${st(b, 'worth_a_look')} → ${st(a, 'worth_a_look')} | ${st(b, 'set_aside')} → ${st(a, 'set_aside')} |`);
  for (const [id, d] of Object.entries(a.docs)) {
    const db = b.docs[id];
    if (d.kind === 'clean' && d.cards > db.cards) problems.push(`${label} ${id}: a clean document gained a card (${db.cards} → ${d.cards})`);
    d.planted.forEach((p, i) => {
      const q = db.planted[i];
      if (q.shown_severity === 'high' && p.shown_severity !== 'high') problems.push(`${label} ${id} ${p.id}: planted serious problem dropped from high to ${p.shown_severity}`);
      if (q.status !== p.status || q.status_any !== p.status_any) problems.push(`${label} ${id} ${p.id}: result changed (${q.status}/${q.status_any} → ${p.status}/${p.status_any})`);
    });
    if (d.cards !== db.cards) changes.push({ label, id, before: db.cards, after: d.cards, words: d.words });
  }
}
L.push('', '## Owner checks', '');
L.push(problems.length ? problems.map((p) => `- ${p}`).join('\n') : '- No planted serious problem dropped below high; no clean document gained a card; no planted result changed.');
for (const label of Object.keys(A)) {
  const c11 = A[label].docs['creatine-11-headline-vs-fine-print'];
  if (c11) L.push(`- ${label}: creatine-11 planted line shown at **${c11.planted[0]?.shown_severity}** (${c11.planted[0]?.rules.join(', ')}); before: ${B[label].docs['creatine-11-headline-vs-fine-print'].planted[0]?.shown_severity}.`);
}
L.push('', '## FTC-SUB-01 findings whose severity changed', '', '| Run | Document | Quote | Before | After |', '|---|---|---|---|---|');
let sc = 0;
for (const label of Object.keys(A)) for (const [id, d] of Object.entries(A[label].docs)) d.sub01.forEach((s, i) => {
  const o = B[label].docs[id].sub01[i];
  if (o && (o.severity !== s.severity || o.state !== s.state)) { sc++; L.push(`| ${label} | ${id} | ${esc(s.quote)} | ${o.severity}, ${o.state} | ${s.severity}, ${s.state} |`); }
});
if (!sc) L.push('| (none) | | | | |');
L.push('', '## Documents whose card count changed', '', '| Run | Document | Words | Cards before | Cards after |', '|---|---|---|---|---|');
for (const c of changes) L.push(`| ${c.label} | ${c.id} | ${c.words} | ${c.before} | ${c.after} |`);
if (!changes.length) L.push('| (none) | | | | |');
const md = L.join('\n') + '\n';
if (out) fs.writeFileSync(out, md);
process.stdout.write(md);
