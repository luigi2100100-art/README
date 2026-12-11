// Step 10: memory. Each client choice is stored as a client rule (SPEC section 8), per company.
// Nothing is ever deleted: an undo marks the choice as undone, with who and when, so the history stays.
// Plain JSON file storage until the web app brings a database. Code only, no model calls.
import fs from 'node:fs';
import path from 'node:path';
import { norm } from '../detect/detect.js';

export const DEFAULT_CHOICES_STORE = 'data/client-rules.json';
export const TYPES = ['claim', 'banned_word', 'always_keep', 'risk_preference', 'channel_preference'];
export const DECISIONS = ['keep', 'keep_once', 'delete', 'soften', 'replace', 'correct_page', 'update_facts', 'other'];
export const EXPIRY_DAYS = 365;
const key = (company) => String(company || '').trim().toLowerCase();

export class MemoryError extends Error {}

function read(store) {
  if (!fs.existsSync(store)) return { companies: {} };
  const data = JSON.parse(fs.readFileSync(store, 'utf8'));
  if (!data || typeof data.companies !== 'object') throw new MemoryError(`${store} is not a client-choices store`);
  return data;
}
function write(store, data) {
  fs.mkdirSync(path.dirname(store), { recursive: true });
  fs.writeFileSync(store, JSON.stringify(data, null, 1) + '\n');
}

/** The decision a card option stands for. */
export function decisionOf(label) {
  if (/^Keep as is$/i.test(label)) return 'keep';
  if (/^Keep the claim once/i.test(label)) return 'keep_once';
  if (/^Use your approved wording/i.test(label)) return 'replace';
  if (/structure\/function|^Replace|^Soften|reword/i.test(label)) return 'soften';
  if (/^(Delete|Remove|Drop)/i.test(label)) return 'delete';
  if (/^Correct the page/i.test(label)) return 'correct_page';
  if (/update the product facts/i.test(label)) return 'update_facts';
  return 'other';
}

/**
 * Store one choice for one company. Required: claim (for type "claim"), decision, date, who.
 * A newer choice on the same claim and rules replaces the older one (the older one is marked "replaced").
 */
export function recordChoice(store, company, choice) {
  if (!key(company)) throw new MemoryError('a company name is needed');
  const c = { type: 'claim', rule_ids: [], approved_wording: null, ...choice };
  if (!TYPES.includes(c.type)) throw new MemoryError(`unknown type "${c.type}"`);
  if (!DECISIONS.includes(c.decision)) throw new MemoryError(`unknown decision "${c.decision}"`);
  if (!c.who || !String(c.who).trim()) throw new MemoryError('who made the choice is needed');
  if (!c.date || Number.isNaN(new Date(c.date).getTime())) throw new MemoryError('a valid date is needed');
  if (c.type === 'claim' && !String(c.claim || '').trim()) throw new MemoryError('the claim wording is needed');
  if (c.decision === 'replace' && !String(c.approved_wording || '').trim()) throw new MemoryError('a "replace" choice needs the approved wording');
  const data = read(store);
  const entry = data.companies[key(company)] ||= { company: String(company).trim(), choices: [] };
  const n = entry.choices.length + 1;
  const rec = {
    id: `R${String(n).padStart(3, '0')}`, company: entry.company, type: c.type,
    claim: c.claim ?? null, claim_norm: c.claim ? norm(c.claim) : null, rule_ids: [...new Set(c.rule_ids)].sort(),
    decision: c.decision, option_label: c.option_label ?? null, approved_wording: c.approved_wording ?? null,
    date: c.date, who: String(c.who).trim(), source: c.source ?? null,
    status: 'active', history: [{ event: 'recorded', date: c.date, who: String(c.who).trim() }],
  };
  for (const old of entry.choices) {
    if (old.status === 'active' && old.type === rec.type && old.claim_norm === rec.claim_norm && sameRules(old.rule_ids, rec.rule_ids)) {
      old.status = 'replaced';
      old.history.push({ event: `replaced by ${rec.id}`, date: c.date, who: rec.who });
    }
  }
  entry.choices.push(rec);
  write(store, data);
  return { ...rec };
}
const sameRules = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

/** One company's choices (never another company's). */
export function listChoices(store, company) {
  if (!key(company)) return [];
  return (read(store).companies[key(company)]?.choices || []).map((c) => structuredClone(c));
}

/** Undo a choice: it stops applying at once. The record stays, marked undone with who and when. */
export function undoChoice(store, company, id, { who, date = new Date().toISOString() } = {}) {
  if (!who) throw new MemoryError('who is undoing the choice is needed');
  const data = read(store);
  const c = data.companies[key(company)]?.choices.find((x) => x.id === id);
  if (!c) throw new MemoryError(`no choice ${id} for ${company}`);
  if (c.status !== 'active') throw new MemoryError(`choice ${id} is already ${c.status}`);
  c.status = 'undone';
  c.history.push({ event: 'undone', date, who });
  write(store, data);
  return structuredClone(c);
}

/**
 * Whether a stored choice still applies (SPEC section 8): it must be active, at most 12 months old,
 * and none of its rules reviewed after it was made. Otherwise it is asked again, with the reason.
 */
export function choiceStatus(choice, { at, rb }) {
  if (choice.status && choice.status !== 'active') return { applies: false, status: choice.status };
  const date = String(choice.date).slice(0, 10);
  const ageDays = (new Date(at) - new Date(choice.date)) / 86400000;
  if (ageDays > EXPIRY_DAYS) return { applies: false, status: 'expired', date };
  const reviewed = (choice.rule_ids || []).map((id) => rb.ruleById[id]?.last_reviewed).filter(Boolean).sort().reverse().find((d) => d > date);
  if (reviewed) return { applies: false, status: 'rule_reviewed', reviewed, date };
  return { applies: true, status: 'valid', date };
}

/**
 * The stored choice for an issue: same company, same wording (normalised), and a rule in common.
 * Accepts store records and the older remembered-choices list ({claim, rule_ids, decision, date, who}).
 */
export function findChoice(choices, issue, { company = null } = {}) {
  const q = norm(issue.quote || '');
  if (!q) return null;
  const matches = choices.filter((c) => (c.type || 'claim') === 'claim' && (!c.company || !company || key(c.company) === key(company))
    && (c.claim_norm || norm(c.claim || '')) === q && (c.rule_ids || []).some((id) => issue.citation_ids.includes(id))
    && (!c.status || c.status === 'active' || c.status === 'undone'));
  // The newest active one wins; an undone choice is reported only when nothing active matches.
  const active = matches.filter((c) => !c.status || c.status === 'active').sort((a, b) => String(b.date).localeCompare(String(a.date)));
  return active[0] || null;
}

/** Phrases the client always keeps (type "always_keep"): they join the protected text. */
export function alwaysKeep(choices) {
  return choices.filter((c) => c.type === 'always_keep' && c.status === 'active' && c.claim).map((c) => c.claim);
}
