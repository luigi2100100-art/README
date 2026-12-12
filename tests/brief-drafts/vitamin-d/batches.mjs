// Diagnosis (owner request 2026-12-12): the Part B calls on the two vitamin D briefs, rebuilt with the same code that
// made them (chunksOf as at commit 293c845: 1,800-word cap, no paragraph cap), with word and paragraph counts, and
// where each key row sat. batches.md was generated then; after the batching change, this script shows the new batches.
// Usage: node tests/brief-drafts/vitamin-d/batches.mjs   (writes batches.md next to this file; reads score.json)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readSource } from '../../../src/sources/store.js';
import { normQuote } from '../../../src/sources/ledger.js';
import { chunksOf } from '../../../src/sources/brief-draft.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../sources-store');
const words = (t) => (normQuote(t).match(/[A-Za-z0-9][A-Za-z0-9'’-]*/g) || []).length;
const score = JSON.parse(fs.readFileSync(path.join(HERE, 'score.json'), 'utf8'));
const lines = ['# Vitamin D Part B calls: size and where the key rows sat', '',
  'Rebuilt with the batching code used for the run (1,800-word cap, sections packed). "Position" is how far into the call the paragraph sat, by words (0% = start, 100% = end).', ''];
for (const id of ['S001', 'S002']) {
  const src = readSource(ROOT, 'Vitamin D (test)', id);
  const rec = JSON.parse(fs.readFileSync(path.join(HERE, `partB-${id}.json`), 'utf8'));
  const { chunks } = chunksOf(src);
  const b = score.briefs[id];
  lines.push(`## ${id} ${src.name}`, '', `Calls made: ${rec.stats.calls} (${chunks.length} batches, ${rec.calls - chunks.length} entry retry call(s), ${rec.stats.validationRetries} provider re-ask(s) after invalid JSON).`, '',
    '| Batch | Paragraphs | Words | Under 1,800? | Entries kept | First / last paragraph |', '|---|---|---|---|---|---|');
  const pos = new Map();
  for (const c of chunks) {
    let n = 0; const total = c.paragraphs.reduce((s, p) => s + words(p.text), 0);
    for (const p of c.paragraphs) { pos.set(p.location, { batch: c.id, at: Math.round((100 * n) / total), idx: c.paragraphs.indexOf(p) + 1, of: c.paragraphs.length }); n += words(p.text); }
    const kept = rec.sections.find((s) => s.id === c.id)?.kept ?? '?';
    lines.push(`| ${c.id} | ${c.paragraphs.length} | ${total} | ${total <= 1800 ? 'yes' : 'NO'} | ${kept} | ${c.paragraphs[0].location} / ${c.paragraphs.at(-1).location} |`);
  }
  lines.push('', '| Key row | Result | Where in the brief | Batch | Position in the call |', '|---|---|---|---|---|');
  for (const k of b.key) {
    const where = k.locations.map((l) => { const q = pos.get(l); return q ? `${l}: batch ${q.batch}, paragraph ${q.idx} of ${q.of}, ${q.at}%` : `${l}: not sent`; });
    const res = b.partAB.rows.find((r) => r.row === k.row);
    lines.push(`| ${k.row}${res.judgment ? ' (judgment)' : ''} | ${res.result} | ${k.sections.join('; ')} | ${[...new Set(where.map((w) => w.match(/batch \d+/)?.[0] || 'not sent'))].join(', ')} | ${where.join('<br>')} |`);
  }
  lines.push('');
}
fs.writeFileSync(path.join(HERE, 'batches.md'), lines.join('\n') + '\n');
console.log(lines.join('\n'));
