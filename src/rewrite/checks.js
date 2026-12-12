// Step 6 code checks on one rewrite candidate (CLAUDE.md "Rewrites", SPEC 4.2). Code only, no model.
// Every check is listed with what it found, so the report can show what each check said.
import { voiceCheck } from '../voice/fingerprint.js';
import { numberTokens } from '../verify.js';
import { dramaticIn, CONDITION_WORDS } from '../detect/severity.js';
import { norm } from '../detect/detect.js';
import { claimCore } from '../report/build.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const LAYOUT = JSON.parse(fs.readFileSync(path.join(ROOT, 'config/layout_limits.json'), 'utf8'));

/**
 * Wording that promises the customer will feel, notice or see an effect. It is a claim of its own (a perceived result),
 * so a candidate that adds it makes a new claim, whatever the model says.
 */
export const PERCEIVED_EFFECT = /\b(?:you(?:'ll|\s+will|\s+can|\s+could|\s+may|\s+might|\s+should)?(?:\s+(?:really|actually|truly|quickly|soon|start\s+to|begin\s+to))?\s+(?:feel|notice|see|sense|experience)\b|feel\s+the\s+difference|noticeabl[ey]|visibl[ey]\s+(?:better|improve)|(?:you\s+can|you'll)\s+tell)/i;
export function perceivedEffectAdded(original, candidate) {
  const m = String(candidate).match(PERCEIVED_EFFECT);
  return m && !PERCEIVED_EFFECT.test(String(original)) ? m[0] : null;
}
/** Words that assert proof or certainty. Dropping them makes a claim weaker; it never changes the claim's type. */
export const CERTAINTY = /\b(?:(?:scientifically|clinically|medically)\s+(?:proven|shown|tested|studied|validated)|scientifically|clinically|proven|proves?|guarantee[sd]?|studies\s+(?:show|prove)|research\s+(?:shows|proves)|shown\s+to|definitely|certainly|100%\s+(?:effective|guaranteed))\b/i;
export function certaintyDropped(original, candidate) {
  return CERTAINTY.test(String(original)) && !CERTAINTY.test(String(candidate));
}

export const FORBIDDEN = /\b(compliant|approved|safe to publish)\b/i;
const CTA = /\b(buy|shop|order|subscribe|try|get|start|join|sign up|add to cart|claim|save)\b/gi;
const CTA_WORDS = /^(?:buy|shop|order|subscribe|try|get|start|join|sign|add|cart|claim|save|now|today|here)$/i;
const CONDITION_G = new RegExp(`\\b(?:${CONDITION_WORDS.join('|')})\\b`, 'gi');
const HEDGES = new Set(['may', 'might', 'can', 'could', 'help', 'helps', 'support', 'supports', 'promote', 'promotes', 'shown', 'been', 'has', 'have', 'people', 'everyone']);
// A citation copied from the page: a parenthesis with a year, or a named position stand / journal reference.
const CITATION = /\([^()]*\b(?:19|20)\d\d[a-z]?\s*\)|\b(?:[A-Z][\w-]+ )+position stand\b|\bet al\.?/g;
// Citation text that a rewrite must copy unchanged: "(Author et al., 2017)", "Author et al. (2017)", "(Calder, 2018; Swanson et al., 2012)",
// and a named source such as "International Society of Sports Nutrition position stand".
const CITATION_PROTECT = /\([^()]*\b(?:19|20)\d\d[a-z]?\s*\)|\b[A-Z][\w-]+(?: and [A-Z][\w-]+)? et al\.?(?: \((?:19|20)\d\d[a-z]?\))?|\b(?:[A-Z][\w-]+ (?:(?:of|for|and|on|the) )?)*[A-Z][\w-]+ position stand\b/g;
/** The citation texts in a line (protected in a rewrite like product names and required statements). */
export const citationsIn = (t) => [...new Set(String(t).match(CITATION_PROTECT) || [])];
const SHORT_CHANNELS = /^(ad_|social|meta|tiktok|google)/;
const SHORT_ELEMENTS = new Set(Object.keys(LAYOUT.elements));
// Disease (soften) and overclaim (narrow) cards: a rewrite may contain no dramatic pattern at all, not just no new one.
export const STRICT_DRAMATIC_KINDS = new Set(['soften', 'narrow']);
// Medical word endings (inflammation, deficiency of cells, disorders): a disease named outside the word list still counts.
const MEDICAL_TERM = /\b[a-z]+(?:itis|osis|emia|aemia|penia|pathy|algia|plegia|trophy|oma)\b|\b(?:syndrome|disorder|deficiency)\b/gi;

const conditionsIn = (t) => [...String(t).matchAll(CONDITION_G), ...String(t).matchAll(MEDICAL_TERM)].map((m) => m[0].toLowerCase());
const stem = (w) => w.toLowerCase().slice(0, Math.max(4, Math.min(6, w.length - 1)));

/** Words that carry the product benefit: the claim's core words without small, hedge, condition or dramatic words. */
// Small words, and treatment verbs (a softened disease claim drops these by design), never count as the benefit.
const SMALL = new Set(['the', 'that', 'with', 'for', 'and', 'your', 'our', 'their', 'this', 'these', 'those', 'its', 'from', 'into', 'by', 'of', 'to', 'in', 'on', 'at', 'you', 'we', 'they', 'are', 'was', 'were', 'will', 'who', 'what', 'when', 'than', 'more', 'most', 'very', 'just', 'all', 'any', 'every', 'each', 'comes', 'good']);
const TREATMENT = /^(eas|treat|cur|prevent|reliev|revers|heal|fight|end|stop|beat|combat|protect|ward|lower|reduc|block|kill)/;
export function benefitWords(quote, { exclude = [] } = {}) {
  const core = claimCore(quote) || '';
  const skip = new Set(exclude.flatMap((t) => String(t).toLowerCase().split(/[^a-z0-9']+/)));
  return core.split(' ').filter((w) => w.length > 2 && !HEDGES.has(w) && !SMALL.has(w) && !skip.has(w) && !TREATMENT.test(w)
    && !conditionsIn(w).length && !conditionsIn(w.replace(/'s$/, '')).length && !dramaticIn(w).length && !/^\d/.test(w));
}

/**
 * The length rule for one line, used both in the rewrite prompt and in the check (owner decision 2026-12-11: the prompt
 * states the exact limit). Short places with a set limit: { type: 'characters', max }. Elsewhere the word rule:
 * { type: 'words', min: 3, max: original + 20% or 3 words, max_from_source: twice the original on a narrow card with source sentences }.
 */
export function lengthRule({ channel = 'landing_page', element = 'paragraph', original = '', kind = null, source = null } = {}) {
  const limit = layoutLimit(channel, element, original);
  if (limit !== null) return { type: 'characters', max: limit };
  const ow = words(original);
  const max = ow + Math.max(Math.ceil(ow * 0.2), 3);
  return { type: 'words', min: 3, max, max_from_source: kind === 'narrow' && source ? Math.max(ow * 2, max) : max };
}
/** The length rule as one line of the rewrite prompt. */
export function lengthText(lr) {
  if (lr.type === 'characters') return `at most ${lr.max} characters, counting spaces and punctuation`;
  return `at most ${lr.max} words and at least ${lr.min} words${lr.max_from_source > lr.max ? ` (up to ${lr.max_from_source} words if every added word comes from the source sentences)` : ''}`;
}

// Words that say something about the evidence. A rewrite may use them only when they are copied from a source sentence.
// Widened (owner decision 2026-12-11): limits, limited, evidence, research, established, uncertain and their kin.
export const EVIDENCE_WORDS = new Set(['evidence', 'evidence-based', 'study', 'studies', 'studied', 'research', 'researched', 'researchers', 'data', 'trial', 'trials',
  'shown', 'proven', 'unproven', 'proof', 'known', 'unknown', 'confirmed', 'unconfirmed', 'established', 'well-established', 'unestablished', 'demonstrated',
  'clinically', 'clinical', 'scientific', 'scientifically', 'science', 'findings', 'suggests', 'suggest', 'unclear', 'inconclusive', 'limited', 'limits', 'limit',
  'limitation', 'limitations', 'preliminary', 'uncertain', 'uncertainty', 'emerging', 'tested', 'untested', 'verified', 'unverified', 'documented', 'undocumented']);

/**
 * Hedge words (owner decision 2026-12-11): a rewrite of a claim that stays may not drop one; without it the claim reads
 * as more certain ("stronger than the original"). help / helps / helped / helping count as one word.
 */
export const HEDGE_FAMILIES = { may: ['may'], can: ['can'], could: ['could'], might: ['might'], help: ['help', 'helps', 'helped', 'helping'] };
export function hedgesDropped(original, candidate) {
  const o = new Set(wordList(original)), c = new Set(wordList(candidate));
  return Object.entries(HEDGE_FAMILIES).filter(([, forms]) => forms.some((w) => o.has(w)) && !forms.some((w) => c.has(w))).map(([k]) => k);
}

/** The check that replaces "benefit kept" when no source sentence on the page supports the claim (owner decision 2026-12-11). */
export const REMOVE_CHECK = 'no benefit claim remains; product name and call to action kept; every word comes from the page or the product facts';
/** Evidence words the candidate adds (not in the original), minus those copied from the source sentences. */
export function evidenceWordsAdded(original, candidate, source = null) {
  const have = new Set(wordList(original));
  const src = new Set(source ? wordList(source) : []);
  return [...new Set(wordList(candidate).filter((w) => EVIDENCE_WORDS.has(w) && !have.has(w) && !src.has(w)))];
}

/** The character limit for a short place (heading-like element or ad channel), or null for a body line on a page. */
export function layoutLimit(channel, element, original = null) {
  // Only verified channel limits are applied (owner decision 2026-12-11): an unverified figure is never used,
  // and the word rule applies instead.
  const ch0 = LAYOUT.channels[channel] || null;
  const ch = ch0 && /^verified\b/.test(ch0.status || '') ? ch0 : null;
  const head = ch?.headline ?? ch?.ad_text ?? null;
  const body = ch?.body ?? ch?.ad_text ?? null;
  if (SHORT_ELEMENTS.has(element)) {
    let limit = LAYOUT.elements[element];
    if (['heading', 'page title'].includes(element) && head) limit = Math.min(limit, head);
    // A heading may grow to 1.5 times its own length, never past the heading limit.
    if (element === 'heading' && original) limit = Math.min(limit, Math.floor(String(original).trim().length * (LAYOUT.heading_factor || 1.5)));
    return limit;
  }
  if (SHORT_CHANNELS.test(channel)) return body;
  return null;
}
const words = (t) => (String(t).match(/[A-Za-z0-9][\w'’.-]*/g) || []).length;

// Small connecting words a narrowed sentence may add without copying them from the source.
export const FUNCTION_WORDS = new Set(['a', 'an', 'the', 'in', 'on', 'of', 'for', 'with', 'to', 'and', 'or', 'but', 'who', 'whose', 'that', 'which', 'as', 'by', 'during',
  'among', 'at', 'from', 'into', 'than', 'this', 'these', 'those', 'your', 'you', 'it', 'its', 'their', 'they', 'is', 'are', 'be', 'when', 'while', 'may', 'can', 'help', 'helps']);
export const wordList = (t) => (norm(String(t)).match(/[a-z0-9][a-z0-9'’-]*/g) || []).map((w) => w.replace(/['’]s$/, ''));
/** Content words the candidate adds that are not in the original (citations and protected text left out). */
export function addedWords(original, candidate, skipTexts = []) {
  let c = String(candidate);
  for (const t of skipTexts) c = c.split(t).join(' ');
  const have = new Set(wordList(original));
  return [...new Set(wordList(c).filter((w) => !have.has(w) && !FUNCTION_WORDS.has(w) && !/^\d/.test(w)))];
}
/** Whether every added content word is copied from the source text. */
// The same word with or without a simple ending (supports / support, trained / train, increased / increase) counts as copied.
export const base = (w) => w.replace(/(?:ing|ed|es|s|e)$/, '');
export const fromSource = (added, source) => { const src = new Set(wordList(source).flatMap((w) => [w, base(w)])); return added.filter((w) => !src.has(w) && !src.has(base(w))); };

/**
 * Run every code check on a candidate.
 * @param source the source sentences sent with the prompt (substantiation cards), or null
 * @returns [{ check, ok, said }] — ok: true, false, or null (not applicable).
 */
export function candidateChecks({ kind, ruleId = '', original, candidate, doc, unit, spans = [], fp, product = null, channel = 'landing_page', element = 'paragraph', benefit = [], source = null }) {
  const out = [];
  const add = (check, ok, said) => out.push({ check, ok, said });
  const c = String(candidate || '').trim();
  const o = String(original || '').trim();
  const sentences = (t) => (t.match(/[.!?](?=\s|$)/g) || []).length;
  add('one changed sentence', Boolean(c) && norm(c) !== norm(o) && sentences(c) <= Math.max(1, sentences(o)),
    !c ? 'empty' : norm(c) === norm(o) ? 'same as the original' : sentences(c) > Math.max(1, sentences(o)) ? `${sentences(c)} sentences` : 'one sentence, changed');
  const style = voiceCheck(o, c, fp);
  // Protected text inside the sentence (product names, product facts, required statements) and its citations.
  const inUnit = spans.filter((s) => s.kind !== 'number' && s.blockId === unit.blockId && s.start >= unit.start && s.end <= unit.end);
  const protectedTexts = [...new Set([...inUnit.map((s) => s.text), ...citationsIn(o)])];
  const copiedCitations = (c.match(CITATION) || []).filter((x) => doc.canonicalText.includes(x));
  // Substantiation card with a source: words added from the source.
  const narrowWithSource = kind === 'narrow' && Boolean(source);
  const added = addedWords(o, c, [...protectedTexts, ...copiedCitations]);
  const notFromSource = narrowWithSource ? fromSource(added, source) : added;
  const allFromSource = narrowWithSource && added.length > 0 && notFromSource.length === 0;
  // Length. Short places (headings, buttons, ad fields): a character limit from the layout or channel.
  // Body lines: no more than 20% or 3 words longer (2x when every added word comes from the source), at least 3 words.
  const lr = lengthRule({ channel, element, original: o, kind, source });
  const limit = lr.type === 'characters' ? lr.max : null;
  const short = limit !== null;
  if (short) {
    add('fits the layout or channel limit', c.length <= limit, `${c.length} characters, limit ${limit} (${element}${LAYOUT.channels[channel] ? `, ${channel}` : ''})`);
  } else {
    const ow = words(o), cw = words(c);
    const max = allFromSource ? lr.max_from_source : lr.max;
    add('not too long', cw <= max, `${ow} to ${cw} words (at most ${max}${allFromSource ? ', 2x because every added word is from the source' : ''})`);
  }
  // At least 3 words, and the subject kept (body lines).
  const subject = subjectOf(o, product);
  const subjectKept = !subject || norm(c).split(/\s+/).some((w) => w.replace(/[^a-z0-9'’-]/g, '') === subject);
  const names = [product?.product_name, product?.brand].filter(Boolean).filter((n) => norm(o).includes(norm(n)));
  const namesLost = names.filter((n) => !norm(c).includes(norm(n)));
  const floor = short || words(c) >= 3;
  add('at least 3 words, product and subject kept', floor && subjectKept && !namesLost.length,
    !floor ? `${words(c)} words` : namesLost.length ? `drops the product name "${namesLost.join('", "')}"` : !subjectKept ? `drops the subject "${subject}"`
      : `${names.length ? `keeps "${names.join('", "')}"; ` : ''}${subject ? `keeps the subject "${subject}"` : 'no subject check: the line does not open with a pronoun, a people word or a product name'}`);
  const person = style.filter((p) => /person/.test(p));
  add('same person', !person.length, person[0] || 'same person');
  const rest = style.filter((p) => !/^length|person/.test(p));
  add('contractions and punctuation as the document', !rest.length, rest.join('; ') || 'as the document');
  // Numbers: numbers in product facts or protected text (citations included) are kept; a number that is part of the flagged
  // claim may be dropped; no new number, except inside a citation copied word for word from the page.
  let stripped = c;
  for (const x of copiedCitations) stripped = stripped.replace(x, ' ');
  const on = numberTokens(o).map(norm);
  const cn = numberTokens(stripped).map(norm);
  const newNums = cn.filter((x) => !on.includes(x));
  const required = [...new Set(protectedTexts.flatMap((t) => numberTokens(t).map(norm)))];
  const all = numberTokens(c).map(norm);
  const lostNums = required.filter((x) => !all.includes(x));
  const dropped = on.filter((x) => !required.includes(x) && !all.includes(x));
  add('no new numbers; product-fact and protected numbers kept', !newNums.length && !lostNums.length,
    newNums.length ? `adds ${newNums.join(', ')}` : lostNums.length ? `drops ${lostNums.join(', ')} (product fact or protected)`
      : [required.length ? `keeps ${required.join(', ')}` : '', dropped.length ? `drops ${dropped.join(', ')} from the claim (allowed)` : ''].filter(Boolean).join('; ') || (on.length ? `keeps ${on.join(', ')}` : 'no numbers'));
  const changed = protectedTexts.filter((t) => !c.includes(t));
  add('protected text unchanged', !changed.length, changed.length ? `changes ${changed.map((t) => `"${t}"`).join(', ')}` : protectedTexts.length ? `keeps ${protectedTexts.map((t) => `"${t}"`).join(', ')}` : 'no protected text in the sentence');
  // Marketing goal. Disease cards: the benefit was the disease outcome (product and subject are checked above).
  // Substantiation cards with a source: the narrowing uses the source's words. Other cards: the benefit stays.
  const factsText = product ? JSON.stringify(product) : '';
  const ctas = [...new Set((o.match(CTA) || []).map((x) => x.toLowerCase()))];
  const ctaLost = ctas.filter((x) => !c.toLowerCase().includes(x));
  if (kind === 'remove') {
    // No source supports the claim: the wording removes it. No benefit word stays, the product name and call to action
    // stay, and every content word is already on the page or in the product facts (nothing new is said).
    // Call-to-action words ("shop", "order", "today") are not the claim: keeping them is required, not a remaining claim.
    const left = benefit.filter((w) => !CTA_WORDS.test(w) && norm(c).includes(stem(w)));
    const known = new Set([...wordList(doc.canonicalText), ...wordList(factsText)].flatMap((w) => [w, base(w)]));
    const notOnPage = [...new Set(wordList(c).filter((w) => !FUNCTION_WORDS.has(w) && !/^\d/.test(w) && !known.has(w) && !known.has(base(w))))];
    const problems = [left.length ? `the claim remains ("${left.join('", "')}")` : '', namesLost.length ? `drops the product name "${namesLost.join('", "')}"` : '',
      ctaLost.length ? `drops the call to action "${ctaLost.join('", "')}"` : '', notOnPage.length ? `uses words not on the page or in the product facts: "${notOnPage.join('", "')}"` : ''].filter(Boolean);
    add(REMOVE_CHECK, !problems.length, problems.join('; ') || `no benefit word left${benefit.length ? ` (removed "${benefit.join('", "')}")` : ''}; every word is on the page or in the product facts`);
  } else if (/^FDA-DIS-/.test(ruleId)) add('benefit kept', null, 'not used on disease-claim cards (product and subject are checked instead)');
  else if (narrowWithSource) {
    add('uses words from the source', allFromSource,
      !added.length ? 'adds no words from the source' : notFromSource.length ? `adds words not in the source: "${notFromSource.join('", "')}"` : `adds from the source: "${added.join('", "')}"`);
  } else {
    const kept = benefit.filter((w) => norm(c).includes(stem(w)));
    add('benefit kept', benefit.length ? kept.length > 0 : null, benefit.length ? (kept.length ? `keeps "${kept.join('", "')}"` : `drops the benefit ("${benefit.join('", "')}")`) : 'not applicable: the claim has no benefit word besides the disease');
  }
  // A claim that stays keeps every hedge word (owner decision 2026-12-11); dropping one makes it stronger than the original.
  const hedgeLost = kind === 'remove' ? [] : hedgesDropped(o, c);
  add('not stronger than the original', kind === 'remove' ? null : !hedgeLost.length,
    kind === 'remove' ? 'not applicable: the claim is removed' : hedgeLost.length ? `stronger than the original: drops "${hedgeLost.join('", "')}"` : 'keeps every hedge word');
  add('call to action kept', ctas.length ? !ctaLost.length : null, ctas.length ? (ctaLost.length ? `drops "${ctaLost.join('", "')}"` : `keeps "${ctas.join('", "')}"`) : 'not applicable: no call to action in the sentence');
  // No claim words: conditions; dramatic patterns (none at all on disease and overclaim cards, none new on others).
  const newCond = conditionsIn(c).filter((x) => !conditionsIn(o).includes(x));
  const condLeft = kind === 'soften' ? conditionsIn(c) : newCond;
  add(kind === 'soften' ? 'no disease or condition named' : 'no new disease or condition words', !condLeft.length, condLeft.length ? `has "${[...new Set(condLeft)].join('", "')}"` : 'none');
  let plain = c;
  for (const t of [...protectedTexts, ...copiedCitations]) plain = plain.split(t).join(' ');
  if (STRICT_DRAMATIC_KINDS.has(kind)) {
    const d = dramaticIn(plain);
    add('no dramatic words', !d.length, d.join('; ') || 'none');
  } else {
    const dramaticNew = dramaticIn(plain).filter((x) => !dramaticIn(o).some((y) => y.split(':')[0] === x.split(':')[0]));
    add('no new dramatic words', !dramaticNew.length, dramaticNew.join('; ') || 'none');
  }
  // Source wording: any citation in the candidate is copied word for word from the page or the product facts.
  const cites = c.match(CITATION) || [];
  const invented = cites.filter((x) => !doc.canonicalText.includes(x) && !factsText.includes(x));
  add('source wording copied exactly', cites.length ? !invented.length : null, cites.length ? (invented.length ? `not on the page: ${invented.map((x) => `"${x}"`).join(', ')}` : `copied: ${cites.map((x) => `"${x}"`).join(', ')}`) : 'not applicable: no citation added');
  // No statement about the evidence (owner decision 2026-12-11): words such as "not shown", "isn't known", "evidence",
  // "studies" or "confirmed" that the candidate adds are allowed only when they are copied from a source sentence.
  const evAdded = evidenceWordsAdded(o, c, source);
  add('says nothing about the evidence', !evAdded.length, evAdded.length ? `adds "${evAdded.join('", "')}" about the evidence, not copied from a source sentence` : 'no new words about the evidence');
  add('no forbidden words', !FORBIDDEN.test(c), FORBIDDEN.test(c) ? `uses "${c.match(FORBIDDEN)[0]}"` : 'none');
  return out;
}

// Words that can open a sentence as its subject: pronouns and people-type words.
const SUBJECT_WORDS = new Set(['it', 'this', 'these', 'that', 'those', 'they', 'we', 'you', 'i', 'he', 'she', 'our', 'your', 'its', 'their',
  'people', 'everyone', 'everybody', 'anyone', 'anybody', 'someone', 'adults', 'men', 'women', 'kids', 'children', 'athletes', 'seniors', 'customers', 'users']);
/** A leading list marker ("- ", "• ", "1. ", "2) "): never part of a rewrite. */
export const LIST_MARKER = /^\s*(?:[-–—•*▪◦]|\(?\d{1,3}[.)])\s+/;
export function splitMarker(text) {
  const m = String(text).match(LIST_MARKER);
  return m ? { marker: m[0], body: String(text).slice(m[0].length) } : { marker: '', body: String(text) };
}
/**
 * The subject a line opens with, or null when the subject check does not apply. A subject is a pronoun or people-type word
 * (it, this, they, we, you, people, everyone…) or the product, brand or ingredient name. Any other opening word, such as a
 * command ("Double…", "Get…") or a verb ("Supports…"), is not a subject.
 */
export function subjectOf(text, product = null) {
  const t = splitMarker(String(text).trim()).body.replace(/^["“'‘]+/, '');
  const lower = t.toLowerCase();
  const names = [product?.product_name, product?.brand, String(product?.product_name || '').split(/\s+/)[0],
    ...(product?.ingredients || []).flatMap((x) => { const n = String(x.name || '').replace(/\s*\(.*\)$/, ''); const w = n.split(/\s+/)[0]; return w.length > 3 ? [n, w] : [n]; })].filter((n) => n && n.length > 1);
  for (const n of names.sort((a, b) => b.length - a.length)) {
    const nl = n.toLowerCase();
    if (lower.startsWith(nl) && !/[a-z0-9]/.test(lower[nl.length] || ' ')) return nl.split(/\s+/)[0];
  }
  const first = (lower.match(/^[a-z][\w'’-]*/) || [''])[0];
  return SUBJECT_WORDS.has(first) ? first : null;
}

export const passes = (checks) => checks.every((x) => x.ok !== false);
