// Step 8 part 4 (code only, no model calls): each claim on the page compared with the company's claim ledger.
// Owner decisions 2026-12-12: three plain labels, never "Green" or "approved"; a match only says the wording matches,
// never that the source is enough evidence; "possible match" suggestions by word overlap are only suggestions, and only
// the client's recorded confirmation (who and when) turns one into a match. When unsure: "Check this against your source".
// Results go on a list in the report; nothing is changed in the document.
import { norm } from '../detect/detect.js';
import { fromSource, wordList, base, FUNCTION_WORDS } from '../rewrite/checks.js';
import { numberTokens } from '../verify.js';
import { claimNorm } from './ledger.js';
import { citationsIn, linksStudy } from './references.js';

export const LABELS = {
  matches: "Matches your source's wording",
  check: 'Check this against your source',
  possible: 'Check this against your source: possible match',
  none: 'No matching source',
};
export const MATCH_NOTE = 'This does not say your source is enough evidence';
// Claim types compared with the ledger (pass 1 of detection). Endorsements, origin, offers and others are not.
export const SOURCE_TYPES = new Set(['structure_function', 'disease', 'safety', 'comparative', 'dose', 'population', 'scientific_support']);
const HEDGE_WORDS = ['may', 'might', 'can', 'could', 'help', 'helps'];
// Possible match: at least 3 shared content words, covering at least half of the shorter of the two claims.
export const OVERLAP_MIN_WORDS = 3;
export const OVERLAP_MIN_SHARE = 0.5;

const flat = claimNorm;
export const content = (t) => [...new Set(wordList(t).filter((w) => !FUNCTION_WORDS.has(w) && w.length > 2 && !/^\d/.test(w)).map(base))];
const claimKey = (t) => flat(t);

/** Word overlap between a page claim and a ledger entry's claim. */
export function overlap(a, b) {
  const x = content(a), y = new Set(content(b));
  const shared = x.filter((w) => y.has(w));
  const share = shared.length / Math.max(1, Math.min(x.length, y.size));
  return { shared, share, possible: shared.length >= OVERLAP_MIN_WORDS && share >= OVERLAP_MIN_SHARE };
}

/** Whether the page sentence contains the entry's claim or its source quote word for word. */
export const exactMatch = (sentence, e) => [e.claim_text, e.source_quote].some((t) => flat(t).length > 0 && flat(sentence).includes(flat(t)));

/**
 * A "who it is for" that names no particular group (owner decision 2026-12-12): no restriction, so the page is not
 * asked to repeat it. "General adult population", "General population", "Adults", "All adults", "Adult population".
 * An age or any other group ("Adults 19+", "Older adults", "Vegetarians") is still a restriction.
 */
export const isGenericPopulation = (v) => /^\s*(?:the\s+)?(?:general|all)?\s*(?:adults?|population|adult\s+population|general\s+population)?\s*(?:population)?\s*\.?\s*$/i.test(v) && /\S/.test(v);

/** Reasons a matched claim needs checking against its source (none: the wording matches). */
export function differences(sentence, entry, { product = null, highSeverity = false, context = '' } = {}) {
  // The source's own words: the paragraph the quote is in, plus the ledger claim.
  const src = `${entry.source_paragraph || entry.source_quote} ${entry.claim_text}`;
  const reasons = [];
  // Every content word of the page claim must be in the source's words (simple endings allowed); product names excepted.
  const names = new Set([product?.product_name, product?.brand].filter(Boolean).flatMap((t) => wordList(t)));
  const added = fromSource([...new Set(wordList(sentence).filter((w) => w.length > 2 && !FUNCTION_WORDS.has(w) && !/^\d/.test(w) && !names.has(w)))], src);
  if (added.length) reasons.push(`the page says "${added.join('", "')}", which your source does not`);
  const page = new Set(wordList(sentence));
  const dropped = [...new Set(HEDGE_WORDS.filter((w) => wordList(entry.source_quote).includes(w) && !page.has(w)))];
  if (dropped.length) reasons.push(`the page drops "${dropped.join('", "')}", which your source has`);
  for (const [k, v] of [['who it is for', entry.population], ['dose or condition', entry.dose_or_condition]]) {
    if (!v || (k === 'who it is for' && isGenericPopulation(v))) continue;
    const missing = content(v).filter((w) => !content(sentence).includes(w));
    if (missing.length) reasons.push(`the page leaves out ${k} that your source names ("${v}")`);
  }
  const srcNums = new Set(numberTokens(src).map((x) => norm(x)));
  const newNums = numberTokens(sentence).map((x) => norm(x)).filter((x) => !srcNums.has(x));
  if (newNums.length) reasons.push(`the page has ${newNums.join(', ')}, which your source does not`);
  // Part C: the page names a study that the brief's labels do not link to this claim.
  const refs = entry.links?.references || [];
  if (refs.length) {
    for (const c of citationsIn(`${sentence} ${context}`).filter((x) => !linksStudy(entry, x))) {
      reasons.push(`the page cites ${c.author} (${c.year}), which your brief does not link to this claim (it links ${refs.map((r) => `[${r.n}] ${r.first_author || '?'} (${r.year || 'no year'})`).join(', ')})`);
    }
  }
  if (entry.source_strength === 'marketing_copy_only') reasons.push('your source for this is marketing copy, not a cited study or label fact');
  if (highSeverity) reasons.push('this line has a high-severity issue in this report');
  return reasons;
}

/**
 * Compare the page's claims with the ledger. One row per claim (the same sentence on several lines is one row).
 * @param claims     detection pass-1 claims [{ unit_id, claim_type }]
 * @param entries    active ledger entries (one company only)
 * @param decisions  the company's recorded match decisions [{ claim_norm, entry_id, decision: confirmed|rejected|accepted, entry_version, who, at }]
 */
export function compareWithSources({ doc, claims = [], findings = [], entries = [], decisions = [], product = null, where = (u) => u.location }) {
  const highUnits = new Set(findings.filter((f) => f.severity === 'high' && f.state !== 'discarded' && f.state !== 'rejected').flatMap((f) => f.unit_ids || []));
  const latest = (key, entryId) => decisions.filter((d) => d.claim_norm === key && d.entry_id === entryId).at(-1) || null;
  // Matched by the client: the latest answer on the pair is a confirmation or an acceptance (a later rejection undoes it).
  const confirmedPair = (key, entryId) => ['confirmed', 'accepted'].includes(latest(key, entryId)?.decision);
  const rows = new Map();
  for (const c of claims) {
    if (!SOURCE_TYPES.has(c.claim_type)) continue;
    const unit = doc.units.find((u) => u.id === c.unit_id);
    if (!unit || !unit.text.trim()) continue;
    const sentence = unit.text.trim();
    const key = claimKey(sentence);
    const row = rows.get(key) || { claim: sentence, claim_norm: key, claim_type: c.claim_type, lines: [], high: false, context: doc.blockById?.[unit.blockId]?.text || '' };
    row.lines.push({ unit_id: unit.id, where: where(unit) });
    row.high ||= highUnits.has(unit.id);
    rows.set(key, row);
  }
  const out = [];
  for (const row of rows.values()) {
    const base = { claim: row.claim, claim_norm: row.claim_norm, claim_type: row.claim_type, lines: row.lines };
    // A disease claim is never matched, whatever the source.
    if (row.claim_type === 'disease') { out.push({ ...base, label: LABELS.none, reasons: ['a disease claim cannot be used for a supplement, whatever the source says'], entry: null, possible: [] }); continue; }
    const matched = entries.find((e) => exactMatch(row.claim, e)) || entries.find((e) => confirmedPair(row.claim_norm, e.id));
    if (matched) {
      const by = exactMatch(row.claim, matched) ? 'wording' : 'your confirmation';
      let reasons = differences(row.claim, matched, { product, highSeverity: row.high, context: row.context });
      const acc = latest(row.claim_norm, matched.id);
      const accepted = acc?.decision === 'accepted' && acc.entry_version === matched.source_version;
      // A recorded confirmation clears the differences, never a high-severity issue on the line.
      if (accepted) reasons = reasons.filter((r) => /high-severity/.test(r));
      const ok = !reasons.length;
      out.push({ ...base, label: ok ? LABELS.matches : LABELS.check, note: ok ? MATCH_NOTE : null, matched_by: by, reasons,
        confirmed: accepted ? { who: acc.who, at: acc.at } : null, entry: entryView(matched), possible: [] });
      continue;
    }
    const possible = entries.map((e) => ({ e, o: overlap(row.claim, e.claim_text) }))
      .filter(({ e, o }) => o.possible && latest(row.claim_norm, e.id)?.decision !== 'rejected')
      .sort((a, b) => b.o.share - a.o.share || b.o.shared.length - a.o.shared.length).slice(0, 3)
      .map(({ e, o }) => ({ ...entryView(e), shared_words: o.shared }));
    if (possible.length) out.push({ ...base, label: LABELS.possible, reasons: ['words in common with a claim in your ledger; only you can say whether it is the same claim'], entry: null, possible });
    else out.push({ ...base, label: LABELS.none, reasons: ['no claim in your ledger matches this wording'], entry: null, possible: [] });
  }
  return out.map((r, i) => ({ id: `SC${i + 1}`, ...r, options: optionsFor(r) }));
}

const entryView = (e) => ({ id: e.id, claim: e.claim_text, quote: e.source_quote, source: e.source_name, version: e.source_version, location: e.source_location, strength: e.source_strength,
  labels: (e.links?.labels || []).map((l) => l.label), references: (e.links?.references || []).map((r) => ({ n: r.n, citation: r.citation })), unresolved: e.links?.unresolved || [] });

function optionsFor(r) {
  if (r.label === LABELS.possible) return [
    { label: 'Yes, this is the same claim as the ledger entry', decision: 'confirmed' },
    { label: 'No, this is a different claim', decision: 'rejected' },
  ];
  if (r.label === LABELS.check && r.entry) return [
    { label: 'Change the page so it says what your source says', decision: null },
    { label: 'I have checked it against my source: record my confirmation', decision: 'accepted' },
    { label: 'Add a source that covers the page wording', decision: null },
  ];
  if (r.label === LABELS.none && r.claim_type !== 'disease') return [
    { label: 'Add a source and a ledger entry for this claim', decision: null },
    { label: 'Remove or change the claim', decision: null },
  ];
  return [];
}

/**
 * Ledger entries for one page sentence (used by the source check): matched (word for word, or confirmed or accepted by
 * the client) and possible matches by word overlap (not rejected by the client).
 */
export function entriesFor(sentence, entries = [], decisions = []) {
  const key = flat(sentence);
  const last = (id) => decisions.filter((d) => d.claim_norm === key && d.entry_id === id).at(-1)?.decision || null;
  const matched = entries.filter((e) => exactMatch(sentence, e) || ['confirmed', 'accepted'].includes(last(e.id)));
  const possible = entries.filter((e) => !matched.includes(e) && last(e.id) !== 'rejected' && overlap(sentence, e.claim_text).possible);
  return { matched, possible };
}
