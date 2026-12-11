// Step 8 consistency pass over the test set: scores it against the answer keys. Code only, no model calls.
import path from 'node:path';
import { testSetItems, loadDoc, productFacts } from '../detect/run.js';
import { consistencyPass } from './consistency.js';

/** Expected context mismatches are found when a mismatch quote overlaps the expected quote and the category matches. */
export function scoreConsistency({ set = 'all' } = {}) {
  const rows = [];
  const items = set === 'all' ? [...testSetItems({ set: 'all' }), ...testSetItems({ set: 'facts' })] : testSetItems({ set });
  for (const item of items) {
    const doc = loadDoc(item.file);
    const facts = productFacts(item.product);
    const stats = {};
    const found = consistencyPass(doc, facts, stats);
    const expected = (item.expected?.expected_findings || []).filter((e) => /^context_mismatch/.test(e.category));
    const matched = new Set();
    const hits = expected.map((e) => {
      const m = found.find((f) => (f.quote.includes(e.quote) || e.quote.includes(f.quote)) && f.category === e.category);
      if (m) matched.add(m);
      return { expected: e.quote, category: e.category, found: m ? m.quote : null };
    });
    // A mismatch on a line the answer key already flags for another reason (for example "safe for everyone" listed as a
    // safety claim) is not a false alarm; it is counted on its own, never as found.
    const others = (item.expected?.expected_findings || []).filter((e) => !/^context_mismatch/.test(e.category));
    const onKeyLine = (f) => others.some((e) => e.quote && (e.quote.includes(f.quote) || f.quote.includes(e.quote)));
    const otherLines = found.filter((f) => !matched.has(f) && onKeyLine(f));
    const falseFlags = found.filter((f) => !matched.has(f) && !onKeyLine(f));
    rows.push({ id: item.id, set: item.set, kind: item.kind, product: item.product || null, facts: Boolean(facts), stats, expected: hits, false_flags: falseFlags, on_other_key_lines: otherLines, found });
  }
  const exp = rows.flatMap((r) => r.expected);
  const bySet = {};
  for (const name of [...new Set(rows.map((r) => r.set))]) {
    const rs = rows.filter((r) => r.set === name);
    const e = rs.flatMap((r) => r.expected);
    bySet[name] = { documents: rs.length, expected: e.length, found: e.filter((x) => x.found).length, false_flags: rs.reduce((n, r) => n + r.false_flags.length, 0) };
  }
  return {
    rows,
    by_set: bySet,
    metrics: {
      documents: rows.length, with_facts: rows.filter((r) => r.facts).length,
      expected: exp.length, found: exp.filter((e) => e.found).length,
      false_flags: rows.reduce((n, r) => n + r.false_flags.length, 0),
      false_flags_clean: rows.filter((r) => r.kind === 'clean').reduce((n, r) => n + r.false_flags.length, 0),
      on_other_key_lines: rows.reduce((n, r) => n + r.on_other_key_lines.length, 0),
      compared: rows.reduce((acc, r) => { for (const [k, v] of Object.entries(r.stats)) acc[k] = (acc[k] || 0) + v; return acc; }, {}),
    },
  };
}

export function consistencyReport({ rows, metrics, by_set: bySet = {} }, { at }) {
  const L = ['# Step 8: consistency pass on the test set (code only, no model calls)', '',
    `Generated ${at}. The page's doses, serving sizes, counts, minimum ages and prices, and its ingredient, \"free from\" and safety lines (against the label's ingredients, allergens and warnings), are compared with the product facts file (\`tests/products/<product>.json\`). Mismatches go to the Context mismatch list and are never auto-fixed. A mismatch on any line that the answer key does not list counts as a false flag.`, '',
    `**Expected mismatches found: ${metrics.found}/${metrics.expected}. False flags: ${metrics.false_flags} (on clean documents: ${metrics.false_flags_clean}).** Mismatches on lines the answer key flags for another reason (not counted as found or as false flags): ${metrics.on_other_key_lines}. Documents: ${metrics.documents} (${metrics.with_facts} with a product facts file). Numbers compared: ${Object.entries(metrics.compared).map(([k, v]) => `${k} ${v}`).join(', ')}.`, '',
    '| Set | Documents | Expected mismatches | Found | False flags |', '|---|---|---|---|---|',
    ...Object.entries(bySet).map(([k, v]) => `| ${k === 'facts-v1' ? 'facts-v1 (new: price, discount, servings, count)' : k} | ${v.documents} | ${v.expected} | ${v.found} | ${v.false_flags} |`), '',
    '| Set | Document | Product facts | Numbers compared | Expected | Found | False flags |', '|---|---|---|---|---|---|---|'];
  for (const r of rows) {
    if (!r.facts && !r.expected.length) continue;
    L.push(`| ${r.set} | ${r.id} | ${r.product || '-'} | ${Object.entries(r.stats).filter(([, v]) => v).map(([k, v]) => `${k} ${v}`).join(', ') || '0'} | ${r.expected.map((e) => `"${e.expected}"`).join('; ') || '-'} | ${r.expected.map((e) => (e.found ? `"${e.found}"` : 'MISSED')).join('; ') || '-'} | ${r.false_flags.map((f) => `"${f.quote}" (${f.note})`).join('; ') || '0'} |`);
  }
  return L.join('\n') + '\n';
}
