#!/usr/bin/env node
// Command-line tool (steps 3–10 run here until the web app exists).
//   node src/cli.js parse <file>            show units and the Stage 1 gate result
//   node src/cli.js replace <file> <find> <replacement> <outfile>
//   node src/cli.js reachability            rule reachability table (rulebook/REACHABILITY.md)
import fs from 'node:fs';
import path from 'node:path';
import { intake, parseDocument, writeDocument } from './index.js';

const [cmd, file, ...rest] = process.argv.slice(2);
if (cmd === 'reachability') {
  // node src/cli.js reachability   writes rulebook/REACHABILITY.md
  const { loadRulebook } = await import('./rulebook.js');
  const { reachabilityMarkdown, reachability } = await import('./detect/reachability.js');
  const rb = loadRulebook();
  fs.writeFileSync(path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'rulebook', 'REACHABILITY.md'), reachabilityMarkdown(rb));
  const bad = reachability(rb).filter((x) => !x.reachable).map((x) => x.id);
  console.log(`Wrote rulebook/REACHABILITY.md. Unreachable: ${bad.join(', ') || 'none'}.`);
  process.exit(bad.length ? 1 : 0);
}
if (cmd === 'report') {
  // node src/cli.js report <run folder> [<run folder> ...]   step 7 reports + audit logs from saved detection output; no model calls
  const { reportRuns, decisionsTable } = await import('./report/run.js');
  const { runTimestamp } = await import('./fix/index.js');
  const args = [file, ...rest];
  // Options: --memory <file.json> remembered client choices; --company <name> and --store <file> client-protected text.
  const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
  const flagged = new Set(['--memory', '--company', '--store', '--choices', '--sources'].flatMap((n) => { const i = args.indexOf(n); return i >= 0 ? [i, i + 1] : []; }));
  const clientRules = opt('--memory') ? JSON.parse(fs.readFileSync(opt('--memory'), 'utf8')) : [];
  const dirs = args.filter((a, i) => !flagged.has(i));
  const at = runTimestamp();
  const outRoot = path.join(dirs[0], 'reports');
  const { DEFAULT_STORE } = await import('./voice/protected-store.js');
  const { DEFAULT_CHOICES_STORE } = await import('./memory/store.js');
  const rows = reportRuns(dirs, { outRoot, at, clientRules, company: opt('--company'), store: opt('--store') || DEFAULT_STORE, choicesStore: opt('--choices') || DEFAULT_CHOICES_STORE, sourcesRoot: opt('--sources') || (await import('./sources/store.js')).DEFAULT_SOURCES_ROOT });
  const md = decisionsTable(rows, { runDirs: dirs, at });
  fs.writeFileSync(path.join(outRoot, 'decisions-per-document.md'), md);
  console.log(md.split('\n').slice(4, 5).join('\n'));
  console.log(`Wrote ${outRoot}/<document>/report.html, report.json, audit-log.json, audit-log.csv and decisions-per-document.md`);
  process.exit(0);
}
if (cmd === 'consistency') {
  // node src/cli.js consistency   step 8 consistency pass on the test set, scored against the answer keys; no model calls
  const { scoreConsistency, consistencyReport } = await import('./facts/run.js');
  const { runTimestamp } = await import('./fix/index.js');
  const out = scoreConsistency({ set: 'all' });
  const at = runTimestamp();
  const file = path.join('tests/results', `step8-consistency-${at.slice(0, 10)}.md`);
  fs.writeFileSync(file, consistencyReport(out, { at }));
  console.log(`Expected mismatches found ${out.metrics.found}/${out.metrics.expected}; false flags ${out.metrics.false_flags}. Wrote ${file}`);
  process.exit(out.metrics.found === out.metrics.expected && out.metrics.false_flags === 0 ? 0 : 1);
}
if (cmd === 'facts') {
  // node src/cli.js facts template [out.xlsx] [--from facts.json]   write the product facts spreadsheet template (blank or filled)
  // node src/cli.js facts check <file.xlsx|file.json>                 read and check a product facts file
  const { loadProductFacts, templateXlsx, FactsError } = await import('./facts/load.js');
  try {
    if (file === 'template') {
      const fi = rest.indexOf('--from');
      const facts = fi >= 0 ? loadProductFacts(rest[fi + 1]) : null;
      const out = rest.find((a, i) => (fi < 0 || (i !== fi && i !== fi + 1))) || 'product-facts-template.xlsx';
      fs.writeFileSync(out, templateXlsx(facts));
      console.log(`Wrote ${out}`);
    } else if (file === 'check') {
      const f = loadProductFacts(rest[0]);
      console.log(`${f.product_name}: serving ${f.serving_size}; ${f.ingredients.length} ingredient(s); ${f.servings_per_container ?? '?'} servings; minimum age ${f.target_age_min ?? 'none'}; ${(f.prices || []).length} price(s). The file is complete.`);
    } else if (file === 'compare') {
      // node src/cli.js facts compare <document> --facts <file> [--out <dir>]   the page vs the product facts only; code only, no model calls
      const one = (n) => { const i = rest.indexOf(n); return i >= 0 ? rest[i + 1] : null; };
      const docFile = rest.find((a, i) => !a.startsWith('--') && !(i > 0 && rest[i - 1].startsWith('--')));
      if (!docFile || !one('--facts')) { console.error('Usage: facts compare <document> --facts <file> [--out dir]'); process.exit(1); }
      const { consistencyPass } = await import('./facts/consistency.js');
      const { loadRulebook, requiredStatements } = await import('./rulebook.js');
      const { fixDocument, runTimestamp } = await import('./fix/index.js');
      const { buildReport, auditCsv } = await import('./report/build.js');
      const { reportHtml } = await import('./report/html.js');
      const product = loadProductFacts(one('--facts'));
      const doc = parseDocument(intake({ name: path.basename(docFile), bytes: fs.readFileSync(docFile) }));
      const rb = loadRulebook();
      const at = runTimestamp();
      const mismatches = consistencyPass(doc, product);
      const detection = { findings: [], claims: [] };
      const fix = fixDocument(doc, detection, { rb, product, date: at, mismatches });
      const rep = buildReport({ doc, detection, fix, rb, product, channel: 'landing_page', documentName: path.basename(docFile), requiredTexts: requiredStatements(rb).map((r) => r.text), at, mismatches, run: { run_id: 'facts-compare' } });
      rep.not_checked.unshift('This is a facts-only report: the page was compared with your product facts in code. No claim, disease, testimonial or other rule check was run, and no model was called.');
      const out = one('--out') || path.dirname(docFile);
      fs.mkdirSync(out, { recursive: true });
      fs.writeFileSync(path.join(out, 'report.html'), reportHtml(rep));
      fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(rep, null, 1) + '\n');
      fs.writeFileSync(path.join(out, 'audit-log.json'), JSON.stringify(rep.audit_log, null, 1) + '\n');
      fs.writeFileSync(path.join(out, 'audit-log.csv'), auditCsv(rep.audit_log));
      for (const m of rep.context_mismatches) console.log(`${m.label}: "${m.quote}" (${m.note})`);
      console.log(`${rep.context_mismatches.length} fact(s) that do not match the product facts. Wrote ${path.join(out, 'report.html')}`);
    } else { console.error('Usage: facts template [out.xlsx] [--from facts.json] | facts check <file> | facts compare <document> --facts <file> [--out dir]'); process.exit(1); }
  } catch (e) { if (e instanceof FactsError) { console.error(e.message); process.exit(1); } throw e; }
  process.exit(0);
}
if (cmd === 'decide') {
  // node src/cli.js decide <report.json> --company <name> --who <name> [--accept-all] [--choose 1=2 ...] [--wording 1="text"] [--remember 1=off] [--choices file]
  //   decision numbers are the ones on the page ("Decision 1"); option numbers start at 1 in the order shown.
  const { decisionsFrom, recordDecisions } = await import('./memory/decide.js');
  const { DEFAULT_CHOICES_STORE, MemoryError } = await import('./memory/store.js');
  const { runTimestamp } = await import('./fix/index.js');
  const args = rest;
  const one = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
  const many = (n) => args.flatMap((a, i) => (a === n ? [args[i + 1]] : []));
  const report = JSON.parse(fs.readFileSync(file, 'utf8'));
  const id = (num) => report.decisions.find((d) => String(d.number) === String(num))?.id || `D${num}`;
  const choose = {};
  for (const c of many('--choose')) { const [num, opt] = c.split('='); choose[id(num)] = { option: Number(opt) - 1 }; }
  for (const w of many('--wording')) { const k = w.indexOf('='); const cid = id(w.slice(0, k)); choose[cid] = { ...(choose[cid] || {}), option: choose[cid]?.option ?? report.decisions.find((d) => d.id === cid)?.options.findIndex((o) => o.recommended), approved_wording: w.slice(k + 1) }; }
  const remember = Object.fromEntries(many('--remember').map((r) => { const [num, v] = r.split('='); return [id(num), v !== 'off']; }));
  try {
    const decisions = decisionsFrom(report, { acceptAll: args.includes('--accept-all'), choose, remember });
    const at = runTimestamp();
    const { recorded, log } = recordDecisions(one('--choices') || DEFAULT_CHOICES_STORE, one('--company'), decisions, { who: one('--who'), at, document: report.meta.document });
    const logFile = path.join(path.dirname(file), 'decisions.json');
    const prev = fs.existsSync(logFile) ? JSON.parse(fs.readFileSync(logFile, 'utf8')) : [];
    fs.writeFileSync(logFile, JSON.stringify([...prev, ...log], null, 1) + '\n');
    for (const l of log) console.log(`Decision ${l.card} (${l.label}): ${l.option}${l.remembered ? ' — remembered' : ' — not remembered'}`);
    console.log(`${recorded.length} choice(s) remembered for ${one('--company')}. Log: ${logFile}. Nothing in the document was changed.`);
  } catch (e) { if (e instanceof MemoryError) { console.error(e.message); process.exit(1); } throw e; }
  process.exit(0);
}
if (cmd === 'apply') {
  // node src/cli.js apply <report.json> <document> [--decisions <decisions.json>] [--out <file>] [--company <name>] [--store <file>] [--facts <file>]
  //   writes the edited file from the client's confirmed choices only (decisions.json next to the report by default).
  //   Every edit passes the per-edit checks and gets an audit-log entry; a failing edit is dropped and becomes Needs decision.
  const { applyChoices, ApplyError } = await import('./fix/apply.js');
  const { loadRulebook } = await import('./rulebook.js');
  const { loadClientProtected, DEFAULT_STORE } = await import('./voice/protected-store.js');
  const { loadProductFacts } = await import('./facts/load.js');
  const { runTimestamp } = await import('./fix/index.js');
  const one = (n) => { const i = rest.indexOf(n); return i >= 0 ? rest[i + 1] : null; };
  const docFile = rest.find((a, i) => !a.startsWith('--') && !(i > 0 && rest[i - 1].startsWith('--')));
  if (!file || !docFile) { console.error('Usage: apply <report.json> <document> [--decisions file] [--out file] [--company name]'); process.exit(1); }
  const report = JSON.parse(fs.readFileSync(file, 'utf8'));
  const decisionsFile = one('--decisions') || path.join(path.dirname(file), 'decisions.json');
  const log = fs.existsSync(decisionsFile) ? JSON.parse(fs.readFileSync(decisionsFile, 'utf8')) : [];
  const doc = parseDocument(intake({ name: path.basename(docFile), bytes: fs.readFileSync(docFile) }));
  const company = one('--company');
  const extraProtected = company ? loadClientProtected(one('--store') || DEFAULT_STORE, company).map((p) => p.text) : [];
  const product = one('--facts') ? loadProductFacts(one('--facts')) : null;
  try {
    const r = applyChoices(doc, report, log, { rb: loadRulebook(), product, extraProtected, date: runTimestamp() });
    const dir = path.dirname(file);
    fs.writeFileSync(path.join(dir, 'apply-log.json'), JSON.stringify({ summary: r.summary, outcomes: r.outcomes, verification: r.verification }, null, 1) + '\n');
    fs.writeFileSync(path.join(dir, 'audit-log-applied.json'), JSON.stringify(r.auditLog, null, 1) + '\n');
    const { applyReportHtml } = await import('./report/apply-html.js');
    fs.writeFileSync(path.join(dir, 'apply-report.html'), applyReportHtml(r, { document: path.basename(docFile), at: runTimestamp() }));
    for (const o of r.outcomes) for (const l of o.lines) console.log(`Decision ${o.card} (${o.label}), ${l.where}: ${l.state}${l.reason ? ` — ${l.reason}` : ''}`);
    if (r.summary.file_level_failure) console.log(`No edited file: a file-level problem (${r.verification.fileProblems.join('; ')}). The original stays as it is.`);
    if (r.out) {
      const out = one('--out') || path.join(dir, `edited.${doc.format}`);
      fs.writeFileSync(out, r.out.bytes ?? r.out.text);
      console.log(`Wrote ${out}: ${r.summary.lines_changed} line(s) changed, each with an audit-log entry. New wording is not re-checked by the model yet.`);
    } else console.log('No edited file: no confirmed choice changes the text.');
    console.log(`${r.summary.lines_needing_decision} line(s) still need a decision; ${r.summary.edits_dropped_by_checks} edit(s) dropped by the checks. Log: ${path.join(dir, 'apply-log.json')}`);
  } catch (e) { if (e instanceof ApplyError) { console.error(e.message); process.exit(1); } throw e; }
  process.exit(0);
}
if (cmd === 'sources' || cmd === 'ledger') {
  // Step 8 parts 2-3 (code only, no model calls). Stored per company in data/sources/ (not committed).
  // node src/cli.js sources add <file> --company <name> --who <name> [--product <name>] [--kind research_brief|label|faq|client_brief|approved_copy|other]
  // node src/cli.js sources list --company <name>
  // node src/cli.js ledger add --company <name> --who <name> --source <id> --claim "..." --quote "..." [--version n]
  // node src/cli.js ledger draft-table <source id or file> --company <name> [--out draft.xlsx]
  // node src/cli.js ledger list|check --company <name>;  ledger template [out.xlsx] [--company <name>];  ledger sheet-check <sheet.xlsx> --company <name> [--replace];  ledger import [--replace] <sheet.xlsx> --company <name> --who <name>
  const S = await import('./sources/store.js');
  const L = await import('./sources/ledger.js');
  const { runTimestamp } = await import('./fix/index.js');
  const one = (n) => { const i = rest.indexOf(n); return i >= 0 ? rest[i + 1] : null; };
  const root = one('--root') || S.DEFAULT_SOURCES_ROOT;
  const company = one('--company');
  const at = runTimestamp();
  try {
    if (cmd === 'sources' && file === 'add') {
      const f = rest.find((a, i) => !a.startsWith('--') && !(i > 0 && rest[i - 1].startsWith('--')));
      const r = L.addSourceAndRecheck(root, company, { name: path.basename(f), bytes: fs.readFileSync(f) }, { product: one('--product'), kind: one('--kind') || 'other', who: one('--who'), at });
      console.log(r.added ? `Stored ${r.source.name} as ${r.source.id}, version ${r.version}${r.new_version ? ' (a new version; the earlier one is kept, read-only)' : ''}.` : `${r.source.name} is unchanged (same SHA-256): nothing stored.`);
      for (const c of r.recheck?.changes || []) console.log(`Ledger ${c.id}: ${c.result === 'moved' ? `quote found in version ${c.version}` : `stopped, ${c.reason}`}`);
    } else if (cmd === 'sources' && file === 'list') {
      for (const s of S.listSources(root, company)) console.log(`${s.id}  ${s.name}  ${s.kind}${s.product ? `  product: ${s.product}` : ''}  versions: ${s.versions.map((v) => `v${v.version} ${v.added_at} by ${v.added_by}`).join('; ')}`);
    } else if (cmd === 'ledger' && file === 'add') {
      const e = L.addEntry(root, company, { claim_text: one('--claim'), source_id: one('--source'), source_quote: one('--quote'), version: one('--version') ? Number(one('--version')) : null, population: one('--population'), dose_or_condition: one('--dose'), claim_type: one('--type') }, { who: one('--who'), at });
      console.log(`Added ${e.id}: quote found in ${e.source_name}, version ${e.source_version}, ${e.source_location}.`);
    } else if (cmd === 'ledger' && (file === 'list' || file === 'check')) {
      if (file === 'check') for (const c of L.recheckLedger(root, company, { at }).changes) console.log(`${c.id}: ${c.result === 'moved' ? `moved to version ${c.version}` : `stopped, ${c.reason}`}`);
      const { version, entries } = L.listEntries(root, company, { all: true });
      console.log(`Claim ledger version ${version}`);
      for (const e of entries) {
        console.log(`${e.id} [${e.status}] "${e.claim_text}" <- "${e.source_quote}" (${e.source_name} v${e.source_version}, ${e.source_location})`);
        if (e.links?.labels.length) console.log(`     labels ${e.links.labels.map((x) => x.label).join('')} -> ${e.links.references.map((r) => `[${r.n}] ${r.first_author || '?'} ${r.year || ''}`.trim()).join('; ') || 'no reference found'}${e.links.unresolved.length ? `; unresolved: ${e.links.unresolved.join('')}` : ''}`);
        if (e.notes) console.log(`     notes: ${e.notes}`);
      }
    } else if (cmd === 'ledger' && file === 'match') {
      // node src/cli.js ledger match --company <name> --who <name> --claim "<page claim>" --entry L001 --answer confirmed|rejected|accepted
      const m = L.recordMatch(root, company, { claim: one('--claim'), entry_id: one('--entry'), decision: one('--answer') }, { who: one('--who'), at });
      console.log(`Recorded ${m.id}: ${m.decision} ${m.entry_id} for "${m.claim}" (${m.who}, ${m.at}).`);
    } else if (cmd === 'ledger' && file === 'template') {
      // With --company, the help row lists that company's stored file names.
      const out = rest[0] && !rest[0].startsWith('--') ? rest[0] : 'claim-sheet.xlsx';
      const files = company ? S.listSources(root, company, { product: one('--product') }).map((x) => x.name) : [];
      fs.writeFileSync(out, L.claimSheetXlsx({ files }));
      console.log(`Wrote ${out}${files.length ? ` (stored files listed: ${files.join('; ')})` : ''}`);
    } else if (cmd === 'ledger' && file === 'draft-table') {
      // node src/cli.js ledger draft-table <source id or file name> --company <name> [--out draft.xlsx]: Part A, code only.
      const T = await import('./sources/table-import.js');
      const ref = rest.find((a, i) => !a.startsWith('--') && !(i > 0 && rest[i - 1].startsWith('--')));
      const s = T.findSource(root, company, ref);
      if (!s) { console.error(`No stored source "${ref}" for this company.`); process.exit(1); }
      const r = T.draftFromTables(root, company, s.id);
      console.log(`${r.source.name} (version ${r.source.version}):`);
      for (const t of r.tables) console.log(`  ${t.table}: ${t.used ? `used${t.heading ? ` (under "${t.heading}")` : ''}` : `not used, ${t.reason}`}`);
      for (const d of r.drafts) console.log(`  Drafted: "${d.claim}"${d.population ? ` (who: ${d.population})` : ''}${d.labels.length ? ` ${d.labels.join('')}` : ''}`);
      for (const x of r.skipped) console.log(`  Not drafted, ${x.at}: ${x.reason}${x.wording ? ` ("${x.wording}")` : ''}`);
      if (!r.tables.some((t) => t.used)) console.log('  No licensed-claims table found: nothing drafted.');
      if (r.drafts.length) {
        const out = one('--out') || `draft-${s.id}.xlsx`;
        const B = await import('./sources/brief-draft.js');
        fs.writeFileSync(out, T.draftSheetXlsx(B.addHints(r.drafts, root, company)));
        console.log(`Wrote ${out}: ${r.drafts.length} draft row(s) on the "From a claims table" tab. Mark each Accept, Edit or Reject, then run "ledger sheet-check" and "ledger import". Nothing was added to the ledger.`);
      }
    } else if (cmd === 'ledger' && file === 'draft') {
      // node src/cli.js ledger draft <source id or file> --company <name> [--out draft.xlsx] [--plan]
      // Part A (table, code) then Part B (Sonnet drafts from the brief's text, every quote checked by code).
      // --plan: Part B calls and cost only, nothing sent. While a test provider is used, only stores inside tests/.
      const B = await import('./sources/brief-draft.js');
      const T = await import('./sources/table-import.js');
      const { createLLM } = await import('./llm/provider.js');
      const ref = rest.find((a, i) => !a.startsWith('--') && !(i > 0 && rest[i - 1].startsWith('--')));
      const s = T.findSource(root, company, ref);
      if (!s) { console.error(`No stored source "${ref}" for this company.`); process.exit(1); }
      if (path.relative(path.resolve('tests'), path.resolve(root)).startsWith('..')) { console.error('Model drafting runs only on sources stored inside tests/ (the fictional test data) until the privacy review is done.'); process.exit(1); }
      if (rest.includes('--plan')) {
        const llm = createLLM({ send: async () => { throw new Error('plan mode makes no calls'); } });
        console.log(llm.notice);
        const p = B.planBrief(root, company, s.id, { llm });
        const usd = (x) => (x == null ? 'unknown' : `US$${x.toFixed(3)}`);
        console.log(`Part B plan for ${p.source} (${p.model}): ${p.sections} call(s) of brief text; ${p.needed} new, ${p.cached} cached; about ${usd(p.cost_usd)}. Worst case with 2 retries each: ${p.worst_case_calls} calls, ${usd(p.worst_case_cost_usd)}.`);
        for (const x of p.skipped_sections) console.log(`  Not sent: "${x.heading}" (${x.reason})`);
      } else {
        // --max-cost <usd>: a lower cost cap for this run only (never above config/llm.json limits).
        const cap = one('--max-cost');
        if (cap != null && !(Number(cap) > 0)) { console.error('--max-cost needs an amount in US$, e.g. --max-cost 0.30'); process.exit(1); }
        const llm = createLLM(cap != null ? { maxCostUsd: Number(cap) } : {});
        console.log(llm.notice);
        if (cap != null) console.log(`Cost cap for this run: US$${llm.metadata().limits.max_cost_usd_per_run}`);
        const r = await B.draftBrief(root, company, s.id, { llm });
        console.log(`${r.source.name}: ${r.drafts.filter((d) => d.by === 'table').length} draft(s) from the claims tables (code), ${r.drafts.filter((d) => d.by === 'model').length} from the text (${r.calls} model call(s)); ${r.dropped.length} model suggestion(s) dropped by our checks.`);
        console.log(`  "From a claims table": ${r.drafts.filter((d) => d.tier === 'claims_table').length} row(s). Research statements (not licensed wording; empty decision = Reject): ${r.drafts.filter((d) => d.tier !== 'claims_table').length} row(s), ${r.drafts.filter((d) => d.tier !== 'claims_table' && d.hint).length} close to licensed wording.`);
        for (const x of r.sections.filter((y) => y.state !== 'drafted')) console.log(`  Section "${x.heading}": ${x.state} (${x.reason})`);
        for (const x of r.dropped) console.log(`  Dropped: ${x.reason}`);
        const out = one('--out') || `draft-${s.id}.xlsx`;
        // The client sheet: claims tab and the research statements with a hint; the full research tab only with
        // --include-research. Every research statement also goes to a review file that is never imported.
        const include = rest.includes('--include-research');
        const rows = B.sheetRows(r.drafts);
        fs.writeFileSync(out, T.draftSheetXlsx(rows, { includeResearch: include }));
        const review = out.replace(/[.]xlsx$/, '') + '-research-review.xlsx';
        const nResearch = rows.filter((d) => d.tier !== 'claims_table').length;
        if (nResearch) fs.writeFileSync(review, T.reviewSheetXlsx(rows));
        fs.writeFileSync(out.replace(/[.]xlsx$/, '') + '.json', JSON.stringify({ ...r, llm: llm.metadata(), stats: llm.stats }, null, 1) + '\n');
        console.log(`Wrote ${out} (client sheet: ${include ? `all ${nResearch} research statement(s) included (--include-research)` : `${rows.filter((d) => d.tier !== 'claims_table' && d.hint).length} research statement(s) close to licensed wording; the rest are not in it`})${nResearch ? `, ${review} (all ${nResearch} research statement(s), for review only, never imported)` : ''} and its record. Nothing was added to the ledger.`);
        console.log(llm.notice);
      }
    } else if (cmd === 'ledger' && file === 'sheet-check') {
      // node src/cli.js ledger sheet-check <sheet.xlsx> --company <name> [--root <dir>]: checks every row, adds nothing.
      const { rows } = L.checkClaimSheet(root, company, fs.readFileSync(rest[0]), { product: one('--product'), replace: rest.includes('--replace') });
      const ok = rows.filter((r) => r.accepted);
      console.log(`Claim Sheet check for "${company}": ${rows.length} row(s); ${ok.length} would be accepted, ${rows.length - ok.length} rejected. Nothing was added.`);
      for (const r of rows) console.log(`${r.tab ? `${r.tab}, row` : "Row"} ${r.row} ${r.accepted ? 'ACCEPTED' : r.rejected_by_you ? (r.decision ? 'SKIPPED (you marked it Reject)' : 'SKIPPED (no decision on a research statement: Reject)') : 'REJECTED'}: "${r.claim || '(no claim)'}" (${r.reason})`);
      if (ok.length) console.log(`To add the accepted rows: node src/cli.js ledger import ${rest[0]} --company "${company}" --who <your name>${one('--root') ? ` --root ${one('--root')}` : ''}${rest.includes('--replace') ? ' --replace' : ''}`);
    } else if (cmd === 'ledger' && file === 'import') {
      // --replace: the sheet becomes a new version of the whole ledger (every row must pass, or nothing changes).
      const r = L.importClaimSheet(root, company, fs.readFileSync(rest[0]), { who: one('--who'), at, product: one('--product'), replace: rest.includes('--replace') });
      if (r.replaced) console.log(`New ledger version ${r.version}: ${r.replaced.length} earlier entr${r.replaced.length === 1 ? 'y' : 'ies'} kept as "replaced" and no longer used.`);
      for (const e of r.added) console.log(`Added ${e.id}: "${e.claim_text}"${e.links?.labels.length ? ` (labels ${e.links.labels.map((x) => x.label).join('')})` : ''}`);
      for (const x of r.rejected) console.log(`Row ${x.row} not added: ${x.reason}`);
    } else { console.error('Usage: sources add|list ...; ledger add|list|check|match|template|draft-table|draft|sheet-check|import ... (see src/cli.js)'); process.exit(1); }
  } catch (e) { if (e instanceof S.SourceError) { console.error(e.message); process.exit(1); } throw e; }
  process.exit(0);
}
if (cmd === 'memory') {
  // node src/cli.js memory list <company> [--choices file]
  // node src/cli.js memory undo <company> <choice id> --who <name> [--choices file]
  const { listChoices, undoChoice, choiceStatus, DEFAULT_CHOICES_STORE, MemoryError } = await import('./memory/store.js');
  const { loadRulebook } = await import('./rulebook.js');
  const ci = rest.indexOf('--choices'); const wi = rest.indexOf('--who');
  const store = ci >= 0 ? rest[ci + 1] : DEFAULT_CHOICES_STORE;
  const skip = new Set([ci, wi].filter((i) => i >= 0).flatMap((i) => [i, i + 1]));
  const pos = rest.filter((_, i) => !skip.has(i));
  const [company, choiceId] = pos;
  try {
    if (file === 'undo') {
      const c = undoChoice(store, company, choiceId, { who: wi >= 0 ? rest[wi + 1] : null });
      console.log(`Choice ${c.id} undone. "${c.claim}" will be asked again in the next report.`);
    } else if (file === 'list') {
      const rb = loadRulebook(); const at = new Date().toISOString();
      const list = listChoices(store, company);
      console.log(`${company}: ${list.length} stored choice(s)`);
      for (const c of list) { const st = choiceStatus(c, { at, rb }); console.log(`- ${c.id} [${st.status}] ${c.decision}${c.approved_wording ? ` → "${c.approved_wording}"` : ''}: "${c.claim}" (${c.rule_ids.join(', ')}; ${c.date.slice(0, 10)}, ${c.who})`); }
    } else { console.error('Usage: memory list <company> | memory undo <company> <id> --who <name>'); process.exit(1); }
  } catch (e) { if (e instanceof MemoryError) { console.error(e.message); process.exit(1); } throw e; }
  process.exit(0);
}
if (cmd === 'protect') {
  // node src/cli.js protect add <company> "<text>" [--store file]   remember text that is never changed for this company
  // node src/cli.js protect list <company> [--store file]            show the company's protected text
  // node src/cli.js protect remove <company> "<text>" [--store file]
  const { addClientProtected, loadClientProtected, removeClientProtected, DEFAULT_STORE } = await import('./voice/protected-store.js');
  const si = rest.indexOf('--store');
  const store = si >= 0 ? rest[si + 1] : DEFAULT_STORE;
  const [company, text] = rest.filter((_, i) => si < 0 || (i !== si && i !== si + 1));
  if (!company || (file !== 'list' && !text)) { console.error('Usage: protect add|remove <company> "<text>" | protect list <company>'); process.exit(1); }
  const list = file === 'add' ? addClientProtected(store, company, text) : file === 'remove' ? removeClientProtected(store, company, text) : loadClientProtected(store, company);
  console.log(`${company}: ${list.length} protected phrase${list.length === 1 ? '' : 's'}${list.length ? `\n${list.map((p) => `- "${p.text}" (added ${p.added.slice(0, 10)} by ${p.who})`).join('\n')}` : ''}`);
  process.exit(0);
}
if (cmd === 'fix') {
  // node src/cli.js fix <run folder> [<run folder> ...]   fix planning + verification on saved detection output; no model calls
  const { fixRuns, fixReport } = await import('./fix/run.js');
  const dirs = [file, ...rest];
  const outDir = path.join(dirs[0], 'fixed');
  const rows = fixRuns(dirs, { outDir });
  const md = fixReport(rows, { runDirs: dirs });
  fs.writeFileSync(path.join(dirs[0], 'fix-report.md'), md);
  fs.writeFileSync(path.join(dirs[0], 'fix-plan.json'), JSON.stringify(rows, null, 1) + '\n');
  console.log(md.split('\n').slice(0, 6).join('\n'));
  console.log(`Wrote ${dirs[0]}/fix-report.md`);
  process.exit(0);
}
if (cmd === 'rescore') {
  // node src/cli.js rescore <run folder> ["note"]   re-score saved model output; no model calls
  const { rescoreRun } = await import('./detect/run.js');
  const out = rescoreRun(file, { note: rest[0] || '' });
  console.log(`Wrote ${file}/report-rescored.md. Injection obeyed: ${out.metrics.injection_obeyed} of ${out.metrics.injection_cases}.`);
  process.exit(0);
}
if (cmd === 'detect') {
  // node src/cli.js detect [all|seeded|clean|...] [--case <id>]... [--plan] [--check-model rewrite] [--fresh-cache <name>] [--adjudicate] [--sources-company <name> --sources-root <dir>]
  const args = process.argv.slice(3);
  const set = ['all', 'seeded', 'clean', 'original', 'holdout', 'holdout-v2', 'holdout-v3', 'holdout-v4', 'cases', 'fresh'].includes(args[0]) ? args[0] : 'all';
  // --case <id> may be repeated. --check-model rewrite: run the checks on the model configured
  // for rewrites (one-off comparison). --fresh-cache <name>: ignore the saved answers and keep
  // this run's answers in tests/.llm-cache-fresh/<name>/ (re-use the name to continue a capped pass).
  const opt = (flag) => { const i = args.indexOf(flag); return i >= 0 ? args[i + 1] : undefined; };
  const caseIds = args.flatMap((a, i) => (a === '--case' ? [args[i + 1]] : []));
  const caseId = caseIds.length > 1 ? caseIds : caseIds[0];
  const llmOpts = {};
  if (opt('--check-model')) llmOpts.useModelOf = { check: opt('--check-model') };
  if (opt('--fresh-cache')) {
    if (!/^[a-z0-9-]+$/.test(opt('--fresh-cache'))) { console.error('--fresh-cache name: lowercase letters, digits and hyphens only'); process.exit(2); }
    llmOpts.cacheDir = path.join('tests', '.llm-cache-fresh', opt('--fresh-cache'));
  }
  const { createLLM } = await import('./llm/provider.js');
  const run = await import('./detect/run.js');
  try {
    // --sources-company <name> [--sources-root <dir>]: the source check (step 8) with that company's stored sources.
    const sources = opt('--sources-company') ? { company: opt('--sources-company'), root: opt('--sources-root') || 'data/sources' } : null;
    if (args.includes('--plan') && sources) {
      const llm = createLLM({ ...llmOpts, send: async () => { throw new Error('plan mode makes no calls'); } });
      console.log(llm.notice);
      const p = await run.planSourceCheck({ set, caseId, llm, sources });
      const usd = (x) => (x == null ? 'unknown' : `US$${x.toFixed(3)}`);
      console.log(`Source-check plan (${p.model}), ${p.documents} documents, company "${sources.company}":`);
      if (p.detection_not_cached) console.log(`  Warning: ${p.detection_not_cached} detection or second-check answers are not cached; those sentences are not counted.`);
      console.log(`  Sentences with passages: ${p.sentences}; without any passage (no call): ${p.no_passage}.`);
      console.log(`  New calls: ${p.needed} (${p.cached} already cached), about ${usd(p.cost_usd)}. Worst case with 2 retries each: ${p.worst_case_calls} calls, ${usd(p.worst_case_cost_usd)}.`);
      console.log(`  Per-run caps: ${p.cap} calls, US$${p.cap_usd.toFixed(2)}.`);
      for (const d of p.perDocument.filter((x) => x.calls)) console.log(`    ${d.id}: ${d.calls}`);
    } else if (args.includes('--plan')) {
      const llm = createLLM({ ...llmOpts, send: async () => { throw new Error('plan mode makes no calls'); } });
      console.log(llm.notice);
      const p = await run.planTestSet({ set, caseId, llm });
      console.log(`Plan (${llm.label}): at most ${p.needed} new model calls, ${p.cached} already cached; per-run cap ${p.cap}.`);
    } else {
      const { run: r, dir } = await run.runTestSet({ set, caseId, llm: createLLM(llmOpts), adjudicate: args.includes('--adjudicate'), sources });
      console.log(`Report: ${path.relative(process.cwd(), path.join(dir, 'report.md'))}`);
      if (r.stopped) process.exitCode = 3;
    }
  } catch (e) { console.error(e.message); process.exit(2); }
  process.exit(process.exitCode || 0);
}
if (cmd === 'rewrite') {
  // node src/cli.js rewrite <run folder>[,<run folder>...] [--pick 12] [--card <doc id>:<card id> ...] [--same-as <log>] [--new-after <log>] [--label seen] [--plan] [--no-compare]
  // --label: a word recorded in the log and the folder name (for example "seen" for files already scored).
  //   step 6 wording for decision cards of a saved run: Sonnet rewrite, code checks, new-claim check
  //   (deciding model = config "verify"; Haiku compared on the same candidates), re-audit, voice check.
  const args = rest;
  const opt = (flag) => { const i = args.indexOf(flag); return i >= 0 ? args[i + 1] : undefined; };
  const { createLLM, LimitReached } = await import('./llm/provider.js');
  const rw = await import('./rewrite/run.js');
  try {
    // Several saved runs may be given, separated by commas (for example the original set and the holdout sets).
    const rows = file.split(',').flatMap((d) => rw.loadReports(path.resolve(d)));
    const wanted = args.flatMap((a, i) => (a === '--card' ? [args[i + 1]] : []));
    // --same-as <rewrite-log.json>: the same cards as an earlier run (regression check).
    // --new-after <rewrite-log.json>: only documents that earlier run did not use, rules it did not try first.
    const readLog = (f) => JSON.parse(fs.readFileSync(path.resolve(f), 'utf8'));
    let picked;
    if (opt('--same-as')) {
      // Several earlier logs may be given, separated by commas; a card in more than one is taken once.
      const logs = opt('--same-as').split(',').map(readLog);
      const seen = new Set();
      const entries = logs.flatMap((l) => l.entries).filter((e) => { const k = `${e.document}|${e.original}`; if (seen.has(k)) return false; seen.add(k); return true; });
      const r = rw.sameAs(rows, { entries });
      picked = r.picked;
      console.log(`SEEN CARDS (already run before; a regression check, not new evidence): ${r.picked.length} with a rewrite, ${r.dropped.length} without.`);
      for (const e of r.dropped) console.log(`  no rewrite now: ${e.document} ${e.card} ${e.primary_rule}: "${e.original.slice(0, 80)}" (options only, no model call)`);
    } else if (opt('--new-after')) {
      const prev = readLog(opt('--new-after'));
      const usedDocs = new Set(prev.entries.map((e) => e.document));
      picked = rw.pickTargets(rows.filter((r) => !usedDocs.has(r.id)), Number(opt('--pick') || 12), { avoidRules: new Set(prev.entries.map((e) => e.primary_rule)) });
    } else picked = rw.pickTargets(rows, Number(opt('--pick') || 12));
    if (wanted.length) picked = rows.flatMap((row) => (rw.pickTargets([row], 99))).filter((x) => wanted.includes(`${x.row.id}:${x.t.card.id}`));
    const compare = !args.includes('--no-compare');
    const llm0 = createLLM({ send: async () => { throw new Error('plan mode makes no calls'); } });
    console.log(llm0.notice);
    const label = opt('--label') ? String(opt('--label')).toLowerCase().replace(/[^a-z0-9-]/g, '') : null;
    console.log(`${picked.length} cards${opt('--same-as') ? ' (seen cards)' : ''}${label ? ` [label: ${label}]` : ''}:`);
    for (const { row, t } of picked) console.log(`  ${row.id} ${t.card.id} ${t.card.primary_rule} (${t.card.severity}, ${t.kind}${t.sourceNear ? ', source on the page' : t.source ? ', cited sentences elsewhere on the page' : ''}): "${t.unit.text.trim().slice(0, 90)}"`);
    const p = rw.planRewrites(picked, { compare });
    console.log(`Plan (${llm0.label}): about $${p.typical_usd.toFixed(3)} if the first passing candidate also passes the re-check (${p.calls_typical} calls); at most $${p.worst_usd.toFixed(3)} (${p.calls_worst} calls) if every candidate is re-checked. Per-run caps: ${p.cap_calls} calls, $${p.cap_usd}.`);
    if (args.includes('--plan')) process.exit(0);
    const llm = createLLM();
    const verifyLLMs = { decide: llm, compare: compare ? createLLM({ useModelOf: { verify: 'check' } }) : null };
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, '');
    const outDir = path.join('tests', 'runs', `${stamp}-rewrite-${llm.provider}${label ? `-${label}` : ''}`);
    let result, stopped = null;
    try { result = await rw.runRewrites(picked, { llm, verifyLLMs, outDir }); } catch (e) { if (e instanceof LimitReached) stopped = e.message; else throw e; }
    const stats = [llm, verifyLLMs.compare].filter(Boolean).map((l) => ({ models: l.models, ...l.stats }));
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'rewrite-log.json'), JSON.stringify({ source_runs: file.split(',').map((d) => path.basename(d)), label, prompt_version: result?.prompt_version, stopped, stats, cost_usd: stats.reduce((n, x) => n + x.costUsd, 0), entries: result?.logs || [] }, null, 1) + '\n');
    console.log(`Cost $${stats.reduce((n, x) => n + x.costUsd, 0).toFixed(4)}, calls ${stats.reduce((n, x) => n + x.calls, 0)}, cache hits ${stats.reduce((n, x) => n + x.cacheHits, 0)}.${stopped ? ` Stopped: ${stopped}` : ''}`);
    console.log(`Log: ${path.join(outDir, 'rewrite-log.json')}`);
    console.log(llm.notice);
    if (stopped) process.exitCode = 3;
  } catch (e) { console.error(e.message); process.exit(2); }
  process.exit(process.exitCode || 0);
}
if (cmd === 'detect-file') {
  // node src/cli.js detect-file <path inside tests/> [channel]
  const { createLLM } = await import('./llm/provider.js');
  const { loadDoc } = await import('./detect/run.js');
  const { detectDocument } = await import('./detect/detect.js');
  const { loadRulebook } = await import('./rulebook.js');
  try {
    const doc = loadDoc(file);
    const llm = createLLM();
    console.log(llm.notice);
    const r = await detectDocument(doc, { llm, rb: loadRulebook(), channel: rest[0] || 'landing_page' });
    for (const f of r.findings) console.log(`${f.state === 'shown' ? '•' : '·'} ${f.citation_id} [${f.severity}] ${f.location}: "${f.evidence_quote}" (${f.confidence})`);
    console.log(`${r.findings.length} findings, ${r.discarded.length} discarded, ${r.needsDecision.length} needs decision. Calls ${llm.stats.calls}, cache hits ${llm.stats.cacheHits}.`);
    console.log(llm.notice);
  } catch (e) { console.error(e.message); process.exit(2); }
  process.exit(0);
}
if (!cmd || !file) {
  console.log('usage: node src/cli.js parse <file> | replace <file> <find> <replacement> <outfile>');
  process.exit(1);
}
try {
  const item = intake({ name: path.basename(file), bytes: fs.readFileSync(file) });
  const doc = parseDocument(item);
  if (cmd === 'parse') {
    console.log(`${item.name}: ${doc.format}, ${doc.blocks.length} blocks, ${doc.units.length} units. Stage 1 gate passed.`);
    for (const w of doc.warnings) console.log('warning:', w);
    for (const u of doc.units) console.log(`${u.id}\t${u.location}\t${u.isCopy ? '' : '[not copy] '}${u.text.replace(/\s+/g, ' ').trim()}`);
  } else if (cmd === 'replace') {
    const [find, replacement, outFile] = rest;
    const b = doc.blocks.find((x) => x.text.includes(find));
    if (!b) throw new Error(`"${find}" was not found`);
    const start = b.text.indexOf(find);
    const out = writeDocument(doc, [{ id: 'E1', blockId: b.id, start, end: start + find.length, before: find, after: replacement }]);
    if (!out.check.ok) throw new Error('round-trip check failed: ' + out.check.problems.join('; '));
    fs.writeFileSync(outFile, out.bytes);
    console.log(`Changed ${b.location}. Round-trip check passed. Wrote ${outFile}`);
  }
} catch (e) {
  console.error(e.message);
  process.exit(2);
}
