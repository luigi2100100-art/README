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

- **Step 5: Detection passes 1, 2, 5 — built and unit-tested; not yet measured** (2026-12-01).
  - Provider-agnostic: one module (`src/llm/provider.js`) for every model call; provider via `LLM_PROVIDER` (gemini or anthropic), key via `GEMINI_API_KEY` or `ANTHROPIC_API_KEY`, model names only in `config/llm.json`. See "Switching providers" in CLAUDE.md.
  - Gemini: `gemini-4-hydrogen` (current free-tier Flash-class model, docs checked 2026-12-01; fallback `gemini-3.8-flash`). Gemini 4 / 3.6+ ignore temperature, so it is recorded but not sent; `thinking_level` low is used. Requests set `store: false`.
  - Anthropic (later): `claude-opus-5-5` via the official SDK (approved in step 3), JSON-schema output, effort low/medium.
  - Structured output: provider JSON-schema mode plus our own Ajv validation as the gate; 2 retries with the error, then "Needs decision".
  - Rate limiting, backoff (honours server retry delays), a cache keyed by input hash (`tests/.llm-cache/`), per-run caps (300 calls, $1.00); provider daily quota stops the run with a report.
  - Runs refuse files outside `tests/`, print the provider notice at start and end, and save provider, models, prompt version and rulebook version in `run.json` and the report.
  - Passes: 1 claims (per section chunk), 2 rules (per chunk, exact rule records with examples and fix patterns), code check for the required FDA statement, 5 whole document (12 patterns incl. PAT-12 reviewer instructions). Stage 3 gate drops findings whose quote is not in the document or whose id is not in the rulebook.
  - Plan for a full run: at most 260 new model calls (cap 300).
  - No new dependency beyond the approved Anthropic SDK (`@anthropic-ai/sdk` 1.8.0); Gemini uses Node's built-in fetch.

## Next
- **Finish step 5:** run `node src/cli.js detect all` on Gemini once the key is available, and report the 10.2 table.
- Then **step 6: Fix planning, fix writing, verification** (rewrite rules are in CLAUDE.md).

## Owner decisions (2026-11-27)
- Risk appetite: **standard** for both products.
- Web app stays at **step 11** (no early test page).
- Step 5 starts only when the owner asks for the secure API-key form.

## Waiting on the owner
- A Gemini API key in the environment settings (Network secrets, host generativelanguage.googleapis.com, header x-goog-api-key), or as the environment variable GEMINI_API_KEY. The secure form can't save this header.
- Later: the Anthropic key for the switch (environment variable ANTHROPIC_API_KEY).
- The official link for TikTok's "Weight Management and Body Image" policy (owner will send it).

## Last test results (2026-11-27)
- `npm run check`: test-set integrity passed, rulebook integrity passed; **54 of 54 tests passed** (provider and detection tests use a stand-in model, no quota).
- Detection metrics on a real provider: not measured yet (no Gemini key).
- All 46 test-set files pass the Stage 1 gate. The writers produced 43 edited files, all checked; every seeded quote in all 30 seeded documents was removed as a tracked change.
- Section 10.2, the parts measurable without AI:

| Metric | Target | Result |
|---|---|---|
| Text changed without a log entry | 0 | **0** (43 outputs) |
| Output file fails to reopen | 0 | **0** (43 outputs, LibreOffice) |
| Detection, false flags, fixes, citations, injection, decisions per 1,000 words | see spec | not measurable until step 5 |
