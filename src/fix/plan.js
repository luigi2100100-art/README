// Stage 5 fix planning, code only (no model calls). Every issue gets one state:
// "fixed" (an auto-applied edit of an allowed type), "needs_decision" (2-3
// options, one recommended, each with its risk) or "left_untouched".
//
// The closed list of auto-fix edit types (VERIFICATION.md, owner decision 2026-12-04):
//   D1 delete one whole sentence, D2 delete one separable phrase,
//   I1 insert the required FDA statement as a new last paragraph (FDA-DISC-01).
// H1 (soften a claim) is NOT an auto-fix until the Claim Sheet exists (step 8):
// softening is Needs decision with the rewrite as the recommended option.
// The model's confidence is shown as a signal only; the structural gates decide.
import { elementOf, NAME_LIKE, norm } from '../detect/detect.js';
import { protectedSpans } from '../verify.js';

/** Rules whose only fix is a deletion: D1 / D2 may be auto-applied. */
export const DELETE_ONLY = new Set(['FDA-DIS-05', 'FTC-SAFE-01', 'FTC-FDA-01', 'META-HW-02']);
/** Rules whose fix is delete OR soften: always Needs decision, soften recommended. */
export const SOFTEN = new Set(['FDA-DIS-01', 'FDA-DIS-06']);
/** The required-statement rule: I1. */
export const INSERT_REQUIRED = new Set(['FDA-DISC-01']);
export const AUTO_CHANNELS = new Set(['landing_page', 'email', 'blog']);
export const OPENING_LINES = 4;
export const CORE_REPEATS = 3;
// A next sentence starting with one of these leans on the sentence before it.
export const LEANS_BACK = /^(this|that|these|those|it|its|it's|they|them|their|such|however|also|but|and|or|so|thus|therefore|plus|still|yet|instead|because|then|which|both|either|another|otherwise|meanwhile|likewise|similarly|in fact|as a result|for this reason|even so)\b/i;
const FORBIDDEN = /\b(compliant|approved|safe to publish)\b/gi;

/** Our own text must never contain the forbidden words; rule wording that does is reworded. */
export function clean(text) {
  return String(text).replace(/'?FDA approved'?/gi, 'the FDA-approval wording').replace(FORBIDDEN, (w) => ({ compliant: 'in line with the rules', approved: 'cleared', 'safe to publish': 'ready' }[w.toLowerCase()] || ''));
}

const words = (s) => (String(s).match(/[A-Za-z0-9][A-Za-z0-9'’-]*/g) || []);

/**
 * Plan fixes for one document.
 * @returns {{ issues: object[], edits: object[], summary: object }}
 */
export function planFixes(doc, detection, { rb, product = null, channel = 'landing_page', requiredTexts = [], extraProtected = [], mismatches = [] } = {}) {
  // Sentences with a context mismatch (step 8): never changed automatically, whatever else is found on them.
  const mismatchUnits = new Map(mismatches.map((m) => [m.unit_id, m]));
  const ruleOf = (id) => rb.ruleById[id] || rb.patterns.find((p) => p.id === id) || null;
  const appetite = product?.risk_appetite || 'conservative';
  const spans = protectedSpans(doc, { product, requiredTexts, extra: extraProtected });
  const blockStart = {};
  let at = 0;
  for (const b of doc.blocks) { blockStart[b.id] = at; at += b.text.length + 1; }
  const units = [...doc.units].sort((a, b) => a.offset - b.offset);
  const unitIndex = new Map(units.map((u, i) => [u.id, i]));
  const copyUnits = units.filter((u) => u.isCopy !== false);
  const opening = new Set(copyUnits.slice(0, OPENING_LINES).map((u) => u.id));
  const spanCanon = (s) => [blockStart[s.blockId] + s.start, blockStart[s.blockId] + s.end];

  const shown = detection.findings.filter((f) => f.state === 'shown');
  const worthALook = detection.findings.filter((f) => f.state === 'worth_a_look');
  // One issue per sentence: findings on the same unit are merged; document-level findings stay separate.
  const groups = new Map();
  for (const f of shown) {
    const key = f.document_level ? `doc:${f.citation_id}` : `unit:${(f.unit_ids || [])[0]}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(f);
  }

  const issues = [];
  const edits = [];
  let n = 0;
  for (const [key, fs] of groups) {
    const ids = [...new Set(fs.map((f) => f.citation_id))];
    const lead = fs[0];
    const issue = {
      id: `I${String(issues.length + 1).padStart(3, '0')}`,
      finding_ids: fs.map((f) => f.id), citation_ids: ids,
      category: lead.category, severity: fs.some((f) => f.severity === 'high') ? 'high' : lead.severity,
      location: lead.document_level ? 'whole document' : lead.location,
      quote: lead.evidence_quote, confidence: Math.max(...fs.map((f) => f.confidence ?? 0)),
      state: 'needs_decision', reasons: [], options: [],
    };
    issues.push(issue);
    const keep = () => ({ label: 'Keep as is', recommended: false, risk: clean(`The ${ids.join(' / ')} issue stays on the page (${issue.severity} severity).`) });
    const fromPatterns = () => {
      const opts = [];
      for (const id of ids) {
        const r = ruleOf(id);
        for (const fp of r?.fix_patterns || (r?.usual_fix ? [r.usual_fix] : [])) if (opts.length < 2) opts.push({ label: clean(fp), recommended: opts.length === 0, risk: 'Changes the wording; check that the point you want to make survives.' });
      }
      return opts.concat(keep());
    };

    // Document-level findings (missing FDA statement, whole-document patterns).
    if (key.startsWith('doc:')) {
      if (!ids.every((id) => INSERT_REQUIRED.has(id))) {
        issue.reasons.push('a whole-document issue has no single line to edit');
        issue.options = fromPatterns();
        continue;
      }
      // I1: add the required statement, word for word from the rulebook, as a new last paragraph.
      // Singular or plural wording: plural when the document makes two or more structure/function claims.
      const variants = ids.flatMap((id) => rb.ruleById[id]?.required_text || []);
      const sf = (detection.claims || []).filter((c) => c.claim_type === 'structure_function').length;
      const text = variants.find((v) => (sf >= 2 ? /^These statements/ : /^This statement/).test(v)) || variants[0];
      const anchor = [...doc.blocks].reverse().find((b) => b.rawEnd !== undefined && b.kind === 'p' && b.text.trim());
      const nearCopy = text && text.split(/(?<=\.)\s+/).some((sent) => norm(doc.canonicalText).includes(norm(sent).slice(0, 40)));
      if (!AUTO_CHANNELS.has(channel)) issue.reasons.push(`channel ${channel}: where the statement goes is a decision on this channel`);
      if (!text) issue.reasons.push('the rulebook has no required text for this rule');
      if (!anchor) issue.reasons.push('this file has no plain paragraph to add the statement after');
      if (nearCopy) issue.reasons.push('part of the statement is already there in other wording; replacing it is a decision');
      const insertOption = { label: 'Add the FDA statement word for word as the last paragraph', recommended: true, risk: 'None to the claims; the statement must also be linked by an asterisk to each claim if your page layout calls for it.' };
      if (issue.reasons.length) { issue.options = [insertOption, { label: 'Add it next to the claims, linked by an asterisk', recommended: false, risk: 'Needs layout work.' }, keep()]; continue; }
      const edit = { id: `E${++n}`, kind: 'new_paragraph', afterBlockId: anchor.id, before: '', after: text, finding_id: lead.id, issue_id: issue.id, edit_type: 'I1' };
      edits.push(edit);
      Object.assign(issue, { state: 'fixed', edit_type: 'I1', edit_id: edit.id, preview: { before: anchor.text, after: `${anchor.text}\n\n${text}` } });
      continue;
    }

    const unit = doc.units.find((u) => u.id === lead.unit_ids[0]);
    const block = doc.blockById[unit.blockId];
    if (mismatchUnits.has(unit.id)) issue.reasons.push(`the sentence states a product fact that does not match the product facts ("${mismatchUnits.get(unit.id).quote}"); it is never changed automatically`);
    const qspans = fs.filter((f) => f.offset != null).map((f) => [f.offset, f.offset + f.length]);
    // C. A violation inside a protected span always goes to Needs decision, before any edit is tried.
    // The violation is the most precise quote among the merged findings (the shortest one);
    // a longer quote of the whole sentence may include a name without the name being the problem.
    const precise = fs.filter((f) => f.offset != null).sort((a, b) => a.length - b.length)[0];
    // A plain number (not a product fact) is not a reason by itself: a deletion may remove it (logged), a rewrite must keep it.
    const hit = precise && spans.find((s) => { const [a, b] = spanCanon(s); return s.kind !== 'number' && precise.offset < b && precise.offset + precise.length > a; });
    if (hit && hit.kind === 'required statement') {
      // Legal text the company must keep (SPEC Stage 5 "Left untouched"); the claim it sits next to is its own issue.
      issue.state = 'left_untouched';
      issue.on_required_statement = true;
      issue.reasons.push('this is the required FDA statement; the tool never changes it. Any claim it is attached to is reviewed as its own issue');
      issue.options = [];
      continue;
    }
    if (hit) {
      issue.reasons.push(`the problem is inside a protected ${hit.kind} ("${hit.text}"); the tool does not change protected text`);
      issue.protected = { kind: hit.kind, text: hit.text };
      issue.options = protectedOptions(hit, ids, ruleOf, keep);
      continue;
    }

    // Rule gate: the closed list. A pattern follows the rule when it names (related_rules) a rule
    // that is itself found on this sentence and is on the list (owner decision 2026-12-04).
    // A pattern naming a different rule still makes the issue a decision.
    const ruleIds = ids.filter((id) => rb.ruleById[id]);
    const follows = (id) => { const pat = rb.patterns.find((x) => x.id === id); return Boolean(pat && pat.related_rules.some((r) => ruleIds.includes(r) && (DELETE_ONLY.has(r) || SOFTEN.has(r)))); };
    const governing = ids.filter((id) => !follows(id));
    issue.patterns_following = ids.filter(follows);
    const allDelete = governing.every((id) => DELETE_ONLY.has(id));
    const soften = governing.some((id) => SOFTEN.has(id)) && governing.every((id) => SOFTEN.has(id) || DELETE_ONLY.has(id));
    if (!allDelete && !soften) {
      const not = governing.filter((id) => !DELETE_ONLY.has(id) && !SOFTEN.has(id));
      issue.reasons.push(`${not.join(', ')} ${not.length > 1 ? 'are' : 'is'} not on the auto-fix list`);
      issue.options = fromPatterns();
      continue;
    }

    // Structural gates.
    if (!AUTO_CHANNELS.has(channel)) issue.reasons.push(`channel ${channel}: auto-fix waits for the social and ad channel work`);
    const element = elementOf(doc, unit);
    if (NAME_LIKE.has(element)) issue.reasons.push(`the line is a ${element}; it carries the core message`);
    else if (opening.has(unit.id)) issue.reasons.push(`the line is one of the first ${OPENING_LINES} lines; it carries the core message`);
    const repeats = Math.max(...fs.map((f) => countOf(norm(doc.canonicalText), norm(f.evidence_quote))));
    if (repeats >= CORE_REPEATS) issue.reasons.push(`the claim appears ${repeats} times; it is a core claim`);
    if (qspans.some(([x, y]) => x < unit.offset || y > unit.offset + unit.text.length)) issue.reasons.push('the problem runs over more than one sentence');

    const del = deletionFor(doc, unit, block, fs, units, unitIndex);
    if (del.reason) issue.reasons.push(del.reason);
    if (del.edit) {
      // Plain numbers inside the deleted violation may go (logged); product facts and other protected spans may not.
      const p = spans.find((s) => s.kind !== 'number' && s.blockId === block.id && s.start < del.edit.end && s.end > del.edit.start);
      if (p) issue.reasons.push(`the deletion would remove protected ${p.kind} "${p.text}"`);
    }

    const deleteOption = del.edit ? { label: del.type === 'D1' ? 'Delete the sentence' : 'Delete the phrase', recommended: false, risk: 'Removes the claim from the page.', preview: previewOf(block, del.edit) } : null;
    if (soften) {
      issue.reasons.unshift('softening a claim needs the Claim Sheet (step 8); until then it is a decision');
      issue.options = [
        { label: 'Soften to a structure/function statement your evidence supports', recommended: true, risk: 'Keeps the point in milder wording; the wording must match your evidence.', rewrite: null, rewrite_status: 'the rewrite is written in the model part of step 6 (not built yet)', examples: ids.flatMap((id) => (ruleOf(id)?.compliant_examples || []).slice(0, 2)).map(clean) },
        deleteOption || { label: 'Delete the claim', recommended: false, risk: 'Removes the claim; the sentence needs rewording around it.' },
        keep(),
      ];
      continue;
    }
    if (issue.reasons.length || !del.edit) {
      issue.options = [deleteOption ? { ...deleteOption, recommended: true } : { label: 'Delete the claim and reword the sentence', recommended: true, risk: 'Removes the claim; the sentence needs rewording around it.' }, ...fromPatterns().filter((o) => o.label !== 'Keep as is').slice(0, 1), keep()];
      continue;
    }
    const edit = { id: `E${++n}`, blockId: block.id, start: del.edit.start, end: del.edit.end, before: block.text.slice(del.edit.start, del.edit.end), after: '', finding_id: lead.id, issue_id: issue.id, edit_type: del.type, deletes_violation: true };
    edits.push(edit);
    issue.state = 'fixed';
    issue.edit_type = del.type;
    issue.edit_id = edit.id;
    issue.preview = previewOf(block, del.edit);
  }
  const summary = {
    issues: issues.length,
    fixed: issues.filter((i) => i.state === 'fixed').length,
    needs_decision: issues.filter((i) => i.state === 'needs_decision').length,
    left_untouched: issues.filter((i) => i.state === 'left_untouched').length,
    worth_a_look: worthALook.length,
  };
  return { issues, edits, summary };
}

/**
 * A phrase that can be cut cleanly: it follows a comma, semicolon or dash (optionally "and"/"or") and is followed by
 * the end of the sentence or more punctuation, and at least 3 words remain. Returns { start, end } within the sentence, or null.
 */
export function separablePhrase(sentence, qs, qe) {
  const before = sentence.slice(0, qs);
  const after = sentence.slice(qe);
  const sep = before.match(/(\s*(?:,|;|\s[—–-])\s*(?:and |or )?)$/);
  if (!sep || !/^\s*([.!?,;]|$)/.test(after)) return null;
  if (words(sentence.slice(0, qs - sep[1].length) + after).length < 3) return null;
  return { start: qs - sep[1].length, end: qe };
}

/** D1 (whole sentence) or D2 (separable phrase), with the owner's guards. */
function deletionFor(doc, unit, block, fs, units, unitIndex) {
  const sentence = unit.text;
  const sw = words(sentence).length;
  const inUnit = fs.filter((f) => f.offset != null && f.offset >= unit.offset && f.offset + f.length <= unit.offset + sentence.length);
  const next = units[unitIndex.get(unit.id) + 1];
  const nextText = next ? next.text.replace(/^[\s\-–—•*"“'‘(]+/, '') : '';
  const leans = next && LEANS_BACK.test(nextText) ? `the next sentence starts with "${nextText.split(/\s+/)[0]}" and leans on this one` : null;
  // D1: a finding quotes (nearly) the whole sentence.
  const whole = inUnit.some((f) => words(f.evidence_quote).length >= Math.ceil(0.9 * sw));
  if (whole) {
    let start = unit.start + (sentence.length - sentence.trimStart().length);
    let end = unit.start + sentence.trimEnd().length;
    const rest = (block.text.slice(0, start) + block.text.slice(end)).replace(/^[\s\-–—•*]+|\s+$/g, '');
    if (!rest) return { reason: 'deleting the sentence would leave the paragraph empty' };
    if (/\?["”’)]?$/.test(rest) && !/[.!]["”’)]?\s/.test(rest)) return { reason: 'deleting the sentence would leave only a question with its answer removed' };
    const place = structuralPlace(doc, block, unit);
    if (place) return { reason: `the deletion would be inside ${place}; removing text there can break the structure, so it is a decision` };
    if (leans) return { reason: leans };
    if (/\s/.test(block.text[end] || '')) { while (/\s/.test(block.text[end] || '')) end++; } else { while (start > 0 && /\s/.test(block.text[start - 1])) start--; }
    return { type: 'D1', edit: { start, end } };
  }
  // D2: the quoted phrase is a separable clause or list element.
  const place = structuralPlace(doc, block, unit);
  for (const f of inUnit) {
    const cut = separablePhrase(sentence, f.offset - unit.offset, f.offset - unit.offset + f.length);
    if (!cut) continue;
    if (place) return { reason: `the deletion would be inside ${place}; removing text there can break the structure, so it is a decision` };
    if (leans) return { reason: leans };
    return { type: 'D2', edit: { start: unit.start + cut.start, end: unit.start + cut.end } };
  }
  return { reason: 'a deletion would leave a broken sentence; it needs a rewrite' };
}

const QUESTION_END = /\?["”’)]?\s*$/;
/**
 * Owner guard (2026-12-04): no automatic deletion inside an FAQ answer, a list item or a table cell.
 * An FAQ answer is a paragraph under a heading that is a question or an FAQ section, right after a
 * question line, or a paragraph that opens with a question before this sentence.
 */
export function structuralPlace(doc, block, unit) {
  if (block.kind === 'li') return 'a list item';
  if (block.kind === 'cell') return 'a table cell';
  if (QUESTION_END.test(block.section || '') || /\b(FAQ|FAQs|frequently asked|questions)\b/i.test(block.section || '')) return 'an FAQ answer';
  const i = doc.blocks.indexOf(block);
  const prev = doc.blocks.slice(0, i).reverse().find((b) => b.part === block.part && b.text.trim());
  if (prev && QUESTION_END.test(prev.text)) return 'an FAQ answer';
  const first = doc.units.filter((u) => u.blockId === block.id).sort((a, b) => a.start - b.start)[0];
  if (first && first.id !== unit.id && QUESTION_END.test(first.text)) return 'an FAQ answer';
  return null;
}

function protectedOptions(hit, ids, ruleOf, keep) {
  const base = [];
  if (hit.kind === 'product name' || hit.kind === 'brand name') {
    base.push({ label: 'Rename the product or the line (your decision; may affect packaging and trademarks)', recommended: true, risk: 'A name change reaches beyond this page.' });
    base.push({ label: 'Remove the claims around the name that support the disease reading', recommended: false, risk: 'The name may still read as a disease claim on its own.' });
  } else if (hit.kind === 'product fact') {
    base.push({ label: 'Keep the number and reword the claim around it', recommended: true, risk: 'Needs a rewrite; the number must stay supported by your evidence.' });
    base.push({ label: 'Delete the sentence, number included', recommended: false, risk: 'Removes a figure you may rely on elsewhere.' });
  } else {
    for (const id of ids) for (const fp of ruleOf(id)?.fix_patterns || []) if (base.length < 2) base.push({ label: clean(fp), recommended: base.length === 0, risk: `Touches protected ${hit.kind}; needs your sign-off.` });
  }
  return base.concat(keep());
}

function previewOf(block, e) {
  return { before: block.text, after: (block.text.slice(0, e.start) + block.text.slice(e.end)).replace(/\s{2,}/g, ' ').trim() };
}
function countOf(hay, needle) { let c = 0; if (!needle) return 0; for (let i = hay.indexOf(needle); i !== -1; i = hay.indexOf(needle, i + needle.length)) c++; return c; }
