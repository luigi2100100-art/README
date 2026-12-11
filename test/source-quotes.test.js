// Every rule whose source text is stored must carry word-for-word quotes from
// it, and each quote must be found there. Independent of the Python build check.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadRulebook } from '../src/rulebook.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const norm = (s) => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim();

test('every rule with stored source text has quotes, and every quote is found word for word', () => {
  const rb = loadRulebook();
  const sources = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(ROOT, 'rulebook/sources.json'), 'utf8')).sources.map((s) => [s.id, s]));
  const problems = [];
  let checked = 0;
  for (const r of rb.rules) {
    const s = sources[r.source_ref];
    if (!s?.local_text) continue;
    const text = norm(fs.readFileSync(path.join(ROOT, s.local_text), 'utf8'));
    const quotes = r.source_quotes || [];
    if (!quotes.length) problems.push(`${r.id}: source text is stored but the rule has no source_quotes`);
    for (const q of quotes) { checked++; if (!text.includes(norm(q.text))) problems.push(`${r.id}: quote for ${q.section} not found in ${s.local_text}`); }
  }
  assert.deepEqual(problems, []);
  assert.ok(checked >= 40, `only ${checked} quotes checked`);
});

test('platform policy excerpts carry the capture date on the first line and stay short', () => {
  const dir = path.join(ROOT, 'rulebook/sources/platform-excerpts');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.txt'));
  assert.equal(files.length, 4);
  for (const f of files) {
    const t = fs.readFileSync(path.join(dir, f), 'utf8');
    assert.match(t.split('\n')[0], /^Captured: \d{1,2} [A-Z][a-z]+ \d{4}$/, f);
    assert.ok(t.length < 4000, `${f} is ${t.length} chars; store short excerpts only`);
  }
});

test("FTC-REV-01 quotes are also found in the owner's 11 December 2026 copy of 16 CFR 465", () => {
  const rb = loadRulebook();
  const own = norm(fs.readFileSync(path.join(ROOT, 'rulebook/sources/regulations/16-CFR-465-owner-copy-2026-12-11.txt'), 'utf8'));
  const r = rb.rules.find((x) => x.id === 'FTC-REV-01');
  assert.ok(r.source_quotes.length >= 5);
  for (const q of r.source_quotes) assert.ok(own.includes(norm(q.text)), q.section);
});
