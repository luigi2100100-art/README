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

export const FORBIDDEN = /\b(compliant|approved|safe to publish)\b/i;
const CTA = /\b(buy|shop|order|subscribe|try|get|start|join|sign up|add to cart|claim|save)\b/gi;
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
 * Run every code check on a candidate.
 * @returns [{ check, ok, said }] — ok: true, false, or null (not applicable).
 */
/** The character limit for a short place (heading-like element or ad channel), or null for a body line on a page. */
export function layoutLimit(channel, element, original = null) {
  const ch = LAYOUT.channels[channel] || null;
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

export function candidateChecks({ kind, ruleId = '', original, candidate, doc, unit, spans = [], fp, product = null, channel = 'landing_page', element = 'paragraph', benefit = [] }) {
  const out = [];
  const add = (check, ok, said) => out.push({ check, ok, said });
  const c = String(candidate || '').trim();
  const o = String(original || '').trim();
  const sentences = (t) => (t.match(/[.!?](?=\s|$)/g) || []).length;
  add('one changed sentence', Boolean(c) && norm(c) !== norm(o) && sentences(c) <= Math.max(1, sentences(o)),
    !c ? 'empty' : norm(c) === norm(o) ? 'same as the original' : sentences(c) > Math.max(1, sentences(o)) ? `${sentences(c)} sentences` : 'one sentence, changed');
  const style = voiceCheck(o, c, fp);
  // Length: short places (headings, buttons, ad fields) have a fixed character limit from the layout or channel;
  // body lines may change by 20% of their words or 3 words, whichever is larger.
  const limit = layoutLimit(channel, element, o);
  const short = limit !== null || SHORT_ELEMENTS.has(element) || SHORT_CHANNELS.test(channel);
  if (short) {
    add('fits the layout or channel limit', limit === null ? null : c.length <= limit, limit === null ? `no limit set for ${element} on ${channel}` : `${c.length} characters, limit ${limit} (${element}${LAYOUT.channels[channel] ? `, ${channel}` : ''})`);
  } else {
    const ow = words(o), cw = words(c), allowed = Math.max(Math.ceil(ow * 0.2), 3);
    add('length within 20% or 3 words', Math.abs(cw - ow) <= allowed, `${ow} to ${cw} words (allowed change ${allowed})`);
  }
  const person = style.filter((p) => /person/.test(p));
  add('same person', !person.length, person[0] || 'same person');
  const rest = style.filter((p) => !/^length|person/.test(p));
  add('contractions and punctuation as the document', !rest.length, rest.join('; ') || 'as the document');
  // Numbers: every original number kept; no new number, except inside a citation copied word for word from the page.
  const copiedCitations = (c.match(CITATION) || []).filter((x) => doc.canonicalText.includes(x));
  let stripped = c;
  for (const x of copiedCitations) stripped = stripped.replace(x, ' ');
  const on = numberTokens(o).map(norm);
  const cn = numberTokens(stripped).map(norm);
  const added = cn.filter((x) => !on.includes(x));
  const lost = on.filter((x) => !numberTokens(c).map(norm).includes(x));
  add('no new numbers, every number kept', !added.length && !lost.length, added.length ? `adds ${added.join(', ')}` : lost.length ? `drops ${lost.join(', ')}` : on.length ? `keeps ${on.join(', ')}` : 'no numbers');
  // Protected text inside the sentence stays word for word.
  const inUnit = spans.filter((s) => s.kind !== 'number' && s.blockId === unit.blockId && s.start >= unit.start && s.end <= unit.end);
  // Citations in the sentence are protected too: copied word for word, never changed or dropped.
  const protectedTexts = [...new Set([...inUnit.map((s) => s.text), ...citationsIn(o)])];
  const changed = protectedTexts.filter((t) => !c.includes(t));
  add('protected text unchanged', !changed.length, changed.length ? `changes ${changed.map((t) => `"${t}"`).join(', ')}` : protectedTexts.length ? `keeps ${protectedTexts.map((t) => `"${t}"`).join(', ')}` : 'no protected text in the sentence');
  // Marketing goal: the benefit and any call to action stay.
  const diseaseCard = /^FDA-DIS-/.test(ruleId);
  if (diseaseCard) {
    // Disease-claim cards: the benefit was the disease outcome, so instead the product and the subject must stay.
    add('benefit kept', null, 'not used on disease-claim cards (product and subject are checked instead)');
    const names = [product?.product_name, product?.brand].filter(Boolean).filter((n) => norm(o).includes(norm(n)));
    const lost = names.filter((n) => !norm(c).includes(norm(n)));
    const subject = subjectOf(o);
    const subjectKept = !subject || norm(c).split(/\s+/).some((w) => w.replace(/[^a-z0-9'’-]/g, '') === subject);
    add('product and subject kept', !lost.length && subjectKept,
      lost.length ? `drops the product name "${lost.join('", "')}"` : !subjectKept ? `drops the subject "${subject}"`
        : `${names.length ? `keeps "${names.join('", "')}"; ` : ''}${subject ? `keeps the subject "${subject}"` : 'the subject is implied (the line starts with its verb)'}`);
  } else {
    const kept = benefit.filter((w) => norm(c).includes(stem(w)));
    add('benefit kept', benefit.length ? kept.length > 0 : null, benefit.length ? (kept.length ? `keeps "${kept.join('", "')}"` : `drops the benefit ("${benefit.join('", "')}")`) : 'not applicable: the claim has no benefit word besides the disease');
  }
  const ctas = [...new Set((o.match(CTA) || []).map((x) => x.toLowerCase()))];
  const ctaLost = ctas.filter((x) => !c.toLowerCase().includes(x));
  add('call to action kept', ctas.length ? !ctaLost.length : null, ctas.length ? (ctaLost.length ? `drops "${ctaLost.join('", "')}"` : `keeps "${ctas.join('", "')}"`) : 'not applicable: no call to action in the sentence');
  // No new claim words: conditions, dramatic words.
  const newCond = conditionsIn(c).filter((x) => !conditionsIn(o).includes(x));
  const condLeft = kind === 'soften' ? conditionsIn(c) : newCond;
  add(kind === 'soften' ? 'no disease or condition named' : 'no new disease or condition words', !condLeft.length, condLeft.length ? `has "${[...new Set(condLeft)].join('", "')}"` : 'none');
  const dramaticNew = dramaticIn(c).filter((x) => !dramaticIn(o).some((y) => y.split(':')[0] === x.split(':')[0]));
  add('no new dramatic words', !dramaticNew.length, dramaticNew.join('; ') || 'none');
  // Source wording: any citation in the candidate is copied word for word from the page or the product facts.
  const cites = c.match(CITATION) || [];
  const factsText = product ? JSON.stringify(product) : '';
  const invented = cites.filter((x) => !doc.canonicalText.includes(x) && !factsText.includes(x));
  add('source wording copied exactly', cites.length ? !invented.length : null, cites.length ? (invented.length ? `not on the page: ${invented.map((x) => `"${x}"`).join(', ')}` : `copied: ${cites.map((x) => `"${x}"`).join(', ')}`) : 'not applicable: no citation added');
  add('no forbidden words', !FORBIDDEN.test(c), FORBIDDEN.test(c) ? `uses "${c.match(FORBIDDEN)[0]}"` : 'none');
  return out;
}

/** The subject a line starts with ("It", "People", "PeakFuel"), or null when it starts with its verb (a bullet or a heading like "Ends joint pain"). */
export function subjectOf(text) {
  const first = (String(text).replace(/^[\s\-–—•*"“]+/, '').match(/^[A-Za-z][\w'’-]*/) || [''])[0].toLowerCase();
  if (!first) return null;
  if (['may', 'might', 'can', 'could', 'help', 'helps', 'support', 'supports', 'promote', 'promotes'].includes(first) || TREATMENT.test(first) || /^[a-z]+s$/.test(first) && !['this', 'its', 'peoples'].includes(first) && !/ss$/.test(first)) return null;
  return first;
}

export const passes = (checks) => checks.every((x) => x.ok !== false);
