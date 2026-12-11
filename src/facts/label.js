// Step 8 part 1 (code only, no model calls): the page vs the label's ingredient list, allergens and warnings.
// Three kinds of context mismatch, all on the Context mismatch list (FTC-FACT-01), never auto-fixed:
//   ingredient  - the page says the product contains an ingredient that is not on the label;
//   free_from   - a "free from / no X / X-free / vegan" line that the label contradicts;
//   warning     - a line that contradicts a label warning ("safe for everyone" next to a pregnancy warning).
// Conservative on purpose: quoted text (examples, testimonials), questions, negated phrases and sentences about
// studies are skipped, and an ingredient is only checked when the page says the product contains it.

// Ingredient names the check knows. Only these can be flagged as "not on the label"; anything on the label is skipped.
const KNOWN_INGREDIENTS = [
  'caffeine', 'green tea extract', 'beta-alanine', 'l-citrulline', 'citrulline', 'l-arginine', 'arginine', 'taurine', 'bcaas', 'bcaa', 'leucine',
  'l-glutamine', 'glutamine', 'hmb', 'betaine', 'ashwagandha', 'rhodiola', 'ginseng', 'maca', 'turmeric', 'curcumin', 'black pepper extract',
  'piperine', 'ginger', 'melatonin', 'magnesium', 'zinc', 'iron', 'calcium', 'potassium', 'selenium', 'iodine', 'chromium',
  'vitamin a', 'vitamin b6', 'vitamin b12', 'vitamin c', 'vitamin d3', 'vitamin d', 'vitamin e', 'vitamin k2', 'vitamin k', 'biotin', 'folate',
  'folic acid', 'niacin', 'collagen', 'whey', 'casein', 'electrolytes', 'probiotics', 'prebiotics', 'inulin', 'coenzyme q10', 'coq10',
  'astaxanthin', 'krill oil', 'algae oil', 'algal oil', 'flaxseed oil', 'flaxseed', 'lutein', 'zeaxanthin', 'glucosamine', 'chondroitin', 'msm',
  'hyaluronic acid', 'elderberry', 'echinacea', 'quercetin', 'resveratrol', 'l-theanine', 'theanine', '5-htp', 'gaba', 'creatine', 'epa', 'dha',
  'fish oil', 'omega-3', 'omega-3s', 'stevia', 'sucralose', 'sugar',
];
// Names that are the same thing as a label word (the label's word on the right).
const SAME_AS = { 'vitamin e': ['tocopherol', 'tocopherols'], 'omega-3': ['epa', 'dha', 'omega-3'], 'omega-3s': ['epa', 'dha', 'omega-3'], 'fish oil': ['fish'], coq10: ['coenzyme'], bcaa: ['leucine'], bcaas: ['leucine'] };
// The page says the product contains it: one of these words, then the name within a short gap.
const CONTAINS = /\b(?:contains?|containing|made with|formulated with|includes?|including|with added|added|packed with|enriched with|fortified with|blended with|infused with|boosted with|features?|featuring)\b/gi;

// Allergen and diet families: a word in a family stands for every word in it.
const FAMILIES = {
  fish: ['fish', 'anchovy', 'anchovies', 'sardine', 'sardines', 'cod', 'salmon', 'tuna', 'mackerel', 'pollock'],
  milk: ['milk', 'dairy', 'lactose', 'whey', 'casein'],
  soy: ['soy', 'soya', 'soybean', 'soybeans'],
  wheat: ['wheat', 'gluten'],
  egg: ['egg', 'eggs'],
  shellfish: ['shellfish', 'crustacean', 'crustaceans', 'shrimp', 'krill', 'crab', 'lobster'],
  peanut: ['peanut', 'peanuts'],
  'tree nut': ['nut', 'nuts', 'almond', 'almonds', 'cashew', 'walnut'],
  sesame: ['sesame'],
  gelatin: ['gelatin', 'gelatine'],
};
// Animal-derived words that contradict a vegan or vegetarian claim (honey, beeswax and dairy only a vegan one).
const NOT_VEGETARIAN = ['gelatin', 'gelatine', 'bovine', 'porcine', 'fish', 'anchovy', 'anchovies', 'sardine', 'sardines', 'krill', 'shellfish', 'cod', 'salmon', 'tuna', 'mackerel', 'collagen', 'carmine', 'shellac', 'chitosan'];
const NOT_VEGAN = [...NOT_VEGETARIAN, 'milk', 'whey', 'casein', 'lactose', 'egg', 'eggs', 'honey', 'beeswax', 'lanolin'];

// Sentences about studies describe evidence, not the product (same idea as the consistency pass).
const EVIDENCE = /\b(?:stud(?:y|ies)|trials?|research(?:ers)?|participants|subjects|meta-analys[ie]s|randomi[sz]ed|placebo|cohort|reported?|findings?)\b/i;
// A negation in the same clause just before the phrase.
const NEGATION = /\b(?:not|never|isn't|aren't|wasn't|can't|cannot|don't|doesn't|won't|no|nor|without|unless|avoid)\b|n't\b/i;
const negated = (t, at) => NEGATION.test(t.slice(0, at).replace(/[’‘]/g, "'").split(/[,;:()–—]|\band\b|\bbut\b/).pop().slice(-40));
// Quoted text is an example, a script line or a testimonial: blanked out (same length, so offsets stay right).
const QUOTED = /“[^”]*”|"[^"]*"|‘[^’]*’(?!\w)|(?<!\w)'[^']*'(?!\w)/g;
const blank = (t) => t.replace(QUOTED, (m) => ' '.repeat(m.length));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const words = (s) => String(s).toLowerCase().match(/[a-z0-9][a-z0-9-]*/g) || [];

// Warnings: what each warning is about, and the page phrases that contradict it.
const TOPICS = {
  pregnancy: { warn: /\bpregnan|\bnursing\b|breast-?feed/i,
    page: /\bsafe\s+(?:for|during|in|while)\s+(?:pregnan\w*|nursing|breast-?feeding|expecting\s+(?:mothers|moms))|\b(?:pregnant|nursing|expecting)\s+(?:women|mothers|moms)\s+can\s+(?:safely\s+)?(?:take|use)\b|\bgreat\s+for\s+(?:pregnant|expecting|nursing)\b/gi },
  medication: { warn: /\bmedications?\b|\bmedicines?\b|blood\s+thinners?|anticoagulant|warfarin|prescription/i,
    page: /\bsafe\s+(?:to\s+take\s+)?(?:with|alongside)\s+(?:any|all|your|other)\s+(?:medications?|medicines?|prescriptions?|drugs)\b|\bno\s+(?:known\s+)?(?:drug\s+)?interactions\b/gi },
  age: { warn: /\bunder\s+(?:the\s+age\s+of\s+)?\d{1,2}\b|\bchildren\b|\bminors\b|\breach\s+of\s+children\b/i,
    page: /\bsafe\s+for\s+(?:kids|children|teens|teenagers|all\s+ages)\b|\b(?:kids|children)\s+(?:of\s+all\s+ages|can\s+(?:safely\s+)?(?:take|use))\b|\bsuitable\s+for\s+all\s+ages\b/gi },
  allergy: { warn: /\ballerg/i,
    page: /\bhypoallergenic\b|\bsafe\s+for\s+(?:people|anyone|those)\s+with\s+(?:a\s+)?(?:\w+\s+)?allerg\w*/gi },
};
// Contradicts any warning at all.
const BLANKET = /\bsafe\s+for\s+(?:everyone|everybody|anyone|all|the\s+whole\s+family)\b|\b(?:anyone|everyone|everybody)\s+can\s+(?:safely\s+)?(?:take|use)\b|\bsuitable\s+for\s+(?:everyone|everybody|anyone)\b|\b(?:completely|totally|perfectly|100%|entirely)\s+safe\b|\b(?:no|zero)\s+side[\s-]effects\b|\bno\s+need\s+to\s+(?:consult|ask|check\s+with|talk\s+to|see)\s+(?:a|your)\s+(?:doctor|physician|healthcare)/gi;

/** Every word the label gives, with where it comes from (families expanded). */
function labelTerms(facts) {
  const entries = [
    ...(facts.ingredients || []).map((i) => ({ text: i.name, aliases: i.aliases || [], from: 'ingredients' })),
    ...(facts.other_ingredients || []).map((t) => ({ text: t, aliases: [], from: 'other ingredients' })),
    ...(facts.allergens || []).map((t) => ({ text: t, aliases: [], from: 'allergens' })),
  ];
  const terms = new Map(); // word -> label entry text
  const put = (w, e) => { if (!terms.has(w)) terms.set(w, e); };
  for (const e of entries) {
    const ws = [...words(e.text), ...e.aliases.flatMap(words)];
    for (const w of ws) {
      put(w, e);
      for (const fam of Object.values(FAMILIES)) if (fam.includes(w)) for (const f of fam) put(f, e);
    }
  }
  return { terms, entries };
}
const labelOf = (e) => `${e.text} (${e.from})`;

/**
 * @returns {Array<{kind, category, quote, offset, unit_id, location, page_value, fact, fact_value, note}>}
 */
export function labelPass(doc, facts, stats = {}) {
  for (const k of ['ingredient', 'free_from', 'warning']) stats[k] ??= 0;
  if (!facts) return [];
  const out = [];
  const { terms, entries } = labelTerms(facts);
  const onLabel = (name) => {
    const ws = [...words(name), ...(SAME_AS[name] || [])];
    return ws.some((w) => terms.has(w)) || entries.some((e) => e.text.toLowerCase().includes(name));
  };
  const warnings = (facts.warnings || []).filter((w) => String(w).trim());
  const add = (u, start, end, kind, category, page_value, fact, fact_value, note) => {
    const quote = u.text.slice(start, end).trim();
    if (!quote) return;
    const offset = u.offset + u.text.indexOf(quote, start);
    // One mismatch per phrase: a phrase that overlaps one already found ("completely safe for everyone") is not added again.
    if (out.some((m) => m.offset < offset + quote.length && offset < m.offset + m.quote.length)) return;
    out.push({ kind, category, quote, offset, unit_id: u.id, location: u.location, page_value, fact, fact_value, note });
  };
  const ingredientNames = KNOWN_INGREDIENTS.filter((n) => !onLabel(n));

  for (const u of doc.units) {
    const raw = u.text;
    if (!raw.trim() || /\?\s*$/.test(raw.trim())) continue;
    const t = blank(raw);
    // The label's own warning line, copied onto the page, is not a contradiction of it.
    if (warnings.some((w) => t.toLowerCase().includes(String(w).toLowerCase().slice(0, 40)))) continue;
    const evidence = EVIDENCE.test(t);

    // 1. Ingredient named as in the product but not on the label.
    if (!evidence && ingredientNames.length) {
      for (const c of t.matchAll(CONTAINS)) {
        if (negated(t, c.index)) continue;
        const rest = t.slice(c.index + c[0].length, c.index + c[0].length + 60);
        for (const name of ingredientNames) {
          const m = new RegExp(`^\\s*(?:(?:\\d+(?:\\.\\d+)?\\s?(?:mg|g|mcg|iu)\\s+(?:of\\s+)?)|(?:a\\s+|an\\s+|some\\s+|extra\\s+|natural\\s+)|(?:[a-z-]+,\\s+|[a-z-]+\\s+and\\s+)){0,3}(${esc(name)})(?![\\w-])`, 'i').exec(rest);
          if (!m || /\b(?:no|free|without)\b/i.test(m[0])) continue;
          stats.ingredient++;
          const end = c.index + c[0].length + m.index + m[0].length;
          add(u, c.index, end, 'ingredient', 'context_mismatch_ingredient', name, 'ingredients and other ingredients',
            entries.filter((e) => e.from !== 'allergens').map((e) => e.text).join('; '),
            `The page says the product contains ${name}; ${name} is not on your label (ingredients and other ingredients).`);
          break;
        }
      }
    }

    // 2. "Free from" and diet lines the label contradicts.
    const freeFrom = [
      ...[...t.matchAll(/\b([a-z]+)-free\b/gi)].map((m) => ({ m, word: m[1] })),
      ...[...t.matchAll(/\bfree\s+(?:from|of)\s+(?:any\s+|added\s+)?([a-z]+)(?:\s+(?:and|or)\s+([a-z]+))?/gi)].flatMap((m) => [{ m, word: m[1] }, ...(m[2] ? [{ m, word: m[2] }] : [])]),
      // "no X" / "contains no X" / "without X" only when X ends the phrase (not "no fish burps").
      ...[...t.matchAll(/\b(?:contains\s+no|with\s+no|has\s+no|no|without(?:\s+any)?)\s+(?:added\s+)?([a-z]+)(?=\s*(?:[,.;!]|$|\s+(?:and|or|added|ingredients|derivatives)\b))/gi)].map((m) => ({ m, word: m[1] })),
    ];
    for (const { m, word } of freeFrom) {
      const w = word.toLowerCase();
      const at = m.index;
      if (/^(?:without|no)\b/i.test(m[0]) && negated(t, at)) continue;
      if (/-free$/i.test(m[0]) && negated(t, at)) continue;
      // "allergen-free" / "no allergens": any allergen on the label contradicts it.
      const allergen = /^allergens?$/.test(w) && (facts.allergens || []).length ? entries.find((e) => e.from === 'allergens') : null;
      const hit = allergen || (terms.has(w) ? terms.get(w) : null);
      if (!(/^allergens?$/.test(w) || terms.has(w) || Object.values(FAMILIES).some((f) => f.includes(w)))) continue;
      stats.free_from++;
      if (!hit) continue;
      add(u, at, at + m[0].length, 'free_from', 'context_mismatch_free_from', m[0].trim(), hit.from, labelOf(hit),
        `The page says "${m[0].trim()}"; your label lists ${labelOf(hit)}.`);
    }
    const diet = /\b(?:100%\s+)?(vegan|vegetarian|plant-based)(?:-friendly)?\s+(?:formula|softgels?|capsules?|product|supplement|option|choice|certified)\b|\bsuitable\s+for\s+(vegans|vegetarians)\b|\b(?:is|are|it's|its|they're)\s+(?:100%\s+|fully\s+|completely\s+)?(vegan|vegetarian|plant-based)\b/gi;
    for (const m of t.matchAll(diet)) {
      if (negated(t, m.index)) continue;
      const kind = (m[1] || m[2] || m[3]).toLowerCase().replace(/s$/, '');
      const bad = kind === 'vegetarian' ? NOT_VEGETARIAN : NOT_VEGAN;
      stats.free_from++;
      const w = bad.find((x) => entries.some((e) => e.from !== 'allergens' && words(e.text).includes(x)));
      if (!w) continue;
      const e = entries.find((x) => x.from !== 'allergens' && words(x.text).includes(w));
      add(u, m.index, m.index + m[0].length, 'free_from', 'context_mismatch_free_from', m[0].trim(), e.from, labelOf(e),
        `The page says "${m[0].trim()}"; your label lists ${labelOf(e)}, which is not ${kind}.`);
    }

    // 3. Lines that contradict a label warning.
    if (warnings.length) {
      const hits = [...t.matchAll(BLANKET)].map((m) => ({ m, warning: warnings[0] }));
      for (const topic of Object.values(TOPICS)) {
        const w = warnings.find((x) => topic.warn.test(x)) || (topic === TOPICS.allergy && (facts.allergens || []).length ? `Allergens: ${facts.allergens.join(', ')}` : null);
        if (w) for (const m of t.matchAll(topic.page)) hits.push({ m, warning: w });
      }
      for (const { m, warning } of hits) {
        if (negated(t, m.index)) continue;
        stats.warning++;
        add(u, m.index, m.index + m[0].length, 'warning', 'context_mismatch_warning', m[0].trim(), 'label warning', warning,
          `The page says "${m[0].trim()}"; your label warns: "${warning}"`);
      }
    }
  }
  return out;
}
