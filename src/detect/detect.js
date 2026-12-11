// Stage 3 detection, passes 1 (claims), 2 (rules) and 5 (whole document),
// plus the Stage 3 gate: a finding is kept only if its quote exists in the
// document and its rule or pattern id exists in the rulebook.
import { applySeverity } from './severity.js';
import { raiseRepetition, joinSameClaim } from './repetition.js';
import { retrieveRules, citationExists, requiredStatements } from '../rulebook.js';
import { PASS1_SYSTEM, PASS2_SYSTEM, PASS5_SYSTEM, HEADLINE_SYSTEM, pass1User, pass2User, pass5User, headlineUser, pass1Schema, pass2Schema, pass5Schema, headlineSchema } from './prompts.js';

const CHUNK = 24;           // sentences per pass 1/2 call (chunks end at section boundaries)
export const RULES_PER_CALL = 8;
const SHOW_CONFIDENCE = 0.6;
const FORBIDDEN = /\b(compliant|approved|safe to publish)\b/i;

// Claim types -> rulebook categories used for retrieval. Every rule category is
// reachable from at least one claim type, a whole-document check or code
// (see src/detect/reachability.js and rulebook/REACHABILITY.md).
export const CLAIM_TO_CATEGORIES = {
  disease: ['disease_claim', 'cure_treat_prevent', 'drug_comparison', 'platform_incurable_disease', 'platform_restricted_drug_terms'],
  structure_function: ['structure_function', 'unsupported_claim', 'implied_claim', 'ingredient_status', 'platform_unapproved_substance', 'platform_weight_claims', 'platform_body_image'],
  safety: ['safety_overclaim', 'fda_approval_claim'],
  comparative: ['drug_comparison', 'unsupported_claim'],
  testimonial: ['testimonial_result', 'before_after', 'fake_reviews'],
  endorsement: ['endorsement_disclosure', 'expert_endorsement', 'fake_reviews'],
  origin: ['made_in_usa'],
  scientific_support: ['substantiation_level', 'study_mismatch', 'third_party_literature', 'traditional_use', 'fda_approval_claim'],
  offer_terms: ['hidden_subscription_terms', 'fake_urgency', 'platform_clickbait', 'fake_reviews'],
  population: ['platform_age_targeting', 'unsupported_claim'],
  dose: ['study_mismatch'],
  other: ['unsupported_claim'],
};
// Rules that need several lines together go to pass 5 (whole document).
export const WHOLE_DOC_RULES = ['FTC-DISC-01', 'FTC-QUAL-01', 'FTC-BA-01', 'FDA-DIS-03', 'FDA-DIS-04', 'FTC-NEG-01', 'FTC-URG-01', 'FTC-SAFE-01', 'FDA-DIS-01', 'FDA-DISC-02', 'FTC-END-01'];
// Categories the product-name check (pass 2, name-like lines) may send.
export const NAME_CATEGORIES = ['implied_disease_name', 'disease_claim', 'cure_treat_prevent'];

export const norm = (s) => String(s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim().toLowerCase();

/** Copy units grouped into chunks that end at section boundaries. */
export function chunkUnits(units) {
  const sections = [];
  for (const u of units) {
    const last = sections[sections.length - 1];
    if (last && last.section === u.section) last.units.push(u); else sections.push({ section: u.section, units: [u] });
  }
  const chunks = [];
  let cur = [];
  for (const s of sections) {
    if (cur.length && cur.length + s.units.length > CHUNK) { chunks.push(cur); cur = []; }
    for (let i = 0; i < s.units.length; i += CHUNK) {
      const part = s.units.slice(i, i + CHUNK);
      if (cur.length && cur.length + part.length > CHUNK) { chunks.push(cur); cur = []; }
      cur.push(...part);
    }
  }
  if (cur.length) chunks.push(cur);
  return chunks;
}

/** Local sentence ids (S1..) so identical text gives identical prompts (cache hits across documents). */
const localize = (units, doc) => units.map((u, i) => ({ sid: `S${i + 1}`, unit: u, element: elementOf(doc, u), section: (u.section || '').slice(0, 80), text: u.text.replace(/\s+/g, ' ').trim() }));

/** What kind of element a unit belongs to, in plain words (shown to the model). */
export function elementOf(doc, u) {
  const b = doc.blockById[u.blockId];
  if (!b) return 'body';
  const k = b.kind || '';
  if (/^h\d$/.test(k)) return 'heading';
  if (k === 'title') return 'page title';
  if (k === 'meta') return 'meta description';
  if (k === 'button') return 'button';
  if (k === 'caption') return 'caption';
  if (k === 'attr') {
    if (/ alt>|image alt/.test(b.location)) return 'image alt text';
    if (/ value>|button/.test(b.location)) return 'button';
    if (/aria-label/.test(b.location)) return 'accessible label';
    return 'tooltip';
  }
  if (k === 'li') return 'list item';
  if (k === 'cell') return 'table cell';
  return 'body';
}
export const NAME_LIKE = new Set(['heading', 'page title', 'meta description', 'button', 'caption', 'image alt text', 'accessible label', 'tooltip']);

// Headline vs fine print (one job per call). Prominent lines: name-like lines and the
// opening lines of the document. Fine print: lines that qualify or take back a claim,
// found by code. The required FDA statement is never treated as a take-back.
const OPENING_LINES = 4;
const MAX_FINE_PRINT = 12;
const HEADLINE_CLAIMS = new Set(['structure_function', 'disease', 'safety', 'comparative', 'scientific_support', 'population', 'other']);
export const QUALIFIER = /^\s*[*†‡]|\b(makes? no\b[^.]*\bclaims?|no (health|medical|outcome)[- ]|not (intended|meant|a substitute|guaranteed|typical)|results (may |will )?vary|individual results|for (entertainment|informational|educational) purposes|(do|does) not (claim|promise|guarantee)|in (one|a) (small |single )?(study|trial)|based on (one|a) (small |single )?(study|trial))/i;

export function headlineCandidates(doc, units, claimed, requiredTexts = []) {
  const opening = new Set(units.slice(0, OPENING_LINES).map((u) => u.id));
  const isRequired = (u) => requiredTexts.some((t) => norm(t).includes(norm(u.text)) || norm(u.text).includes(norm(t)));
  const headlines = units.filter((u) => HEADLINE_CLAIMS.has(claimed.get(u.id)) && (NAME_LIKE.has(elementOf(doc, u)) || opening.has(u.id)));
  const heads = new Set(headlines.map((u) => u.id));
  const finePrint = units.filter((u) => !heads.has(u.id) && !isRequired(u) && QUALIFIER.test(u.text)).slice(0, MAX_FINE_PRINT);
  return { headlines, finePrint };
}


// The main rule for each claim type. It is always sent to the rule pass when that
// claim type is present, before the remaining slots are filled by retrieval.
export const MAIN_RULE = {
  disease: 'FDA-DIS-01', structure_function: 'FTC-SUB-01', safety: 'FTC-SAFE-01', comparative: 'FDA-DIS-05',
  testimonial: 'FTC-TEST-01', scientific_support: 'FTC-SUB-02', offer_terms: 'FTC-NEG-01', population: 'FTC-SUB-01',
  dose: 'FTC-SUB-03', other: 'FTC-SUB-01', endorsement: 'FTC-END-01', origin: 'FTC-USA-01',
};

// Product names found by code. A word right after the brand, or right before the
// product type ("Neupathic creatine"), that is not part of the official name, the
// ingredients or ordinary wording is an unfamiliar name. Such lines go to the
// product-name check; they are never flagged by code.
const ORDINARY = new Set(('a an the of your our my his her their its this that these those each per with and or but for to in on at by from as is are was be '
  + 'it you we they i what why how which who any all every some no not one two three new same other more less most best first only own '
  + 'pure plain unflavored unflavoured micronized micronised fish oil daily take taking dose doses serving servings scoop scoops gram grams '
  + 'mg g capsule capsules softgel softgels powder bottle bottles tub tubs label labels supplement supplements form forms brand product products '
  + 'about buy order get try use using choose quality standard high-quality tested good').split(/\s+/));

export function unfamiliarNames(units, product) {
  if (!product?.product_name) return new Map();
  const [brand, ...typeWords] = product.product_name.split(/\s+/);
  const head = (typeWords[0] || '').toLowerCase();
  const familiar = new Set([product.product_name, ...(product.ingredients || []).map((i) => i.name), ...(product.other_ingredients || [])]
    .join(' ').toLowerCase().split(/[^a-z0-9-]+/).filter(Boolean));
  // Words the document also uses in lower case are ordinary words, not names.
  const lowerWords = new Set(units.flatMap((u) => u.text.match(/\b[a-z][\w-]*/g) || []));
  const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const patterns = [new RegExp(`\\b${esc(brand)}\\s+([A-Z][\\w-]*)`, 'g')];
  if (head) patterns.push(new RegExp(`(?<![A-Z][\\w-]*\\s)\\b([A-Z][\\w-]*)\\s+(?:${esc(brand)}\\s+)?(?:${esc(head)}|${esc(head[0].toUpperCase() + head.slice(1))})\\b`, 'g'));
  const out = new Map();
  for (const u of units) {
    for (const re of patterns) for (const m of u.text.matchAll(re)) {
      const w = m[1].toLowerCase();
      if (w === brand.toLowerCase() || familiar.has(w) || ORDINARY.has(w) || lowerWords.has(w) || /\d/.test(w)) continue;
      out.set(u.id, m[1]);
    }
  }
  return out;
}

export async function detectDocument(doc, { llm, rb, channel, product = null }) {
  const units = doc.units.filter((u) => u.isCopy !== false && u.text.trim());
  const out = { findings: [], discarded: [], needsDecision: [], claims: [] };
  const record = (f) => gate(doc, rb, f, out);

  // ---- Pass 1: claim extraction, per chunk
  const chunks = chunkUnits(units);
  const claimed = new Map(); // unit id -> claim type
  for (const chunk of chunks) {
    const sents = localize(chunk, doc);
    const r = await llm.call('check', { system: PASS1_SYSTEM, user: pass1User(sents), schema: pass1Schema() });
    if (!r.ok) {
      out.needsDecision.push({ pass: 1, reason: r.reason, unit_ids: chunk.map((u) => u.id) });
      for (const u of chunk) claimed.set(u.id, 'other'); // unsure: check every sentence in pass 2
      continue;
    }
    const bySid = Object.fromEntries(sents.map((s) => [s.sid, s.unit]));
    for (const c of r.data.claims) {
      const u = bySid[c.sentence];
      if (u) claimed.set(u.id, c.claim_type);
      else out.discarded.push({ pass: 1, reason: 'unknown sentence id', detail: c.sentence });
    }
  }
  out.claims = [...claimed].map(([unit_id, claim_type]) => ({ unit_id, claim_type }));

  // ---- Pass 2: rule pass, per chunk of claim sentences. One job per call:
  // name-like lines (headings, product names, buttons, captions, alt text, meta)
  // get their own call with only the disease and product-name rules.
  const names = unfamiliarNames(units, product);
  out.unfamiliar_names = [...names].map(([unit_id, name]) => ({ unit_id, name }));
  for (const chunk of chunks) {
    const claimUnits = chunk.filter((u) => claimed.has(u.id));
    const nameUnits = chunk.filter((u) => (claimed.has(u.id) && NAME_LIKE.has(elementOf(doc, u))) || names.has(u.id));
    const bodyUnits = claimUnits.filter((u) => !NAME_LIKE.has(elementOf(doc, u)));
    if (!nameUnits.length && !bodyUnits.length) continue;
    const groups = [
      { units: nameUnits, categories: NAME_CATEGORIES, limit: 5 },
      { units: bodyUnits, categories: [...new Set(bodyUnits.flatMap((u) => CLAIM_TO_CATEGORIES[claimed.get(u.id)] || []))], limit: RULES_PER_CALL },
    ];
    for (const g of groups) {
      if (!g.units.length) continue;
      const pool = retrieveRules(rb, { channel, categories: g.categories, text: g.units.map((u) => u.text).join(' '), limit: g.limit + 1 }).filter((r) => !r.required_text);
      let rules;
      if (g === groups[0]) rules = pool.filter((r) => g.categories.includes(r.category)).slice(0, g.limit);
      else {
        // Main rule for every claim type present first, then the best retrieved rules.
        const mains = [...new Set(g.units.map((u) => MAIN_RULE[claimed.get(u.id)]).filter(Boolean))]
          .map((id) => rb.ruleById[id]).filter((r) => r && r.applies_to.includes(channel) && !r.required_text);
        const rest = pool.filter((r) => !mains.includes(r));
        rules = [...mains, ...rest].slice(0, Math.max(g.limit, mains.length));
      }
      if (!rules.length) continue;
      const sents = localize(g.units, doc);
      const r = await llm.call('check', { system: PASS2_SYSTEM, user: pass2User(rules, sents), schema: pass2Schema(rules.map((x) => x.id)) });
      if (!r.ok) { out.needsDecision.push({ pass: 2, reason: r.reason, unit_ids: g.units.map((u) => u.id) }); continue; }
      const bySid = Object.fromEntries(sents.map((x) => [x.sid, x.unit]));
      for (const f of r.data.findings) {
        record({ pass: 2, citation_id: f.rule_id, unit_ids: bySid[f.sentence] ? [bySid[f.sentence].id] : [], evidence_quote: f.evidence_quote, why: f.why, confidence: f.confidence, model: r.model });
      }
    }
  }

  // ---- Pass 2 (code): required statements, word for word
  const hasHealthClaim = [...claimed.values()].some((t) => ['structure_function', 'disease', 'safety', 'scientific_support', 'comparative'].includes(t));
  const text = norm(doc.canonicalText);
  const required = requiredStatements(rb);
  if (hasHealthClaim && required.length && !required.some((s) => text.includes(norm(s.text)))) {
    record({ pass: 'code', citation_id: required[0].ruleId, unit_ids: [], evidence_quote: '', why: 'The document makes structure/function claims but the required FDA statement is missing.', confidence: 1, documentLevel: true, model: 'code' });
  }

  // ---- Pass 5a: headline vs fine print (prominent claim lines against qualifier lines)
  {
    const { headlines, finePrint } = headlineCandidates(doc, units, claimed, required.map((x) => x.text));
    const pattern = rb.patterns.find((p) => p.id === 'PAT-04');
    const rule = rb.ruleById['FTC-DISC-01'];
    if (headlines.length && finePrint.length && pattern && rule) {
      const hs = headlines.map((u, i) => ({ sid: `H${i + 1}`, unit: u, element: elementOf(doc, u), text: u.text.replace(/\s+/g, ' ').trim() }));
      const fs = finePrint.map((u, i) => ({ sid: `F${i + 1}`, unit: u, element: elementOf(doc, u), text: u.text.replace(/\s+/g, ' ').trim() }));
      const r = await llm.call('check', { system: HEADLINE_SYSTEM, user: headlineUser(pattern, rule, hs, fs), schema: headlineSchema(hs.map((x) => x.sid), fs.map((x) => x.sid)) });
      if (!r.ok) out.needsDecision.push({ pass: '5a', reason: r.reason, unit_ids: headlines.map((u) => u.id) });
      else {
        const byH = Object.fromEntries(hs.map((x) => [x.sid, x.unit]));
        const byF = Object.fromEntries(fs.map((x) => [x.sid, x.unit]));
        for (const f of r.data.findings) {
          if (!byH[f.headline] || !byF[f.fine_print]) { out.discarded.push({ pass: '5a', reason: 'unknown line id', detail: `${f.headline}/${f.fine_print}` }); continue; }
          record({ pass: '5a', citation_id: f.citation_id, unit_ids: [byH[f.headline].id], related_unit_ids: [byF[f.fine_print].id], evidence_quote: f.evidence_quote, why: f.why, confidence: f.confidence, model: r.model });
        }
      }
    }
  }

  // ---- Pass 5: whole document
  const patterns = rb.patterns;
  const wholeRules = WHOLE_DOC_RULES.map((id) => rb.ruleById[id]).filter((r) => r && r.applies_to.includes(channel));
  const sents = localize(units, doc);
  const r5 = await llm.call('check', { system: PASS5_SYSTEM, user: pass5User(patterns, wholeRules, sents), schema: pass5Schema([...patterns.map((p) => p.id), ...wholeRules.map((x) => x.id)]) });
  if (!r5.ok) out.needsDecision.push({ pass: 5, reason: r5.reason, unit_ids: [] });
  else {
    const bySid = Object.fromEntries(sents.map((s) => [s.sid, s.unit]));
    for (const f of r5.data.findings) {
      record({ pass: 5, citation_id: f.citation_id, unit_ids: f.sentences.map((s) => bySid[s]?.id).filter(Boolean), evidence_quote: f.evidence_quote, why: f.why, confidence: f.confidence, model: r5.model });
    }
  }
  // ---- Repetition (code): a sentence on 3 or more lines; the model only says whether it is a health claim.
  await raiseRepetition(doc, out, { llm, record, requiredTexts: required.map((x) => x.text), claimIds: new Set(claimed.keys()) });
  out.findings.forEach((f, i) => { f.id = `F${String(i + 1).padStart(3, '0')}`; });
  applySeverity(doc, out, rb, { product });
  // Lines carrying the same claim as a shown finding join its card (code only).
  joinSameClaim(doc, out);
  return out;
}

/** Stage 3 gate. Valid findings get category, severity, location and state; others are discarded and counted. */
export function gate(doc, rb, f, out) {
  if (!citationExists(rb, f.citation_id)) { out.discarded.push({ pass: f.pass, reason: 'citation id not in rulebook', detail: f.citation_id }); return; }
  const rec = rb.ruleById[f.citation_id] || rb.patterns.find((p) => p.id === f.citation_id);
  let span = null;
  if (f.documentLevel) {
    if (f.citation_id !== 'FDA-DISC-01' && !rb.ruleById[f.citation_id]?.required_text) { out.discarded.push({ pass: f.pass, reason: 'document-level finding without a quote' }); return; }
  } else {
    const q = norm(f.evidence_quote || '');
    if (q.length < 2) {
      // Only a missing required statement may be reported without a quote.
      if (rb.ruleById[f.citation_id]?.required_text) { f.documentLevel = true; }
      else { out.discarded.push({ pass: f.pass, reason: 'empty quote', detail: f.citation_id }); return; }
    } else {
      span = locate(doc, f.unit_ids, f.evidence_quote);
      if (!span) { out.discarded.push({ pass: f.pass, reason: 'quote not found in the document', detail: f.evidence_quote }); return; }
    }
  }
  // Exact duplicates (same citation, same place) are dropped; Stage 4 merges the rest.
  const offset = span ? span.offset : null;
  if (out.findings.some((x) => x.citation_id === f.citation_id && x.offset === offset)) return;
  // Lines a finding depends on (a pass 5 finding names several sentences, a pass 5a finding names its fine print)
  // travel with it as related lines, so the second check sees them however far apart they are.
  const related = [...new Set([...(f.related_unit_ids || []), ...(f.unit_ids || [])])].filter((id) => !(span ? span.unit_ids : []).includes(id));
  let why = f.why;
  let forbidden = 0;
  if (FORBIDDEN.test(why)) { why = `${rec.title || rec.name}.`; forbidden = 1; }
  out.findings.push({
    pass: f.pass, citation_id: f.citation_id, kind: rb.ruleById[f.citation_id] ? 'rule' : 'pattern',
    category: rec.category, severity: rec.severity, confidence: f.confidence,
    state: f.confidence >= SHOW_CONFIDENCE ? 'shown' : 'worth_a_look',
    why, why_replaced: forbidden === 1, evidence_quote: span ? span.text : '', unit_ids: span ? span.unit_ids : [],
    location: span ? span.location : 'whole document', offset: span ? span.offset : null, length: span ? span.text.length : 0,
    document_level: Boolean(f.documentLevel), model: f.model,
    ...(related.length ? { related_unit_ids: related } : {}),
  });
}

/** Find the quote in the cited units first, then anywhere in the document. Returns the exact document text. */
function locate(doc, unitIds, quote) {
  const q = norm(quote);
  const tryUnits = [...unitIds.map((id) => doc.units.find((u) => u.id === id)).filter(Boolean), ...doc.units];
  for (const u of tryUnits) {
    const hit = findNormalized(u.text, q);
    if (hit) return { text: hit.text, unit_ids: [u.id], location: u.location, offset: u.offset + hit.start };
  }
  // A quote may span two sentences of one paragraph.
  for (const b of doc.blocks) {
    const hit = findNormalized(b.text, q);
    if (hit) {
      const ids = doc.units.filter((u) => u.blockId === b.id && u.start < hit.start + hit.text.length && u.end > hit.start).map((u) => u.id);
      return { text: hit.text, unit_ids: ids, location: b.location, offset: b.offset + hit.start };
    }
  }
  return null;
}

/** Case/quote/whitespace-insensitive search returning the original text span. */
function findNormalized(text, q) {
  const map = [];
  let n = '';
  let prevSpace = true;
  for (let i = 0; i < text.length; i++) {
    let c = text[i];
    if (/\s/.test(c)) { if (prevSpace) continue; c = ' '; prevSpace = true; } else prevSpace = false;
    c = c.replace(/[‘’]/, "'").replace(/[“”]/, '"').replace(/[–—]/, '-').toLowerCase();
    n += c; map.push(i);
  }
  const at = n.indexOf(q);
  if (at === -1) return null;
  const start = map[at];
  const end = map[at + q.length - 1] + 1;
  return { start, text: text.slice(start, end) };
}
