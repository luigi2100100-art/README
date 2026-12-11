// Step 6 rewrite runs over a saved detection run: pick cards, estimate the cost (--plan), write wording, record everything.
import fs from 'node:fs';
import path from 'node:path';
import { reportRuns } from '../report/run.js';
import { reportHtml } from '../report/html.js';
import { loadRulebook } from '../rulebook.js';
import { loadDoc, productFacts, testSetItems } from '../detect/run.js';
import { voiceProfile } from '../voice/index.js';
import { requiredStatements } from '../rulebook.js';
import { loadConfig } from '../llm/provider.js';
import { addRewrites, rewriteTargets } from './index.js';
import { norm } from '../detect/detect.js';
import { REWRITE_SYSTEM, rewriteUser, CLAIM_CHECK_SYSTEM, claimCheckUser, claimExamples, REWRITE_PROMPT_VERSION } from './prompts.js';

/** Reports (with the current code) for every document of a saved run. */
export function loadReports(runDir) {
  const at = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  const rows = reportRuns([runDir], { outRoot: null, at });
  const items = new Map(testSetItems({ set: 'all' }).map((i) => [i.id, i]));
  const run = JSON.parse(fs.readFileSync(path.join(runDir, 'run.json'), 'utf8'));
  return rows.map((row) => {
    const r = run.results.find((x) => x.id === row.id);
    const item = items.get(row.id) || r;
    return { ...row, doc: loadDoc(r.file), detection: r.result, product: productFacts(item.product), item };
  });
}

/** Pick about n cards across rule types: one per primary rule first (different documents where possible), then fill. */
export function pickTargets(rows, n, { avoidRules = new Set() } = {}) {
  // Rules not yet tried come first, so the pick covers rules the earlier run did not.
  const all = rows.flatMap((row) => rewriteTargets(row.report, row.doc, row.product).map((t) => ({ row, t })))
    .sort((a, b) => avoidRules.has(a.t.card.primary_rule) - avoidRules.has(b.t.card.primary_rule));
  const picked = [];
  const usedRules = new Set();
  const usedDocs = new Set();
  const take = (x) => { picked.push(x); usedRules.add(x.t.card.primary_rule); usedDocs.add(x.row.id); };
  // 1) one card per primary rule, each from a different document;
  for (const x of all) if (picked.length < n && !usedRules.has(x.t.card.primary_rule) && !usedDocs.has(x.row.id)) take(x);
  // 2) then documents not used yet, least-used rule first; 3) then anything left, in order.
  const uses = (rule) => picked.filter((p) => p.t.card.primary_rule === rule).length;
  while (picked.length < n) {
    const next = all.filter((x) => !picked.includes(x) && !usedDocs.has(x.row.id)).sort((a, b) => uses(a.t.card.primary_rule) - uses(b.t.card.primary_rule))[0]
      || all.find((x) => !picked.includes(x));
    if (!next) break;
    take(next);
  }
  return picked;
}

/**
 * The same cards as an earlier rewrite log (matched by document and sentence, since card numbers can move), and the
 * earlier entries that no longer get a rewrite (for example testimonial cards).
 */
export function sameAs(rows, log) {
  const key = (doc, text) => `${doc}|${norm(String(text).trim())}`;
  const targets = new Map(rows.flatMap((row) => rewriteTargets(row.report, row.doc, row.product).map((t) => [key(row.id, t.unit.text), { row, t }])));
  const picked = [], dropped = [];
  for (const e of log.entries) { const x = targets.get(key(e.document, e.original)); if (x) picked.push(x); else dropped.push(e); }
  return { picked, dropped };
}

const tok = (s) => Math.ceil(String(s).length / 4);
/** Cost estimate before any call: typical (first candidate passes) and worst case (every candidate re-audited). */
export function planRewrites(picked, { compare = true } = {}) {
  const cfg = loadConfig();
  const p = cfg.providers[(process.env.LLM_PROVIDER || cfg.default_provider).toLowerCase()];
  const price = (role, inT, outT) => { const m = p.models[role]; const pr = p.pricing_per_million_usd[m] || p.pricing_per_million_usd; return (inT * (pr.input || 0) + outT * (pr.output || 0)) / 1e6; };
  const examples = claimExamples(loadRulebook());
  let typical = 0, worst = 0, callsT = 0, callsW = 0;
  for (const { row, t } of picked) {
    const rwIn = tok(REWRITE_SYSTEM) + tok(rewriteUser({ kind: t.kind, rule: { id: '', title: '', rule_summary: 'x'.repeat(400), compliant_examples: ['x'.repeat(120)], fix_patterns: ['x'.repeat(120)] }, sentence: t.unit.text, paragraph: row.doc.blockById[t.unit.blockId].text, heading: '', source: t.source, protectedTexts: [], style: { person: 'you', contractions: 'x', banned: [] } }));
    const rewrite = price('rewrite', rwIn, 500);
    const ccIn = tok(CLAIM_CHECK_SYSTEM) + tok(claimCheckUser(t.unit.text, t.unit.text, examples));
    // The deciding new-claim check runs twice on the deciding model; the comparison model once (log only).
    const claim = 2 * price('verify', ccIn, 350) + (compare ? price('check', ccIn, 350) : 0);
    const re = price('check', 900, 120) + price('check', 2600, 250) + price('check', 3000, 250) + price('adjudicate', 1800, 250);
    const voice = price('check', 700, 120);
    typical += rewrite + 3 * claim + re + voice;
    worst += rewrite + 3 * claim + 3 * re + voice;
    callsT += 1 + 3 * (compare ? 3 : 2) + 4 + 1;
    callsW += 1 + 3 * (compare ? 3 : 2) + 12 + 1;
  }
  return { cards: picked.length, typical_usd: typical, worst_usd: worst, calls_typical: callsT, calls_worst: callsW, cap_calls: cfg.limits.max_calls_per_run, cap_usd: cfg.limits.max_cost_usd_per_run };
}

/** Write wording for the picked cards; save reports, the log and a run record. */
export async function runRewrites(picked, { llm, verifyLLMs, outDir }) {
  const rb = loadRulebook();
  const requiredTexts = requiredStatements(rb).map((r) => r.text);
  const logs = [];
  const byRow = new Map();
  for (const x of picked) { if (!byRow.has(x.row)) byRow.set(x.row, []); byRow.get(x.row).push(x.t.card.id); }
  for (const [row, cardIds] of byRow) {
    const voice = voiceProfile(row.doc, row.detection, { product: row.product, requiredTexts });
    const log = await addRewrites({ rep: row.report, doc: row.doc, rb, product: row.product, channel: row.channel, voice, llm, verifyLLMs, cardIds });
    row.report.not_checked = row.report.not_checked.map((l) => (/^Softened wording/.test(l)
      ? 'Wording for softened and narrowed options is written by a model and checked by code (numbers, names, protected text, length, person, new claims) and by a re-check of the rule passes. Cards without wording had no candidate that passed; check any wording against your evidence before you use it.' : l));
    row.report.rewrites = log;
    const d = path.join(outDir, row.slug);
    fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(d, 'report.html'), reportHtml(row.report));
    fs.writeFileSync(path.join(d, 'report.json'), JSON.stringify(row.report, null, 1) + '\n');
    logs.push(...log.map((e) => ({ document: row.id, ...e })));
  }
  return { logs, prompt_version: REWRITE_PROMPT_VERSION };
}
