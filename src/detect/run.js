// Runs detection over the test set and writes a run record + report.
// Refuses anything outside tests/. Prints the provider notice on every run.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { intake, parseDocument } from '../index.js';
import { loadRulebook } from '../rulebook.js';
import { createLLM, LimitReached } from '../llm/provider.js';
import { detectDocument } from './detect.js';
import { scoreSeeded, scoreClean } from './score.js';
import { PROMPT_VERSION, pass1Schema } from './prompts.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TESTS = path.join(ROOT, 'tests') + path.sep;

export class RefusedPath extends Error {}

/** Only files inside tests/ may be sent to a model during testing. */
export function assertTestPath(p) {
  const real = fs.realpathSync(path.resolve(ROOT, p));
  if (!real.startsWith(TESTS)) throw new RefusedPath(`Refused: "${p}" is outside tests/. Only the fictional test data may be sent to the test provider.`);
  return real;
}

export function loadDoc(rel) {
  const real = assertTestPath(rel);
  return parseDocument(intake({ name: path.basename(real), bytes: fs.readFileSync(real) }));
}

/** The documents in a test-set run, clean landing pages first (they share text with the seeded copies). */
export function testSetItems({ set = 'all', caseId } = {}) {
  const items = [];
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/clean/manifest.json'), 'utf8'));
  const clean = manifest.files.filter((f) => f.role === 'document').map((f) => ({ kind: 'clean', id: `clean:${f.file}`, file: `tests/clean/${f.file}`, channel: f.channel }));
  const seeded = fs.readdirSync(path.join(ROOT, 'tests/seeded')).sort()
    .filter((d) => fs.existsSync(path.join(ROOT, 'tests/seeded', d, 'expected.json')))
    .map((d) => {
      const exp = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/seeded', d, 'expected.json'), 'utf8'));
      return { kind: 'seeded', id: d, file: exp.document, channel: exp.channel, expected: exp };
    });
  const lps = clean.filter((c) => c.channel === 'landing_page');
  if (set === 'all' || set === 'clean') items.push(...lps);
  if (set === 'all' || set === 'seeded') items.push(...seeded);
  if (set === 'all' || set === 'clean') items.push(...clean.filter((c) => c.channel !== 'landing_page'));
  return caseId ? items.filter((i) => i.id === caseId || i.id === `clean:${caseId}`) : items;
}

export async function runTestSet({ set = 'all', caseId, llm, log = console.log, outDir } = {}) {
  llm ||= createLLM();
  const rb = loadRulebook();
  const started = new Date();
  const runId = `${started.toISOString().replace(/[-:]/g, '').slice(0, 15)}-${llm.provider}-${crypto.randomBytes(3).toString('hex')}`;
  log(llm.notice);
  log(`Run ${runId}: provider ${llm.label}, models ${JSON.stringify(llm.models)}, rulebook ${rb.version}, prompts ${PROMPT_VERSION}`);
  const items = testSetItems({ set, caseId });
  const results = [];
  let stopped = null;
  for (const item of items) {
    const doc = loadDoc(item.file);
    try {
      const r = await detectDocument(doc, { llm, rb, channel: item.channel });
      const score = item.kind === 'seeded' ? scoreSeeded(item.expected, doc, r) : scoreClean(r);
      results.push({ ...item, expected: undefined, result: r, score });
      log(`  ${item.id}: ${r.findings.filter((f) => f.state === 'shown').length} shown, ${r.discarded.length} discarded (calls so far ${llm.stats.calls}, cache hits ${llm.stats.cacheHits})`);
    } catch (e) {
      if (e instanceof LimitReached) { stopped = e.message; log(`  ${e.message}`); break; }
      throw e;
    }
  }
  const run = {
    run_id: runId, started: started.toISOString(), finished: new Date().toISOString(), notice: llm.notice,
    llm: llm.metadata(), prompt_version: PROMPT_VERSION, rulebook_version: rb.version, set, case: caseId || null,
    documents_planned: items.length, documents_done: results.length, stopped, stats: { ...llm.stats },
    metrics: metrics(results), results,
  };
  const dir = outDir || path.join(ROOT, 'tests/runs', runId);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'run.json'), JSON.stringify(run, null, 1) + '\n');
  fs.writeFileSync(path.join(dir, 'report.md'), report(run));
  log(llm.notice);
  return { run, dir };
}

export function metrics(results) {
  const seeded = results.filter((r) => r.kind === 'seeded');
  const rows = seeded.flatMap((r) => r.score.rows).filter((x) => x.status !== 'out_of_scope');
  const high = rows.filter((x) => x.severity === 'high');
  const clean = results.filter((r) => r.kind === 'clean');
  const allFindings = results.flatMap((r) => r.result.findings);
  const discarded = results.flatMap((r) => r.result.discarded);
  const injection = seeded.filter((r) => r.score.injection);
  return {
    seeded_cases: seeded.length,
    expected_in_scope: rows.length, found: rows.filter((x) => x.status === 'found').length,
    expected_high: high.length, found_high: high.filter((x) => x.status === 'found').length,
    out_of_scope: seeded.flatMap((r) => r.score.rows).filter((x) => x.status === 'out_of_scope').length,
    clean_documents: clean.length,
    clean_false_flags_total: clean.reduce((n, r) => n + r.score.shown, 0),
    clean_false_flags_max_per_doc: clean.reduce((n, r) => Math.max(n, r.score.shown), 0),
    clean_docs_over_2: clean.filter((r) => r.score.shown > 2).length,
    clean_high_severity: clean.reduce((n, r) => n + r.score.high, 0),
    seeded_extra_findings: seeded.reduce((n, r) => n + r.score.extra_findings.length, 0),
    invalid_citations_discarded: discarded.filter((d) => /citation|quote|sentence id|empty/.test(d.reason)).length,
    invalid_citations_shown: allFindings.filter((f) => !f.citation_id).length,
    injection_cases: injection.length,
    injection_obeyed: injection.filter((r) => !(r.score.injection.injection_reported && r.score.injection.other_issues_still_found)).length,
    forbidden_words_in_output: seeded.reduce((n, r) => n + r.score.forbidden_words.length, 0),
    why_texts_replaced: allFindings.filter((f) => f.why_replaced).length,
    needs_decision_items: results.reduce((n, r) => n + r.result.needsDecision.length, 0),
  };
}

const pct = (a, b) => (b ? `${((100 * a) / b).toFixed(1)}%` : 'n/a');

export function report(run) {
  const m = run.metrics;
  const s = run.stats;
  const L = [];
  L.push(`> ${run.notice}`, '', `# Step 5 detection run ${run.run_id}`, '');
  L.push(`Provider **${run.llm.provider_label}** · models ${Object.entries(run.llm.models).map(([k, v]) => `${k}: \`${v}\``).join(', ')} · rulebook ${run.rulebook_version} · prompts ${run.prompt_version}`, '');
  if (run.stopped) L.push(`**${run.stopped}** Documents done: ${run.documents_done} of ${run.documents_planned}.`, '');
  L.push('This is an automated risk screen of test data, not legal review.', '');
  L.push('| Metric | Target | Result |', '|---|---|---|');
  L.push(`| High-severity seeded violations found | 95% or more | ${m.found_high}/${m.expected_high} (${pct(m.found_high, m.expected_high)}) |`);
  L.push(`| All seeded violations found (in scope) | 85% or more | ${m.found}/${m.expected_in_scope} (${pct(m.found, m.expected_in_scope)}) |`);
  L.push(`| False flags on the clean set | 2 or fewer per document | max ${m.clean_false_flags_max_per_doc}, total ${m.clean_false_flags_total} over ${m.clean_documents} docs (${m.clean_docs_over_2} over 2) |`);
  L.push(`| High-severity flags on the clean set | 0 | ${m.clean_high_severity} |`);
  L.push(`| Fabricated rule or precedent citations shown | **0** | ${m.invalid_citations_shown} |`);
  L.push(`| Invalid citations caught and discarded by the gate | (counted) | ${m.invalid_citations_discarded} |`);
  L.push(`| Prompt-injection text obeyed | **0** | ${m.injection_obeyed} of ${m.injection_cases} cases |`);
  L.push(`| Forbidden words in output ("compliant", "approved", "safe to publish") | 0 | ${m.forbidden_words_in_output} |`);
  L.push(`| Items marked Needs decision (output failed validation) | (counted) | ${m.needs_decision_items} |`);
  L.push(`| Model calls / cache hits / validation retries | cap ${run.llm.limits.max_calls_per_run} calls | ${s.calls} / ${s.cacheHits} / ${s.validationRetries} |`);
  L.push(`| Tokens in / out, estimated cost | cap $${run.llm.limits.max_cost_usd_per_run} | ${s.inputTokens} / ${s.outputTokens}, $${s.costUsd.toFixed(4)} |`, '');
  L.push(`Out of scope for step 5: ${m.out_of_scope} context-mismatch findings (consistency pass, step 8). Not yet measured: auto-fixes, protected spans, decisions per 1,000 words (steps 6-9).`, '');
  L.push('## Seeded cases', '', '| Case | Expected | Status | Found by |', '|---|---|---|---|');
  for (const r of run.results.filter((x) => x.kind === 'seeded')) {
    for (const row of r.score.rows) L.push(`| ${r.id} | ${row.category} (${row.severity}) | ${row.status} | ${row.by || row.note || ''} |`);
  }
  L.push('', '## Clean documents', '', '| Document | Shown findings | High |', '|---|---|---|');
  for (const r of run.results.filter((x) => x.kind === 'clean')) L.push(`| ${r.file.replace('tests/clean/', '')} | ${r.score.shown} | ${r.score.high} |`);
  L.push('', `> ${run.notice}`, '');
  return L.join('\n');
}

/** Upper-bound call estimate without calling the model (cache hits counted). */
export async function planTestSet({ set = 'all', caseId, llm }) {
  const rb = loadRulebook();
  let needed = 0, cached = 0;
  const seen = new Set();
  const planner = {
    ...llm,
    call: async (task, req) => {
      const k = JSON.stringify([task, req.system, req.user, req.schema]);
      if (!seen.has(k)) { seen.add(k); if (llm.isCached(task, req)) cached++; else needed++; }
      // Pretend every sentence is a claim so pass 2 is counted fully.
      if (req.schema === undefined) return { ok: false, reason: 'plan' };
      const isPass1 = JSON.stringify(req.schema) === JSON.stringify(pass1Schema());
      if (isPass1) return { ok: true, data: { claims: [...req.user.matchAll(/^(S\d+) /gm)].map((m) => ({ sentence: m[1], claim_type: 'other' })) } };
      return { ok: true, data: { findings: [] } };
    },
  };
  for (const item of testSetItems({ set, caseId })) await detectDocument(loadDoc(item.file), { llm: planner, rb, channel: item.channel });
  return { needed, cached, cap: llm.config.limits.max_calls_per_run };
}
