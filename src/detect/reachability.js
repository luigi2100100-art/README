// Rule reachability: for every rule and pattern in the rulebook, which pass can
// send it to the model (or check it in code). Generated from the detection
// settings themselves, so it cannot drift from them. See rulebook/REACHABILITY.md.
import { CLAIM_TO_CATEGORIES, MAIN_RULE, WHOLE_DOC_RULES, NAME_CATEGORIES, RULES_PER_CALL } from './detect.js';

export function reachability(rb) {
  const rows = [];
  for (const r of rb.rules) {
    const always = [];
    const maybe = [];
    for (const [type, id] of Object.entries(MAIN_RULE)) if (id === r.id) always.push(`pass 2: main rule for claim type "${type}"`);
    if (WHOLE_DOC_RULES.includes(r.id)) always.push('pass 5: whole-document check (every document)');
    if (r.id === 'FTC-DISC-01') always.push('pass 5a: headline vs fine print (when both are present)');
    if ((r.tags || []).includes('code-only') && r.category === 'context_mismatch') always.push('code: consistency pass against the product facts file (every document with product facts); never sent to the model');
    if (r.required_text) always.push('code: required statement, word for word (every document with a health claim)');
    const types = Object.entries(CLAIM_TO_CATEGORIES).filter(([, cats]) => cats.includes(r.category)).map(([t]) => t);
    if (types.length) maybe.push(`pass 2: retrieved by category for claim type ${types.map((t) => `"${t}"`).join(', ')} (competes for ${RULES_PER_CALL} slots)`);
    if (NAME_CATEGORIES.includes(r.category)) maybe.push('pass 2: product-name check (headings, names, buttons, captions, unfamiliar product names)');
    rows.push({ id: r.id, kind: 'rule', category: r.category, channels: r.applies_to, always, maybe, reachable: always.length + maybe.length > 0 });
  }
  for (const p of rb.patterns) rows.push({ id: p.id, kind: 'pattern', category: p.category, channels: ['all'], always: ['pass 5: whole-document check (every document)'], maybe: [], reachable: true });
  return rows;
}

export function reachabilityMarkdown(rb) {
  const rows = reachability(rb);
  const L = ['# Rule reachability', '',
    `Generated from \`src/detect/detect.js\` by \`node src/cli.js reachability\` (rulebook ${rb.manifest?.version || ''}). A test fails if this file is out of date or any rule is unreachable.`, '',
    '"Always sent" means the rule reaches the model whenever that pass runs on a document of a listed channel. "May be sent" means it is offered when a matching claim is found, subject to the slot limit.', '',
    `Unreachable rules: ${rows.filter((x) => !x.reachable).map((x) => x.id).join(', ') || 'none'}.`, '',
    '| Id | Kind | Category | Channels | Always sent by | May be sent by |', '|---|---|---|---|---|---|'];
  for (const x of rows) L.push(`| ${x.id} | ${x.kind} | ${x.category} | ${x.channels.join(', ')} | ${x.always.join('; ') || '-'} | ${x.maybe.join('; ') || '-'} |`);
  return L.join('\n') + '\n';
}
