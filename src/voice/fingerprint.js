// Step 9: the style fingerprint (SPEC 4.1) and the voice limits for rewrites (SPEC 4.2).
// Computed by code from the lines that have no finding. No model calls.

const WORD = /[A-Za-z][A-Za-z0-9'’-]*[A-Za-z0-9]|[A-Za-z]/g;
const wordsOf = (s) => String(s).match(WORD) || [];

// Contractions: n't, 're, 've, 'll, 'd, 'm, and the common 's forms (not possessives).
const CONTRACTION = /\b(?:[A-Za-z]+n['’]t|[A-Za-z]+['’](?:re|ve|ll|d|m)|(?:it|that|there|here|what|who|where|let|he|she)['’]s)\b/gi;
const FIRST = /^(?:we|our|ours|us|ourselves|i|me|my|mine)$/i;
const SECOND = /^(?:you|your|yours|yourself|yourselves)$/i;
const FIRST_C = /^(?:we|i)['’](?:re|ve|ll|d|m)$/i;
const SECOND_C = /^you['’](?:re|ve|ll|d)$/i;

// Punctuation habits checked against rewrites. A mark the document never uses is "banned" in a rewrite.
export const MARKS = { exclamation: /!/g, em_dash: /—|\s–\s|\s--\s/g, question: /\?/g, semicolon: /;/g, ellipsis: /…|\.\.\./g };

const STOP = new Set(('a an the and or but if then so than that this these those there here of to in on at by for with from into onto over under about as is are was were be been being am do does did done have has had having it its it\'s they them their theirs he she his her we our us you your i me my not no nor can could will would shall should may might must just also very more most less least much many few some any each every all both either neither one ones own same such only other another again once up down out off what which who whom whose when where why how too s t don\'t isn\'t aren\'t get gets got make makes made per via while because before after during until since within without through between among across').split(/\s+/));

/** Syllables in a word by a vowel-group heuristic (good enough for a reading-level estimate). */
export function syllables(word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 0;
  if (w.length <= 3) return 1;
  const g = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '').match(/[aeiouy]{1,2}/g);
  return Math.max(1, g ? g.length : 1);
}

/** Person of a piece of text: the set of persons its pronouns use. */
export function personsOf(text) {
  const out = new Set();
  for (const w of wordsOf(text)) {
    if (FIRST.test(w) || FIRST_C.test(w)) out.add('we');
    else if (SECOND.test(w) || SECOND_C.test(w)) out.add('you');
  }
  return out;
}
export const contractionsIn = (text) => (String(text).match(CONTRACTION) || []).length;
const count = (text, re) => (String(text).match(new RegExp(re.source, 'g')) || []).length;

/** Heading capitalisation: "Title Case", "Sentence case", "ALL CAPS" or "mixed". */
export function headingStyle(headings) {
  const kinds = headings.map((h) => {
    const ws = wordsOf(h).filter((w) => w.length > 3);
    if (!ws.length) return null;
    if (ws.every((w) => w === w.toUpperCase())) return 'ALL CAPS';
    const caps = ws.slice(1).filter((w) => /^[A-Z]/.test(w)).length;
    if (ws.length > 1 && caps === ws.length - 1) return 'Title Case';
    if (caps <= Math.floor((ws.length - 1) / 3)) return 'Sentence case';
    return 'mixed';
  }).filter(Boolean);
  if (!kinds.length) return { style: 'no headings', headings: 0 };
  const tally = {};
  for (const k of kinds) tally[k] = (tally[k] || 0) + 1;
  const [top, n] = Object.entries(tally).sort((a, b) => b[1] - a[1])[0];
  return { style: n / kinds.length >= 0.7 ? top : 'mixed', headings: kinds.length, tally };
}

/**
 * The style fingerprint of a document (SPEC 4.1).
 * @param doc            parsed document
 * @param findingUnitIds units that have any finding (they are not part of the voice sample)
 * @param protectedSpans spans from protectedSpans(); sentences inside required statements and legal footers are left out
 */
export function fingerprint(doc, { findingUnitIds = [], protectedSpans = [] } = {}) {
  const skip = new Set(findingUnitIds);
  const legal = protectedSpans.filter((s) => s.kind === 'required statement' || s.kind === 'legal footer');
  const isLegal = (u) => legal.some((s) => s.blockId === u.blockId && s.start <= u.start + 1 && s.end >= u.end - 1);
  const headingBlocks = doc.blocks.filter((b) => /^h\d$/.test(b.kind) && b.text.trim());
  const headingIds = new Set(headingBlocks.map((b) => b.id));
  const sample = doc.units.filter((u) => u.text.trim() && !skip.has(u.id) && !headingIds.has(u.blockId) && !isLegal(u) && wordsOf(u.text).length >= 2);
  const lengths = sample.map((u) => wordsOf(u.text).length);
  const text = sample.map((u) => u.text).join(' ');
  const allWords = wordsOf(text);
  const syl = allWords.reduce((n, w) => n + syllables(w), 0);
  const nS = sample.length || 1;
  const nW = allWords.length || 1;
  // Person: share of sentences using we / you; "third" when neither.
  const per = { we: 0, you: 0, third: 0 };
  for (const u of sample) { const p = personsOf(u.text); if (p.has('we')) per.we++; if (p.has('you')) per.you++; if (!p.size) per.third++; }
  const used = ['we', 'you'].filter((k) => per[k] / nS >= 0.1);
  const contractions = contractionsIn(text);
  const punctuation = Object.fromEntries(Object.entries(MARKS).map(([k, re]) => [k, { count: count(text, re), per_100_sentences: +(100 * count(text, re) / nS).toFixed(1) }]));
  // Top content words and recurring two-word phrases.
  const tally = new Map();
  const phrases = new Map();
  for (const u of sample) {
    const ws = wordsOf(u.text).map((w) => w.toLowerCase().replace(/['’]s$/, '').replace(/’/g, "'"));
    ws.forEach((w, k) => {
      if (w.length < 3 || STOP.has(w)) return;
      tally.set(w, (tally.get(w) || 0) + 1);
      const nx = ws[k + 1];
      if (nx && nx.length >= 3 && !STOP.has(nx)) phrases.set(`${w} ${nx}`, (phrases.get(`${w} ${nx}`) || 0) + 1);
    });
  }
  const top = (m, min) => [...m].filter(([, n]) => n >= min).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 20).map(([term, n]) => ({ term, count: n }));
  const sorted = [...lengths].sort((a, b) => a - b);
  return {
    sample: { sentences: sample.length, words: allWords.length, left_out_with_findings: skip.size, low_sample: sample.length < 5 },
    sentence_length: { average: +(lengths.reduce((a, b) => a + b, 0) / nS).toFixed(1), median: sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0, max: sorted.at(-1) || 0 },
    person: { main: used.length ? used.join(' + ') : 'third', sentences: per },
    contractions: { count: contractions, per_100_sentences: +(100 * contractions / nS).toFixed(1), habit: contractions === 0 ? 'avoids' : 'uses' },
    // Flesch-Kincaid grade level.
    reading_level: { grade: +(0.39 * (nW / nS) + 11.8 * (syl / nW) - 15.59).toFixed(1), method: 'Flesch-Kincaid grade' },
    punctuation,
    banned_punctuation: Object.keys(MARKS).filter((k) => punctuation[k].count === 0),
    top_words: top(tally, 2),
    top_phrases: top(phrases, 2),
    headings: headingStyle(headingBlocks.map((b) => b.text.trim())),
  };
}

/**
 * Voice limits for a rewrite (SPEC 4.2, CLAUDE.md step 6): code checks a candidate sentence
 * against the sentence it replaces and the document's fingerprint. Returns the problems found.
 */
export function voiceCheck(original, candidate, fp, { tolerance = 0.2 } = {}) {
  const problems = [];
  const a = wordsOf(original).length;
  const b = wordsOf(candidate).length;
  if (a && Math.abs(b - a) > tolerance * a) problems.push(`length changes from ${a} to ${b} words (more than ${Math.round(tolerance * 100)}%)`);
  const pa = personsOf(original);
  const pb = personsOf(candidate);
  const allowed = pa.size ? pa : new Set(fp.person.main === 'third' ? [] : fp.person.main.split(' + '));
  const added = [...pb].filter((p) => !allowed.has(p));
  if (added.length) problems.push(`changes the person (adds "${added.join('", "')}")`);
  if (fp.contractions.habit === 'avoids' && contractionsIn(candidate) > contractionsIn(original)) problems.push('adds a contraction; the document avoids them');
  if (fp.contractions.habit === 'uses' && contractionsIn(original) > 0 && contractionsIn(candidate) === 0) problems.push('removes the contractions; the document uses them');
  for (const k of fp.banned_punctuation) if (count(candidate, MARKS[k]) > count(original, MARKS[k])) problems.push(`adds ${k.replace('_', ' ')}; the document never uses it`);
  return problems;
}
