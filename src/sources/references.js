// Step 8 Part C (owner plan approved 2026-12-12; code only, no model): link a claim to the sources behind the bracket
// labels a research brief puts next to it.
// Two label systems are read:
//   - "[P89: 3, 19]": research point P89, backed by references 3 and 19 of the brief's numbered reference list;
//   - "[2.1]": research point 2.1 only; the reference list names the points each reference backs ("Supports points
//     1.3 and 2.1–2.2"), so the link is read in reverse, with ranges expanded.
// A bare "[3]" or "[3, 5–7]" is references only. Every label is resolved against the reference list of the same file
// and version; a label that cannot be resolved is listed as unresolved, never guessed.
// This links to the brief's reference records only. The studies themselves are not stored or read.

const REF_ENTRY = /^\s*(?:\[(\d{1,3})\]|(\d{1,3})[.)])\s+\S/;
/** A numbered entry of a reference list: "2. Candow et al. (2019). Title…" or "[19] Alijani S, … 2025;97:101318." */
export const isReferenceEntry = (t) => REF_ENTRY.test(t) && /\b(?:19|20)\d{2}\b/.test(t);
const REF_HEADING = /\b(references?|literature|bibliography|works cited|citations)\b/i;

/** "3, 5–7" -> [3, 5, 6, 7]. */
function numbers(s) {
  const out = [];
  for (const part of String(s).split(/\s*,\s*|\s+and\s+/)) {
    const r = /^(\d{1,3})\s*[–-]\s*(\d{1,3})$/.exec(part.trim());
    if (r) { for (let n = +r[1]; n <= +r[2] && n - +r[1] < 100; n++) out.push(n); } else if (/^\d{1,3}$/.test(part.trim())) out.push(+part.trim());
  }
  return out;
}
/** "1.3 and 2.1–2.2, 5.5–5.8" -> ["1.3", "2.1", "2.2", "5.5", "5.6", "5.7", "5.8"]. A range spans one section only. */
export function pointList(s) {
  const out = [];
  for (const m of String(s).matchAll(/(\d+)\.(\d+)(?:\s*[–-]\s*(\d+)\.(\d+))?/g)) {
    if (m[3] && m[3] === m[1] && +m[4] >= +m[2] && +m[4] - +m[2] < 100) { for (let k = +m[2]; k <= +m[4]; k++) out.push(`${m[1]}.${k}`); } else { out.push(`${m[1]}.${m[2]}`); if (m[3]) out.push(`${m[3]}.${m[4]}`); }
  }
  return out;
}

/**
 * The numbered reference list of one stored source: [{ n, first_author, year, points, text, location }].
 * When the file has a references heading, only entries after it count.
 */
export function referenceList(paragraphs) {
  const start = paragraphs.findIndex((p) => p.text.trim().length < 80 && REF_HEADING.test(p.text) && !isReferenceEntry(p.text));
  const out = [];
  for (const p of start >= 0 ? paragraphs.slice(start + 1) : paragraphs) {
    if (!isReferenceEntry(p.text)) continue;
    const m = REF_ENTRY.exec(p.text);
    const n = +(m[1] || m[2]);
    if (out.some((r) => r.n === n)) continue;
    const rest = p.text.replace(/^\s*(?:\[\d{1,3}\]|\d{1,3}[.)])\s+/, '');
    out.push({ n, first_author: /^([A-Z][A-Za-zÀ-ÿ'’-]+)/.exec(rest)?.[1] || null, year: /\b((?:19|20)\d{2})\b/.exec(rest)?.[1] || null,
      points: pointList(/\bsupports?\s+points?\s+([^.]*(?:\.\d[^.]*)*)/i.exec(rest)?.[1] || ''), text: p.text.trim(), location: p.location });
  }
  return out;
}

const LABEL = /\[([^\[\]]{1,40})\]/g;
/** The bracket labels in a text: [{ label, point, refs }]. Text that is not a label (e.g. "[Point ID: reference numbers]") is skipped. */
export function labelsIn(text) {
  const out = [];
  for (const m of String(text).matchAll(LABEL)) {
    const inner = m[1].trim();
    let point = null, refs = [];
    const pr = /^(P\d+[a-z]?|\d+\.\d+)(?:\s*:\s*([\d,\s–-]+(?:\s*and\s*\d+)?))?$/.exec(inner);
    if (pr) { point = pr[1]; refs = pr[2] ? numbers(pr[2]) : []; } else if (/^\d{1,3}(?:\s*[,–-]\s*\d{1,3})*$/.test(inner)) refs = numbers(inner);
    else continue;
    if (!out.some((x) => x.label === m[0])) out.push({ label: m[0], point, refs });
  }
  return out;
}

/** The labels that belong to a passage: its own, plus, for a table cell, those in the other cells of the same row. */
export function labelsAt(paragraphs, { location, text }) {
  const row = /^(.*\btable \d+ row \d+) cell \d+$/.exec(location || '')?.[1];
  const texts = row ? paragraphs.filter((p) => p.location.startsWith(`${row} cell `)).map((p) => p.text) : [];
  const seen = new Set();
  return [text, ...texts].flatMap(labelsIn).filter((l) => !seen.has(l.label) && seen.add(l.label));
}

/**
 * Links for one passage of one stored source: { labels, references, unresolved }.
 * references: the reference-list records behind the labels (short form); unresolved: labels with nothing behind them.
 */
export function linkPassage(source, { location, text }) {
  const list = referenceList(source.paragraphs);
  const labels = labelsAt(source.paragraphs, { location, text });
  const refs = new Map();
  const unresolved = [];
  for (const l of labels) {
    const found = l.refs.length ? l.refs.map((n) => list.find((r) => r.n === n)) : list.filter((r) => l.point && r.points.includes(l.point));
    if (!found.length || found.some((r) => !r)) unresolved.push(l.label);
    for (const r of found.filter(Boolean)) refs.set(r.n, r);
  }
  return {
    labels: labels.map((l) => ({ label: l.label, point: l.point, refs: l.refs })),
    references: [...refs.values()].sort((a, b) => a.n - b.n).map((r) => ({ n: r.n, first_author: r.first_author, year: r.year, citation: r.text.length > 160 ? `${r.text.slice(0, 157)}…` : r.text, location: r.location })),
    unresolved,
  };
}

// "Candow et al. (2019)", "Candow et al., 2019", "(Kreider et al., 2017)", "Smith and Jones (2020)".
const AUTHOR_YEAR = /\b([A-Z][A-Za-z'’-]{2,})(?:\s+(?:et\s+al\.?|and\s+[A-Z][A-Za-z'’-]+|&\s+[A-Z][A-Za-z'’-]+))?\s*(?:,\s*|\(\s*)((?:19|20)\d{2})[a-z]?\)?/g;
/** Studies named by author and year in a text: [{ author, year, text }]. */
export function citationsIn(text) {
  const out = [];
  for (const m of String(text).matchAll(AUTHOR_YEAR)) if (!out.some((c) => c.author === m[1] && c.year === m[2])) out.push({ author: m[1], year: m[2], text: m[0].trim() });
  return out;
}

/** Whether an entry's linked references include a study named on a page ("Candow et al. (2019)"). */
export const linksStudy = (entry, { author, year }) => (entry.links?.references || []).some((r) => r.first_author === author && r.year === year);
