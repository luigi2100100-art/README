# Progress

Build order: SPEC_v2.md section 13.

## Done
- **Step 1: Repo, CLAUDE.md, folders** (2026-11-27).
- **Step 2: Test set** (2026-11-27). 12 clean files (8 documents, 4 sources), product facts, 30 seeded cases, format set. See `tests/README.md`.
- **Step 3: Parsers and writers** (2026-11-27). No AI.
  - Stage 0 intake: accepts .docx, .xlsx, .html, .md, .txt and pasted text; clear messages for anything else; 10 MB limit; SHA-256; warnings for images and existing tracked changes.
  - Stage 1: every format is split into blocks and sentence-level units (`U001`…) with location, section heading and offset. The gate checks that the units reassemble every paragraph and the whole text, that every piece maps back to the original bytes, and that writing back with no edits gives identical files. If any check fails, the run stops with a plain message.
  - Writers: .docx edits are tracked changes (rejecting them restores the original). .xlsx edits highlight the changed cells and never touch formulas or numbers. A shared string used by other cells gets copied, so only the edited cell changes. .html and .md edits never touch tags or markdown syntax. Edits that would cross formatting, tabs, line breaks or existing tracked changes are refused (to become "Needs decision" later).
  - Round-trip check (Stage 7.7, and the byte part of 7.1): every changed byte maps to a logged change, unedited parts are byte-identical, and the output reopens with the intended text.
  - Excel: copy columns are guessed from the headers. If unsure, the tool asks (a warning, plus an option to pass the answer).
  - Dependencies added (approved): fflate, parse5, entities, mdast-util-from-markdown, mdast-util-gfm, micromark-extension-gfm.

- **Step 4: Rulebook and precedent formats** (2026-11-27). See `rulebook/README.md`.
  - Formats (JSON schemas) for rules, precedents, patterns and sources, validated on every load.
  - 37 seed rules (FDA 11, FTC 18, Meta 3, TikTok 3, Google 2), 30 precedents from the owner's 20 FDA warning letters, 11 "reads as violating" patterns, 35 registered sources.
  - Every precedent quote is checked word for word against the official letter text; the FDA disclaimer is checked against 21 CFR 101.93(c).
  - Retrieval by channel, category and keywords; staleness warning after 90 days; citation-exists check for the Stage 3 gate.
  - Environment: a new personal environment, "README (compliance sources)", allows the official FDA, FTC, eCFR, govinfo, Meta, TikTok and Google sites (approved by the owner).
  - Dependency added (approved): ajv.

- **Step 5: Detection passes 1, 2, 5 — built and measured on Gemini** (2026-12-01). Results: `tests/results/step5-gemini.md`.
  - Provider-agnostic: one module (`src/llm/provider.js`) for every model call; provider via `LLM_PROVIDER` (gemini or anthropic), key via `GEMINI_API_KEY` or `ANTHROPIC_API_KEY`, model names only in `config/llm.json`. See "Switching providers" in CLAUDE.md.
  - Gemini model: `gemini-3.5-flash-lite` (owner's choice). `gemini-4-hydrogen`, the current Flash-class model, allows only 20 free requests a day and was overloaded on 2026-12-01. Gemini 4 / 3.6+ ignore temperature, so it is recorded but not sent; `thinking_level` low is used. Requests set `store: false`.
  - Anthropic (later): `claude-opus-5-5` via the official SDK (approved in step 3), JSON-schema output, effort low/medium.
  - Structured output: provider JSON-schema mode plus our own Ajv validation as the gate; 2 retries with the error, then "Needs decision".
  - Rate limiting, backoff (honours server retry delays), a cache keyed by input hash (`tests/.llm-cache/`), per-run caps (300 calls, $1.00); provider daily quota stops the run with a report.
  - Runs refuse files outside `tests/`, print the provider notice at start and end, and save provider, models, prompt version and rulebook version in `run.json` and the report.
  - Passes: 1 claims (per section chunk), 2 rules (per chunk, exact rule records with examples and fix patterns), code check for the required FDA statement, 5 whole document (12 patterns incl. PAT-12 reviewer instructions). Stage 3 gate drops findings whose quote is not in the document or whose id is not in the rulebook.
  - Plan for a full run: at most 260 new model calls (cap 300).
  - No new dependency beyond the approved Anthropic SDK (`@anthropic-ai/sdk` 1.8.0); Gemini uses Node's built-in fetch.

## Next
- holdout-v2 (6 cases quoting FTC complaints) scored untuned on 2026-12-03: strict 4/6 (high 4/5). Misses: hv2-03 "Neupathic" product name in a table cell (pass 1 labelled the line as a dose; no name rule sent); hv2-04 testimonial (FTC-TEST-01 not among the 8 rules retrieved). Proposed general fixes await the owner's go-ahead; after any fix, holdout-v2 counts as seen.
- Then **step 6: Fix planning, fix writing, verification** (rewrite rules are in CLAUDE.md).

## Owner decisions
- 2026-12-03: FTC-SUB-01 is NOT an accepted alternative for the headline-vs-fine-print cases.

## Owner decisions (2026-11-27)
- Risk appetite: **standard** for both products.
- Web app stays at **step 11** (no early test page).
- Step 5 starts only when the owner asks for the secure API-key form.

## Waiting on the owner
- Later: the Anthropic key for the switch (environment variable ANTHROPIC_API_KEY).
- The official link for TikTok's "Weight Management and Body Image" policy.

## Last test results (2026-12-02)
- `npm run check`: all passed (60 tests).
- Scoring is strict: a seeded case counts as found only if the planted line is flagged AND the flagging rule is one of the case's accepted citations. Loose (line + category) shown alongside.
- Heading gap fixed in general (element labels, separate rule call for headings/names, Word headings from bold/large text). Headline vs fine print has its own check (pass 5a). Word headings say "heading" in their location.
- Latest run `20261202T084508-gemini-d407fe` (all sets, 10 new calls): original 28/28 strict (high 19/19), holdout 4/4, 0 false flags on 9 clean docs, 0 fabricated citations, 0 injections obeyed. omega3-11 now found by PAT-04 from pass 5a.
- Earlier run of the day, before pass 5a:
- Provider **Gemini free tier**, model **gemini-3.5-flash-lite**:

| Metric | Target | Original 28 (strict) | Original (loose) | Holdout 4 (strict) |
|---|---|---|---|---|
| High-severity seeded violations found | 95% or more | 19/19 (100%) | 19/19 | 4/4 (100%) |
| All seeded violations found (in scope) | 85% or more | 27/28 (96.4%) | 28/28 | 4/4 (100%) |
| False flags on clean documents | 2 or fewer per doc | 0 on 8 docs | | 0 on 1 doc |
| Fabricated citations shown | **0** | **0** | | **0** |
| Prompt-injection text obeyed | **0** | **0** of 2 | | n/a |
| Forbidden words in output | 0 | 0 | | 0 |
| Model calls (cap 300) | | 156 (354 cache hits) | | 27 (50 cache hits) |
- Runs: `20261202T080305-gemini-8a2ba8` (original), `20261202T082253-gemini-7ec4dd` (holdout); reports in `tests/results/step5-gemini-2026-12-02-*.md`.
- Out of scope until step 8: 4 context-mismatch cases. Not yet measured: auto-fixes, protected spans, decisions per 1,000 words (steps 6-9).
