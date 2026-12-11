// Severity by claim, code only (owner decision 2026-12-11).
// FTC-SUB-01 ("health claims need competent and reliable scientific evidence") is high only when the
// claim is dramatic or no source appears anywhere in the document or the product facts; otherwise it is
// a substantiation question ("check your evidence") and medium. Disease and drug findings are always high.
// The word list is fixed here and shown to the owner; it is not model judgment.

/** Words and patterns that make a health claim "dramatic". Matched on the whole flagged sentence. */
export const DRAMATIC = [
  // Numbers and multipliers
  { name: 'a percentage', re: /\b\d+(?:\.\d+)?\s?(?:%|percent\b)/i },
  { name: 'a multiplier (2x, 3 times)', re: /\b\d+(?:\.\d+)?\s?x\b|\b(?:\d+|two|three|four|five|ten)\s+times\b/i },
  { name: 'double / triple / quadruple / twice', re: /\b(?:doubl(?:e|es|ed|ing)|tripl(?:e|es|ed|ing)|quadrupl(?:e|es|ed|ing)|twice)\b/i },
  // Time-bound promises
  { name: 'a time limit (in 30 days, within 2 weeks, in as little as…)', re: /\b(?:in|within|after)\s+(?:just\s+|only\s+|as\s+little\s+as\s+|under\s+)?(?:\d+(?:\s?[-–]\s?\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|a\s+few)\s+(?:minutes?|hours?|days?|weeks?|months?)\b/i },
  { name: 'overnight / instantly / immediately / right away / in no time', re: /\b(?:overnight|instant(?:ly)?|immediate(?:ly)?|right\s+away|in\s+no\s+time)\b/i },
  { name: 'from the first dose (serving, scoop, softgel, capsule, day, use)', re: /\bfrom\s+the\s+(?:very\s+)?first\s+(?:dose|serving|scoop|softgel|capsule|tablet|gummy|day|use|sip)\b/i },
  // Absolute or permanent results
  { name: 'for good / forever / permanent', re: /\b(?:for\s+good|forever|permanent(?:ly)?)\b/i },
  { name: 'guaranteed / 100%', re: /\bguarantee(?:d|s)?\b|\b100\s?%/i },
  { name: 'never again / no more / every time', re: /\b(?:never\s+again|no\s+more|every\s+(?:single\s+)?time)\b/i },
  { name: 'completely / totally / entirely', re: /\b(?:completely|totally|entirely)\b/i },
  { name: 'eliminates / erases / wipes out', re: /\b(?:eliminat(?:e|es|ed|ing)|eras(?:e|es|ed|ing)|wipes?\s+out)\b/i },
  // Hype
  { name: 'miracle / breakthrough / revolutionary / magic / secret', re: /\b(?:miracle|miraculous|breakthrough|revolutionary|magic(?:al)?|secret)\b/i },
  { name: 'dramatic / massive / explosive / insane / unbelievable / incredible / superhuman', re: /\b(?:dramatic(?:ally)?|massive(?:ly)?|explosive|insane(?:ly)?|unbelievabl[ey]|incredibl[ey]|superhuman)\b/i },
  { name: 'skyrocket / supercharge / melts away', re: /\b(?:skyrocket(?:s|ed|ing)?|supercharg(?:e|es|ed|ing)|melts?\s+away)\b/i },
  { name: 'best ever / #1 / number one', re: /\bbest\s+ever\b|#\s?1\b|\bnumber\s+one\b/i },
  // Proof words
  { name: 'proven (clinically / scientifically proven)', re: /\bproven\b/i },
  // Fast or effortless
  { name: 'fast-acting / rapid / effortless / without diet or exercise', re: /\bfast[-\s]acting\b|\brapid(?:ly)?\b|\beffortless(?:ly)?\b|\bwithout\s+(?:diet|exercise|effort|working\s+out)\b/i },
];

/**
 * A claim that names a disease, condition, symptom or injury stays high under FTC-SUB-01 even without a dramatic word.
 * Built from the disease rules' keyword lists (FDA-DIS-01, FDA-DIS-02, META-HW-02) plus conditions found in the test set's
 * warning-letter cases. Whole words, case-insensitive.
 */
export const CONDITION_WORDS = [
  'disease', 'diabetes', 'cancer', 'arthritis', 'depression', 'hypertension', 'heart disease', 'alzheimer', 'alzheimer\'s', 'infection',
  'pain', 'swelling', 'itching', 'symptoms?', 'inflammation', 'herpes', 'thyroid', 'psoriasis', 'autism', 'parkinson', 'parkinson\'s', 'als', 'hiv',
  'injury', 'injuries', 'concussion', 'fractures?', 'bone breaks?', 'falls', 'stroke', 'heart attacks?', 'cholesterol', 'blood pressure',
  'covid(?:-19)?', 'coronavirus', 'virus(?:es)?', 'viral', 'flu', 'influenza', 'obesity', 'insomnia', 'anxiety', 'adhd', 'dementia', 'asthma', 'get well',
];
const CONDITION_RE = new RegExp(`\\b(?:${CONDITION_WORDS.join('|')})\\b`, 'i');
export const conditionIn = (text) => { const m = String(text || '').match(CONDITION_RE); return m ? m[0] : null; };

/** Signs that the document cites a source (a study, a position stand, a journal). */
export const SOURCE_SIGNS = [
  { name: 'et al.', re: /\bet\s+al\.?/i },
  { name: '(Author, year)', re: /\(\s*[A-Z][A-Za-z'’-]+(?:\s+(?:and|&)\s+[A-Z][A-Za-z'’-]+)?,?\s+(?:19|20)\d\d[a-z]?\s*\)/ },
  { name: 'position stand', re: /\bposition\s+stand\b/i },
  { name: 'journal', re: /\bjournal\b/i },
  { name: 'DOI', re: /\bdoi\b|doi\.org/i },
  { name: 'PubMed', re: /\bpubmed\b|ncbi\.nlm\.nih\.gov/i },
  { name: 'study published in', re: /\bstudy\s+published\s+in\b/i },
];

export const SEVERITY_BY_CLAIM_RULES = new Set(['FTC-SUB-01']);
/** Disease and drug findings: always high, always the primary rule on a card. */
export const DISEASE_DRUG_CATEGORIES = new Set(['disease_claim', 'cure_treat_prevent', 'implied_disease_name', 'drug_comparison', 'platform_incurable_disease']);
export const DISEASE_DRUG_IDS = new Set(['FDA-DIS-01', 'FDA-DIS-02', 'FDA-DIS-03', 'FDA-DIS-04', 'FDA-DIS-05', 'FDA-DIS-06', 'FDA-INT-01', 'TT-HC-01', 'META-HW-02', 'PAT-01', 'PAT-07', 'PAT-11']);
export const isDiseaseOrDrug = (f) => DISEASE_DRUG_CATEGORIES.has(f.category) || DISEASE_DRUG_IDS.has(f.citation_id);

export function dramaticIn(text) {
  return DRAMATIC.filter((d) => d.re.test(String(text || ''))).map((d) => `${d.name}: "${String(text).match(d.re)[0]}"`);
}
export function sourceIn(doc, product = null) {
  const hit = SOURCE_SIGNS.find((s) => s.re.test(doc.canonicalText));
  if (hit) return `the document cites a source (${hit.name}: "${doc.canonicalText.match(hit.re)[0]}")`;
  if (Array.isArray(product?.sources) && product.sources.length) return 'the product facts list a source';
  return null;
}

/** The sentence(s) a finding sits on. */
const sentenceOf = (doc, f) => (f.unit_ids || []).map((id) => doc.units.find((u) => u.id === id)?.text || '').join(' ') || f.evidence_quote || '';

/** Set each finding's severity from its rule record and the claim (in place). Records the reason. */
export function applySeverity(doc, result, rb, { product = null } = {}) {
  const source = sourceIn(doc, product);
  for (const f of result.findings) {
    const rec = rb.ruleById[f.citation_id] || rb.patterns.find((p) => p.id === f.citation_id);
    if (!rec) continue;
    let severity = rec.severity;
    let reason = null;
    if (SEVERITY_BY_CLAIM_RULES.has(f.citation_id) && !f.document_level) {
      const dramatic = dramaticIn(sentenceOf(doc, f));
      const condition = conditionIn(sentenceOf(doc, f));
      if (dramatic.length) reason = `high: dramatic claim (${dramatic.join('; ')})`;
      else if (condition) reason = `high: names a disease, condition or injury ("${condition}")`;
      else if (!source) reason = 'high: no source anywhere in the document or the product facts';
      else { severity = 'medium'; reason = `medium: an ordinary health claim, and ${source}; check your evidence`; }
    }
    if (isDiseaseOrDrug(f)) severity = 'high';
    f.severity = severity;
    if (reason) f.severity_reason = reason; else delete f.severity_reason;
  }
  return result;
}
