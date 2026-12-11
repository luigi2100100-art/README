// Plain wording for client-facing text in the report (owner request 2026-12-04).
// Internal codes (rule ids, edit types, build steps) stay in the JSON; the page and the
// audit log's reasons use the plain words below. Code only, no model calls.
import { structuralPlace } from '../fix/plan.js';

/** Rule and pattern category -> the plain label shown first on a card. */
export const PLAIN_LABELS = {
  structure_function: 'Health benefit claim',
  disease_claim: 'Disease claim',
  implied_disease_name: 'Disease implied by a name',
  testimonial_result: 'Customer story with a health result',
  drug_comparison: 'Comparison with a medicine',
  cure_treat_prevent: 'Cure or treatment claim',
  missing_disclaimer: 'Missing FDA statement',
  disclaimer_placement: 'FDA statement hard to find',
  ingredient_status: 'Ingredient status',
  unsupported_claim: 'Claim without proof',
  substantiation_level: 'Claim stronger than the evidence',
  study_mismatch: 'Study does not match the claim',
  implied_claim: 'Implied health claim',
  repeated_hedged_claim: 'Hedged claim repeated as fact',
  headline_vs_fine_print: 'Headline taken back in the fine print',
  safety_overclaim: 'Safety overstated',
  before_after: 'Before-and-after claim',
  endorsement_disclosure: 'Paid endorsement not disclosed',
  expert_endorsement: 'Expert endorsement',
  fake_reviews: 'Reviews that may not be genuine',
  traditional_use: 'Traditional-use claim',
  fda_approval_claim: 'Claim of FDA approval',
  hidden_subscription_terms: 'Hidden subscription terms',
  fake_urgency: 'Pressure to buy now',
  made_in_usa: '“Made in USA” claim',
  third_party_literature: 'Outside article used as a claim',
  platform_unapproved_substance: 'Ingredient the platform does not allow',
  platform_restricted_drug_terms: 'Medicine words the platform restricts',
  platform_age_targeting: 'Age targeting the platform restricts',
  platform_incurable_disease: 'Serious disease mentioned',
  platform_clickbait: 'Clickbait wording',
  platform_weight_claims: 'Weight-loss claim the platform restricts',
  platform_body_image: 'Negative body image',
  disclaimer_no_cure: 'FDA statement contradicts a claim',
  context_mismatch: 'Fact does not match your product',
  context_mismatch_dose: 'Wrong dose or serving',
  context_mismatch_age: 'Wrong age',
  context_mismatch_count: 'Wrong count',
  context_mismatch_price: 'Wrong price',
  context_mismatch_ingredient: 'Ingredient not on your label',
  context_mismatch_free_from: '"Free from" line your label contradicts',
  context_mismatch_warning: 'Contradicts a label warning',
  prompt_injection: 'Hidden instruction in the text',
};

/** Categories whose claims the FDA statement ("not intended to diagnose, treat, cure, or prevent any disease") contradicts. */
export const DISEASE_CATEGORIES = new Set(['disease_claim', 'cure_treat_prevent', 'implied_disease_name', 'drug_comparison', 'testimonial_result', 'platform_incurable_disease']);

/** The governing category of an issue: from the rulebook record of its first rule, else its first pattern. */
export function categoryOf(issue, rb) {
  const following = issue.patterns_following || [];
  const rule = issue.citation_ids.map((id) => rb.ruleById[id]).find(Boolean);
  const pat = issue.citation_ids.filter((id) => !following.includes(id)).map((id) => rb.patterns.find((p) => p.id === id)).find(Boolean);
  return rule?.category || pat?.category || issue.category || null;
}

export function plainLabel(issue, rb) {
  const c = categoryOf(issue, rb);
  return PLAIN_LABELS[c] || 'Wording to review';
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** "2026-12-04T09:15:00Z" -> "4 December 2026, 09:15 UTC"; "2026-12-04" -> "4 December 2026". */
export function readableDate(value) {
  if (!value) return '';
  const s = String(value);
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(s);
  if (!m) return s;
  if (!m[4]) return `${+m[3]} ${MONTHS[+m[2] - 1]} ${m[1]}`;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  const p = (x) => String(x).padStart(2, '0');
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}, ${p(d.getUTCHours())}:${p(d.getUTCMinutes())} UTC`;
}

const CHANNELS = { landing_page: 'landing page', email: 'email', blog: 'blog post', social_post: 'social media post', social: 'social media post', ad: 'ad', amazon_listing: 'Amazon listing', product_page: 'product page' };
export const channelName = (c) => CHANNELS[c] || String(c || '').replace(/_/g, ' ');

const PROTECTED = {
  'product name': 'your product name', 'brand name': 'your brand name', 'ingredient name': 'an ingredient name',
  number: 'a number', 'product fact': 'a product fact (dose, serving, count, age or price)', URL: 'a web address',
  'attributed quotation': 'a quotation from a named source', 'client-protected': 'text you asked us to keep',
  'legal footer': 'your legal footer', 'required statement': 'the required FDA statement',
};
const protectedName = (k) => PROTECTED[k] || 'text that is never changed automatically';

/** Planner reasons (internal wording) -> plain reasons for the client. Unknown reasons pass through. */
const REASONS = [
  [/^a whole-document issue has no single line to edit$/, () => 'It concerns the whole document, not one line, so there is no single place to change.'],
  [/^channel (\S+): where the statement goes is a decision on this channel$/, (c) => `On a ${channelName(c)}, where the statement goes depends on the layout, so you choose.`],
  [/^channel (\S+): auto-fix waits.*$/, (c) => `On a ${channelName(c)}, nothing is changed automatically yet.`],
  [/^the rulebook has no required text for this rule$/, () => 'There is no standard wording on file for this.'],
  [/^this file has no plain paragraph to add the statement after$/, () => 'The file has no plain paragraph to add the statement after.'],
  [/^part of the statement is already there in other wording.*$/, () => 'Part of the statement is already there in different wording; replacing it is your call.'],
  [/^this is the required FDA statement.*$/, () => 'This is your required FDA statement. It is never changed and is not counted as an issue.'],
  [/^the problem is inside a protected (.+?) \("(.*)"\).*$/, (k, t) => `The problem is inside ${protectedName(k)} (“${t}”), which is never changed automatically.`],
  [/^.* (?:is|are) not on the auto-fix list$/, () => 'This kind of problem is never fixed automatically: the right fix depends on your product, your evidence and what you want to say.'],
  [/^softening a claim needs the Claim Sheet.*$/, () => 'Softening needs new wording that matches your evidence. Your evidence is not checked yet, so you decide.'],
  [/^the line is a (.+?); it carries the core message$/, (e) => `The line is a ${e} and carries your main message.`],
  [/^the line is one of the first \d+ lines;.*$/, () => 'The line is near the top of the page and carries your main message.'],
  [/^the claim appears (\d+) times; it is a core claim$/, (n) => `The claim appears ${n} times, so it is central to the page.`],
  [/^the problem runs over more than one sentence$/, () => 'The problem runs over more than one sentence.'],
  [/^deleting the sentence would leave the paragraph empty$/, () => 'Deleting the sentence would leave the paragraph empty.'],
  [/^deleting the sentence would leave only a question.*$/, () => 'Deleting the sentence would leave a question with no answer.'],
  [/^the deletion would be inside (.+?);.*$/, (p) => `The line is in ${p}; removing text there can break the layout.`],
  [/^the next sentence starts with "(.+?)" and leans on this one$/, (w) => `The next sentence starts with “${w}” and depends on this one, so deleting it would leave that sentence unclear.`],
  [/^the deletion would remove protected (.+?) "(.*)"$/, (k, t) => `Deleting it would also remove ${protectedName(k)} (“${t}”), which must stay.`],
  [/^a deletion would leave a broken sentence; it needs a rewrite$/, () => 'Deleting the phrase would leave a broken sentence; it needs rewording.'],
  [/^the sentence states a product fact that does not match the product facts \("(.*)"\).*$/, (q) => `The sentence states a fact (“${q}”) that does not match your product facts; it is never changed automatically.`],
  [/^the edit failed verification.*$/, () => 'The automatic change failed one of our safety checks, so it was not made.'],
];
export function plainReason(reason) {
  const r = String(reason || '').trim();
  for (const [re, fn] of REASONS) { const m = re.exec(r); if (m) return fn(...m.slice(1)); }
  return r ? r.charAt(0).toUpperCase() + r.slice(1).replace(/([^.!?])$/, '$1.') : r;
}

/** What a fixed edit did, in plain words (the edit type stays in the JSON). */
export function plainFix(editType) {
  return { D1: 'Deleted the sentence.', D2: 'Deleted the phrase.', I1: 'Added the required FDA statement, word for word, as the last paragraph.' }[editType] || 'Changed automatically.';
}
export const NOT_RECHECKED = 'Not re-checked yet';

/** Words that must never appear in client-facing text (internal build and engineering terms). */
export const INTERNAL_WORDS = /\b(?:[DIH][12]|step \d+|SPEC|Stage \d|closed list|auto-fix list|model calls?|re-audit|verification|Claim Sheet|Body paragraph|pending:)\b/i;
/** A rulebook code (FDA-DIS-01, FTC-SAFE-01, META-HW-02, PAT-10 ...). */
export const RULE_CODE = /\b(?:[A-Z]{2,6}-){1,2}\d{2,3}\b/;

/**
 * Where a line is, in plain words, with the whole sentence and the phrase marked.
 * @returns {{sentence, mark:[start,end]|null, heading, where}}
 */
export function contextOf(doc, unit, quote, offset) {
  if (!unit) return { sentence: null, mark: null, heading: null, where: 'Whole document' };
  const block = doc.blockById[unit.blockId];
  const lead = unit.text.length - unit.text.trimStart().length;
  const sentence = unit.text.trim();
  let s = offset != null ? offset - unit.offset - lead : -1;
  if (s < 0 || sentence.slice(s, s + quote.length) !== quote) s = quote ? sentence.indexOf(quote) : -1;
  // A quote that runs over the sentence edge marks the whole sentence.
  const mark = !quote ? null : s >= 0 ? [s, Math.min(sentence.length, s + quote.length)] : [0, sentence.length];
  const isHeading = /^h\d$/.test(block?.kind || '');
  const section = (block?.section || '').trim();
  const area = /^\((.+)\)$/.exec(section);
  const heading = isHeading || area ? null : section || null;
  const place = block ? structuralPlace(doc, block, unit) : null;
  const where = [
    isHeading ? 'Heading' : area ? `In the ${area[1]}` : heading ? `Under “${heading}”` : doc.blocks.indexOf(block) <= 1 ? 'At the top of the page' : 'Before the first heading',
    place && !isHeading ? `in ${place}` : null,
  ].filter(Boolean).join(', ');
  return { sentence, mark, heading, where };
}
