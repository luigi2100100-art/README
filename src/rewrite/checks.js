// Step 6 code checks on one rewrite candidate (CLAUDE.md "Rewrites", SPEC 4.2). Code only, no model.
// Every check is listed with what it found, so the report can show what each check said.
import { voiceCheck } from '../voice/fingerprint.js';
import { numberTokens } from '../verify.js';
import { dramaticIn, CONDITION_WORDS } from '../detect/severity.js';
import { norm } from '../detect/detect.js';
import { claimCore } from '../report/build.js';

export const FORBIDDEN = /\b(compliant|approved|safe to publish)\b/i;
const CTA = /\b(buy|shop|order|subscribe|try|get|start|join|sign up|add to cart|claim|save)\b/gi;
const CONDITION_G = new RegExp(`\\b(?:${CONDITION_WORDS.join('|')})\\b`, 'gi');
const HEDGES = new Set(['may', 'might', 'can', 'could', 'help', 'helps', 'support', 'supports', 'promote', 'promotes', 'shown', 'been', 'has', 'have', 'people', 'everyone']);
// A citation copied from the page: a parenthesis with a year, or a named position stand / journal reference.
const CITATION = /\([^()]*\b(?:19|20)\d\d[a-z]?\s*\)|\b(?:[A-Z][\w-]+ )+position stand\b|\bet al\.?/g;
const SHORT_CHANNELS = /^(ad_|social|meta|tiktok|google)/;

const conditionsIn = (t) => [...String(t).matchAll(CONDITION_G)].map((m) => m[0].toLowerCase());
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
export function candidateChecks({ kind, original, candidate, doc, unit, spans = [], fp, product = null, channel = 'landing_page', element = 'paragraph', benefit = [] }) {
  const out = [];
  const add = (check, ok, said) => out.push({ check, ok, said });
  const c = String(candidate || '').trim();
  const o = String(original || '').trim();
  const sentences = (t) => (t.match(/[.!?](?=\s|$)/g) || []).length;
  add('one changed sentence', Boolean(c) && norm(c) !== norm(o) && sentences(c) <= Math.max(1, sentences(o)),
    !c ? 'empty' : norm(c) === norm(o) ? 'same as the original' : sentences(c) > Math.max(1, sentences(o)) ? `${sentences(c)} sentences` : 'one sentence, changed');
  const style = voiceCheck(o, c, fp);
  const len = style.filter((p) => /^length/.test(p));
  add('length within 20%', !len.length, len[0] || 'within 20%');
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
  const changed = [...new Set(inUnit.map((s) => s.text))].filter((t) => !c.includes(t));
  add('protected text unchanged', !changed.length, changed.length ? `changes ${changed.map((t) => `"${t}"`).join(', ')}` : inUnit.length ? `keeps ${[...new Set(inUnit.map((s) => `"${s.text}"`))].join(', ')}` : 'no protected text in the sentence');
  // Marketing goal: the benefit and any call to action stay.
  const kept = benefit.filter((w) => norm(c).includes(stem(w)));
  add('benefit kept', benefit.length ? kept.length > 0 : null, benefit.length ? (kept.length ? `keeps "${kept.join('", "')}"` : `drops the benefit ("${benefit.join('", "')}")`) : 'not applicable: the claim has no benefit word besides the disease');
  const ctas = [...new Set((o.match(CTA) || []).map((x) => x.toLowerCase()))];
  const ctaLost = ctas.filter((x) => !c.toLowerCase().includes(x));
  add('call to action kept', ctas.length ? !ctaLost.length : null, ctas.length ? (ctaLost.length ? `drops "${ctaLost.join('", "')}"` : `keeps "${ctas.join('", "')}"`) : 'not applicable: no call to action in the sentence');
  // No new claim words: conditions, dramatic words.
  const newCond = conditionsIn(c).filter((x) => !conditionsIn(o).includes(x));
  const condLeft = kind === 'soften' ? conditionsIn(c) : newCond;
  add(kind === 'soften' ? 'no disease or condition words left' : 'no new disease or condition words', !condLeft.length, condLeft.length ? `has "${[...new Set(condLeft)].join('", "')}"` : 'none');
  const dramaticNew = dramaticIn(c).filter((x) => !dramaticIn(o).some((y) => y.split(':')[0] === x.split(':')[0]));
  add('no new dramatic words', !dramaticNew.length, dramaticNew.join('; ') || 'none');
  // Source wording: any citation in the candidate is copied word for word from the page or the product facts.
  const cites = c.match(CITATION) || [];
  const factsText = product ? JSON.stringify(product) : '';
  const invented = cites.filter((x) => !doc.canonicalText.includes(x) && !factsText.includes(x));
  add('source wording copied exactly', cites.length ? !invented.length : null, cites.length ? (invented.length ? `not on the page: ${invented.map((x) => `"${x}"`).join(', ')}` : `copied: ${cites.map((x) => `"${x}"`).join(', ')}`) : 'not applicable: no citation added');
  add('no forbidden words', !FORBIDDEN.test(c), FORBIDDEN.test(c) ? `uses "${c.match(FORBIDDEN)[0]}"` : 'none');
  const short = SHORT_CHANNELS.test(channel) || ['heading', 'button', 'title', 'caption'].includes(element);
  add('fits where the original fits', short ? c.length <= o.length : null, short ? `${c.length} characters against ${o.length}` : 'not applicable on this channel and element');
  return out;
}

export const passes = (checks) => checks.every((x) => x.ok !== false);
