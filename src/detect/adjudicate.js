// Stage 4 adjudication (owner design, 2026-12-11). The check model (Stage 3)
// proposes candidate findings. For each candidate, shown or "worth a look", one
// call to the adjudication model sees the sentence, the lines around it and the
// candidate rule text, and confirms it, rejects it, or moves it to another rule
// from a short offered list. It must quote evidence; code checks that the quote is
// in the document lines it was shown and that the verdict and rule id agree.
// Failing output is retried up to 2 times with the error; then the candidate is
// left exactly as the check model proposed it and logged as Needs decision.
// Model confidence only orders what is shown first: it never hides a high-severity
// finding and never approves a fix. The verdict decides the state.
import { retrieveRules } from '../rulebook.js';
import { norm, elementOf } from './detect.js';
import { ADJ_SYSTEM, adjUser, adjSchema } from './prompts.js';
import { applySeverity } from './severity.js';
import { joinSameClaim, undoJoins } from './repetition.js';

export const CONTEXT_BEFORE = 3;
export const CONTEXT_AFTER = 3;
const ALTERNATIVES = 5;
const RETRIES = 2;

/** Candidates: findings with a line, grouped by rule and sentence (one call per group). */
export function candidateGroups(result) {
  const groups = new Map();
  for (const f of result.findings) {
    if (f.document_level || f.model === 'code' || !f.unit_ids?.length) continue;
    const key = `${f.citation_id}|${f.unit_ids.join('+')}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(f);
  }
  // The representative is the most confident finding (longest quote on ties).
  // Related lines (the other lines a finding depends on) are pooled across the group.
  return [...groups.values()].map((fs) => {
    const best = [...fs].sort((a, b) => b.confidence - a.confidence || b.evidence_quote.length - a.evidence_quote.length)[0];
    const related = [...new Set(fs.flatMap((f) => f.related_unit_ids || []))].filter((id) => !best.unit_ids.includes(id));
    const lead = { ...best };
    if (related.length) lead.related_unit_ids = related; else delete lead.related_unit_ids;
    return { findings: fs, lead };
  });
}

const ruleText = (rb, id) => {
  const r = rb.ruleById[id];
  if (r) return [`${r.id}: ${r.title}`, `  Rule: ${r.rule_summary}`, `  Violating: ${r.violating_examples.join(' | ')}`, `  Compliant: ${r.compliant_examples.join(' | ')}`, `  Fix patterns: ${r.fix_patterns.join(' | ')}`].join('\n');
  const p = rb.patterns.find((x) => x.id === id);
  return [`${p.id}: ${p.name}`, `  Pattern: ${p.description}`, `  Examples: ${p.examples.map((x) => x.text).join(' | ')}`, `  Usual fix: ${p.usual_fix}`].join('\n');
};
const shortText = (rb, id) => { const r = rb.ruleById[id]; return r ? `${r.id}: ${r.title}. ${r.rule_summary}` : (() => { const p = rb.patterns.find((x) => x.id === id); return `${p.id}: ${p.name}. ${p.description}`; })(); };

/** Other rules the adjudicator may move the finding to: same channel, retrieved by the sentence text and the candidate's category. */
export function alternativesFor(rb, lead, sentenceText, channel) {
  const rec = rb.ruleById[lead.citation_id] || rb.patterns.find((p) => p.id === lead.citation_id);
  const related = (rec.related_rules || []).filter((id) => rb.ruleById[id]?.applies_to.includes(channel));
  const pool = retrieveRules(rb, { channel, categories: [lead.category], text: sentenceText, limit: ALTERNATIVES + 3 })
    .filter((r) => !r.required_text && r.id !== lead.citation_id).map((r) => r.id);
  return [...new Set([...related, ...pool])].filter((id) => id !== lead.citation_id).slice(0, ALTERNATIVES);
}

/** The lines shown to the adjudicator: the flagged sentence(s) marked, plus neighbours and any related line. */
export function contextLines(doc, lead) {
  const units = doc.units.filter((u) => u.isCopy !== false && u.text.trim());
  const idx = units.map((u, i) => (lead.unit_ids.includes(u.id) ? i : -1)).filter((i) => i >= 0);
  if (!idx.length) return null;
  const from = Math.max(0, Math.min(...idx) - CONTEXT_BEFORE);
  const to = Math.min(units.length - 1, Math.max(...idx) + CONTEXT_AFTER);
  const picked = new Set();
  for (let i = from; i <= to; i++) picked.add(units[i].id);
  for (const id of lead.related_unit_ids || []) picked.add(id);
  const related = new Set(lead.related_unit_ids || []);
  return units.map((u, pos) => ({ u, pos })).filter(({ u }) => picked.has(u.id)).map(({ u, pos }) => ({
    unit: u, pos, flagged: lead.unit_ids.includes(u.id), related: related.has(u.id) && !lead.unit_ids.includes(u.id), element: elementOf(doc, u),
    section: (u.section || '').slice(0, 80), text: u.text.replace(/\s+/g, ' ').trim(),
  }));
}

/** Build the request for one candidate group (also used by the cost estimate). */
export function adjudicationRequest(doc, rb, group, channel) {
  const lines = contextLines(doc, group.lead);
  if (!lines) return null;
  const sentence = lines.filter((l) => l.flagged).map((l) => l.text).join(' ');
  const alts = alternativesFor(rb, group.lead, sentence, channel);
  return {
    lines, alts,
    req: {
      system: ADJ_SYSTEM,
      user: adjUser({ candidate: ruleText(rb, group.lead.citation_id), candidateId: group.lead.citation_id, proposedQuote: group.lead.evidence_quote,
        alternatives: alts.map((id) => shortText(rb, id)), lines }),
      schema: adjSchema(group.lead.citation_id, alts),
    },
  };
}

/** Code check of one adjudication answer. Returns an error message, or null when it passes. */
export function verifyAnswer(a, { candidateId, alts, lines }) {
  if (a.verdict === 'confirm' && a.rule_id !== candidateId) return `verdict "confirm" needs rule_id ${candidateId}`;
  if (a.verdict === 'reject' && a.rule_id !== candidateId) return `verdict "reject" needs rule_id ${candidateId}`;
  if (a.verdict === 'change' && (a.rule_id === candidateId || !alts.includes(a.rule_id))) return `verdict "change" needs one of: ${alts.join(', ') || '(none offered)'}`;
  const q = norm(a.evidence_quote);
  if (q.length < 2) return 'evidence_quote is empty';
  // Confirm and change must quote the flagged sentence (or a related line); reject may quote any line shown.
  const pool = a.verdict === 'reject' ? lines : lines.filter((l) => l.flagged || l.related);
  if (!pool.some((l) => norm(l.text).includes(q))) {
    return a.verdict === 'reject' ? 'evidence_quote is not word for word from the lines shown' : 'evidence_quote is not word for word from the flagged sentence';
  }
  return null;
}

/** Adjudicate every candidate of one document, in place. Returns a summary. */
export async function adjudicateDocument(doc, result, { llm, rb, channel, product = null }) {
  const summary = { candidates: 0, confirmed: 0, rejected: 0, changed: 0, unverified: 0, calls_failed: 0 };
  for (const group of candidateGroups(result)) {
    const built = adjudicationRequest(doc, rb, group, channel);
    if (!built) continue;
    summary.candidates++;
    const ctx = { candidateId: group.lead.citation_id, alts: built.alts, lines: built.lines };
    let answer = null, lastError = '', model = null;
    for (let attempt = 0; attempt <= RETRIES && !answer; attempt++) {
      const user = attempt === 0 ? built.req.user : `${built.req.user}\n\nYour previous answer failed our check: ${lastError}. Answer again.`;
      const r = await llm.call('adjudicate', { ...built.req, user, cacheTag: attempt ? `adj-retry-${attempt}` : '' });
      if (!r.ok) { lastError = r.reason; summary.calls_failed++; break; }
      model = r.model;
      const err = verifyAnswer(r.data, ctx);
      if (err) lastError = err; else answer = r.data;
    }
    if (!answer) {
      summary.unverified++;
      for (const f of group.findings) f.adjudication = { verdict: 'unverified', reason: lastError };
      result.needsDecision.push({ pass: 4, reason: `adjudication not verified: ${lastError}`, unit_ids: group.lead.unit_ids, citation_id: group.lead.citation_id });
      continue;
    }
    const from = group.lead.citation_id;
    for (const f of group.findings) {
      f.adjudication = { verdict: answer.verdict, from_state: f.state, from_rule: from, rule_id: answer.rule_id, evidence_quote: answer.evidence_quote, why: answer.why, confidence: answer.confidence, model };
      if (answer.verdict === 'change') {
        const rec = rb.ruleById[answer.rule_id];
        Object.assign(f, { citation_id: rec.id, kind: 'rule', category: rec.category, severity: rec.severity });
      }
    }
    summary[{ confirm: 'confirmed', reject: 'rejected', change: 'changed' }[answer.verdict]]++;
  }
  restate(doc, result, rb, { product });
  result.adjudication = summary;
  return summary;
}

/** Health-claim rules: a medium finding the second check rejects stays visible as "worth a look" (owner decision 2026-12-11). */
export const isHealthClaimRule = (id) => /^FTC-SUB-|^FDA-SF-/.test(id) || id === 'PAT-05';

/** State after a reject: high severity, or medium on a health-claim rule, goes to "worth a look"; other medium and low are set aside. */
export function stateAfterReject(f) {
  return f.severity === 'high' || (f.severity === 'medium' && isHealthClaimRule(f.citation_id)) ? 'worth_a_look' : 'set_aside';
}

/**
 * Severity and state from the current rules, applied to fresh or saved results (in place, no model calls):
 * severity by claim (src/detect/severity.js), then the state follows the second check's verdict.
 * Findings with no verified verdict keep their state.
 */
export function restate(doc, result, rb, { product = null } = {}) {
  // Earlier same-claim joins are undone first and made again from the current states (code only).
  undoJoins(result);
  applySeverity(doc, result, rb, { product });
  for (const f of result.findings) {
    const v = f.adjudication?.verdict;
    if (v === 'reject') f.state = stateAfterReject(f);
    else if (v === 'confirm' || v === 'change') f.state = 'shown'; // Confidence only orders what is shown first.
    // Source check (src/detect/source-check.js): a verified "says more than your source" raises the finding; it never lowers one.
    if (f.source_check?.raise) f.state = 'shown';
  }
  // A change can put two findings with the same rule on the same sentence: keep one.
  const seen = new Set();
  result.findings = result.findings.filter((f) => {
    if (f.state !== 'shown' || !f.adjudication) return true;
    const k = `${f.citation_id}|${f.offset}`;
    if (seen.has(k)) return false;
    seen.add(k); return true;
  });
  joinSameClaim(doc, result);
  // Display order: shown first, then worth a look, then set aside; within each, high severity first, then confidence.
  const stateRank = { shown: 0, worth_a_look: 1, set_aside: 2 };
  const sevRank = { high: 0, medium: 1, low: 2 };
  const conf = (f) => f.adjudication?.confidence ?? f.confidence ?? 0;
  result.findings.sort((a, b) => (stateRank[a.state] ?? 3) - (stateRank[b.state] ?? 3) || (sevRank[a.severity] ?? 3) - (sevRank[b.severity] ?? 3) || conf(b) - conf(a));
  return result;
}
