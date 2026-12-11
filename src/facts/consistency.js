// Step 8, consistency pass (SPEC Stage 3, pass 4) in code: facts on the page vs the product facts file.
// Dose, serving, count, age, price. Mismatches go to the Context mismatch list and are never auto-fixed.
// Ingredient list, allergens and warnings: src/facts/label.js (step 8 part 1), merged here.
// No model calls. Conservative on purpose: a number is only compared when its meaning is clear
// from the words right next to it; study results, ranges and per-kilogram doses are skipped.

import { labelPass } from './label.js';

const NUMBER_WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirty: 30, sixty: 60, ninety: 90 };
// Numbers: "1,200" is twelve hundred (thousands separator), "2.5" a decimal, or a number word.
const NUM = `(\\d{1,3}(?:,\\d{3})+(?:\\.\\d+)?|\\d+(?:\\.\\d+)?|${Object.keys(NUMBER_WORDS).join('|')})`;
const toNum = (s) => NUMBER_WORDS[String(s).toLowerCase()] ?? Number(String(s).replace(/,/g, ''));
// How a number and an ingredient name may be joined: "480 mg EPA", "480 mg of EPA" (name after);
// "EPA 480 mg", "EPA: 480 mg", "EPA is 480 mg", "EPA provides about 480 mg" (name before).
const AFTER_GAP = /^\s*(?:of\s+)?$/i;
const BEFORE_WORDS = new Set(['is', 'are', 'at', 'of', 'provides', 'provide', 'contains', 'contain', 'delivers', 'with', 'about', 'around', 'roughly', 'a', 'total', 'per', 'serving', 'comes', 'to', 'content', 'amount', 'dose', 'level']);
const beforeGapOk = (g) => g.length <= 30 && !/[.;!?()]/.test(g) && g.replace(/[:=,–—-]/g, ' ').trim().split(/\s+/).filter(Boolean).every((w) => BEFORE_WORDS.has(w.toLowerCase()));
const MASS_UNITS = { mg: 1, milligram: 1, milligrams: 1, g: 1000, gram: 1000, grams: 1000, mcg: 0.001, 'µg': 0.001, microgram: 0.001, micrograms: 0.001 };
const UNIT_WORDS = 'softgels?|capsules?|caps|tablets?|gummies|gummy|scoops?|sachets?|sticks?|packets?|drops?|servings?';
const singular = (u) => u.toLowerCase().replace(/ies$/, 'y').replace(/s$/, '').replace(/^cap$/, 'capsule');
// Sentences about studies, guidelines or body-weight doses describe evidence, not the product.
const EVIDENCE = /\b(?:stud(?:y|ies)|trials?|research(?:ers)?|participants|subjects|meta-analys[ie]s|randomi[sz]ed|placebo|cohort|EFSA|NIH|ODS|guidelines?|RDA|upper limit|tolerable|loading phase|per kilogram|per kg|\/kg|dosed|researchers)\b/i;
const RANGE_BEFORE = /\d\s*(?:–|—|-|to)\s*$/;
const RANGE_AFTER = /^\s*(?:–|—|-|to)\s*\d/;

function aliasesOf(ing) {
  const base = ing.name.replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
  const short = base.replace(/\b(?:total|concentrate|extract|powder|fatty acids?|monohydrate|complex|blend)\b/gi, ' ').replace(/\s+/g, ' ').trim();
  return [...new Set([base, short, ...(ing.aliases || [])].filter((a) => a.length >= 2))].sort((a, b) => b.length - a.length);
}

function servingOf(facts) {
  const s = String(facts.serving_size || '');
  const count = new RegExp(`${NUM}\\s*(?:level\\s+)?(${UNIT_WORDS})`, 'i').exec(s);
  const mass = /(\d+(?:\.\d+)?)\s*(mg|g|mcg)\b/i.exec(s.replace(count?.[0] || '', ''));
  return {
    count: count ? toNum(count[1]) : null,
    unit: count ? singular(count[2]) : null,
    mg: mass ? Number(mass[1]) * MASS_UNITS[mass[2].toLowerCase()] : null,
  };
}

const fmt = (mg) => (mg >= 1000 && mg % 100 === 0 ? `${mg / 1000} g` : `${+mg.toFixed(3)} mg`);
const money = (n) => `$${n.toFixed(2)}`;

/**
 * @returns {Array<{id, kind, category, quote, offset, unit_id, location, page_value, fact, fact_value, note}>}
 */
export function consistencyPass(doc, facts, stats = {}) {
  for (const k of ['dose', 'serving', 'count', 'age', 'price']) stats[k] ??= 0;
  if (!facts) return [];
  const out = [];
  const serving = servingOf(facts);
  const ingredients = (facts.ingredients || []).filter((i) => MASS_UNITS[String(i.unit).toLowerCase()] != null)
    .map((i) => ({ ...i, mg: i.amount * MASS_UNITS[String(i.unit).toLowerCase()], aliases: aliasesOf(i) }));
  const prices = (facts.prices || []).map((p) => p.amount);
  const priceOk = new Set([...prices, ...prices.flatMap((a) => prices.map((b) => +(a - b).toFixed(2)))].filter((x) => x > 0).map((x) => x.toFixed(2)));
  const discounts = new Set((facts.discounts || []).map((d) => d.percent));
  const add = (u, start, end, kind, category, page_value, fact, fact_value) => {
    const quote = u.text.slice(start, end).trim();
    if (!quote) return;
    const offset = u.offset + u.text.indexOf(quote, start);
    if (out.some((m) => m.offset === offset)) return;
    out.push({ kind, category, quote, offset, unit_id: u.id, location: u.location, page_value, fact, fact_value,
      note: `The page says ${page_value}; your product facts say ${fact_value} (${fact}).` });
  };

  for (const u of doc.units) {
    const t = u.text;
    if (!t.trim() || EVIDENCE.test(t)) continue;
    const isRange = (m) => RANGE_BEFORE.test(t.slice(0, m.index)) || RANGE_AFTER.test(t.slice(m.index + m[0].length));

    // Dose and serving weight: "580 mg EPA", "EPA 480 mg", "one level scoop (3 g)".
    const masses = [...t.matchAll(new RegExp(`(?<![\\w.$])${NUM}\\s?(mg|g|mcg|µg|milligrams?|grams?|micrograms?)\\b(?!\\s*(?:\\/|per)\\s*(?:kg|kilogram|lb|pound))`, 'gi'))].filter((m) => !isRange(m));
    const aliasHits = [];
    for (const ing of ingredients) for (const a of ing.aliases) {
      const re = new RegExp(`(?<![\\w-])${a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w])`, 'gi');
      for (const m of t.matchAll(re)) if (!aliasHits.some((h) => m.index >= h.start && m.index < h.end)) aliasHits.push({ ing, start: m.index, end: m.index + m[0].length });
    }
    for (const m of masses) {
      const mg = toNum(m[1]) * MASS_UNITS[m[2].toLowerCase()];
      const ms = m.index, me = m.index + m[0].length;
      // The ingredient name joined to this amount: right after it ("480 mg EPA"), else right before it ("EPA: 480 mg").
      const after = aliasHits.filter((h) => h.start >= me && AFTER_GAP.test(t.slice(me, h.start))).sort((a, b) => a.start - b.start)[0];
      const beforeHit = aliasHits.filter((h) => h.end <= ms && beforeGapOk(t.slice(h.end, ms))).sort((a, b) => b.end - a.end)[0];
      const near = after ? { h: after } : beforeHit ? { h: beforeHit } : null;
      if (near) {
        stats.dose++;
        const ok = [near.h.ing.mg, serving.count > 1 ? near.h.ing.mg / serving.count : null].filter(Boolean);
        if (!ok.some((v) => Math.abs(v - mg) < 1e-6)) add(u, Math.min(ms, near.h.start), Math.max(me, near.h.end), 'dose', 'context_mismatch_dose', fmt(mg) + ` ${near.h.ing.name.replace(/\s*\(.*\)$/, '')}`, `dose of ${near.h.ing.name.replace(/\s*\(.*\)$/, '')} per serving`, fmt(near.h.ing.mg));
        continue;
      }
      const before = t.slice(Math.max(0, ms - 30), ms);
      const servingWord = new RegExp(`(${UNIT_WORDS})\\W{0,3}$|(${UNIT_WORDS})\\s*\\($`, 'i').exec(before);
      if (servingWord && serving.mg) {
        stats.serving++;
        if (Math.abs(serving.mg - mg) > 1e-6) {
          const start = ms - (before.length - before.search(new RegExp(`${NUM}?\\s*(?:level\\s+)?(?:${UNIT_WORDS})\\W{0,3}$`, 'i')));
          add(u, Math.max(0, start), me + (t[me] === ')' ? 1 : 0), 'serving', 'context_mismatch_dose', `${fmt(mg)} per ${singular(servingWord[1] || servingWord[2])}`, 'serving size', facts.serving_size);
        }
      }
    }

    // Counts: "60 softgels", "2 softgels per serving", "30 servings".
    for (const m of t.matchAll(new RegExp(`(?<![\\w.$-])${NUM}(?:\\s|-)(?:level\\s+)?(${UNIT_WORDS})\\b`, 'gi'))) {
      if (isRange(m)) continue;
      const n = toNum(m[1]);
      const unit = singular(m[2]);
      if (unit === 'serving') {
        if (facts.servings_per_container) stats.count++;
        if (facts.servings_per_container && n !== 1 && n !== facts.servings_per_container) add(u, m.index, m.index + m[0].length, 'count', 'context_mismatch_count', `${n} servings`, 'servings per container', String(facts.servings_per_container));
        continue;
      }
      if (!serving.unit || unit !== serving.unit || !serving.count) continue;
      stats.count++;
      const ok = new Set([1, serving.count, facts.servings_per_container ? serving.count * facts.servings_per_container : null].filter(Boolean));
      if (!ok.has(n)) add(u, m.index, m.index + m[0].length, 'count', 'context_mismatch_count', `${n} ${m[2]}`, facts.servings_per_container ? 'serving size and count per container' : 'serving size',
        facts.servings_per_container ? `${serving.count} per serving, ${serving.count * facts.servings_per_container} per container` : facts.serving_size);
    }

    // Minimum age: "16 and over", "18+", "ages 14 and up", "under 18", "over the age of 21".
    if (facts.target_age_min != null) {
      const AGE = [
        /\b(\d{1,2})\s?(?:\+(?!\s*(?:mg|g|%))|and (?:over|up|older)|or (?:older|over)|years? (?:of age )?(?:and|or) (?:older|over|up))/gi,
        /\b(?:ages?|aged)\s(\d{1,2})\b(?!\s*(?:–|-|to)\s*\d)/gi,
        /\bover the age of (\d{1,2})\b/gi,
        /\b(?:children|kids|anyone|people|those|teens|teenagers|minors)\s(?:under|younger than|below)\s(?:the age of\s)?(\d{1,2})\b/gi,
      ];
      for (const re of AGE) for (const m of t.matchAll(re)) {
        if (/[$€£]$/.test(t.slice(0, m.index).trimEnd())) continue;
        const n = Number(m[1]);
        stats.age++;
        if (n !== facts.target_age_min) {
          // Quote from the audience word before the number when there is one ("teens 14 and up").
          const lead = /\b(?:for\s+)?(?:teens?|teenagers|adults|children|kids|anyone|people|those|athletes|students)\s+$/i.exec(t.slice(Math.max(0, m.index - 30), m.index));
          add(u, lead ? m.index - lead[0].length : m.index, m.index + m[0].length, 'age', 'context_mismatch_age', `age ${n}`, 'minimum age', `${facts.target_age_min} and over`);
        }
      }
    }

    // Prices and discounts (only when the product facts list them).
    if (prices.length) for (const m of t.matchAll(/\$\s?(\d{1,3}(?:,\d{3})+(?:\.\d{2})?|\d+(?:\.\d{2})?)(?!\d|\.\d)/g)) {
      const v = Number(m[1].replace(/,/g, ''));
      stats.price++;
      if (!priceOk.has(v.toFixed(2))) add(u, m.index, m.index + m[0].length, 'price', 'context_mismatch_price', money(v), 'prices', (facts.prices || []).map((p) => `${money(p.amount)} ${p.label.toLowerCase()}`).join('; '));
    }
    if (discounts.size) for (const m of t.matchAll(/\b(\d{1,2}(?:\.\d+)?)\s?%\s?(?:off|discount|savings?)\b|\bsave\s(\d{1,2}(?:\.\d+)?)\s?%/gi)) {
      const v = Number(m[1] || m[2]);
      stats.price++;
      if (!discounts.has(v)) add(u, m.index, m.index + m[0].length, 'price', 'context_mismatch_price', `${v}% off`, 'discounts', [...discounts].map((d) => `${d}%`).join(', '));
    }
  }
  for (const m of labelPass(doc, facts, stats)) if (!out.some((x) => x.offset < m.offset + m.quote.length && m.offset < x.offset + x.quote.length)) out.push(m);
  out.sort((a, b) => a.offset - b.offset).forEach((m, i) => { m.id = `C${i + 1}`; });
  return out;
}
