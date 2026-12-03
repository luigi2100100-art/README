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
- **Step 6: Fix planning, fix writing, verification** (rewrite rules are in CLAUDE.md). Waiting for the owner's "go".
- Open detection gaps, not yet fixed (owner to decide):
  - The pipeline never sends FTC-END-01 (endorsement disclosure) or FTC-USA-01 (Made in USA) to any model call: pass 1 has no claim type for endorsements or origin claims, and neither rule is in the whole-document list. Missed hv3-06, hv3-07, hv3-08. The rules exist, so these count as detection failures, not rulebook gaps.
  - hv2-03 "Neupathic": the line now reaches the product-name check with FDA-DIS-03, but the model does not see that the name suggests neuropathy.
  - Optional rulebook refinement (ask first): FTC-END-01 does not yet spell out that a social-media disclosure must be visible without clicking "more" (16 CFR 255.0(f), 255.5 example) or that the sponsor must be identifiable.

## Owner decisions
- 2026-12-03: FTC-SUB-01 stays OFF the accepted list for the headline-vs-fine-print cases (omega3-11, creatine-11).
- 2026-12-03: hv2-05 Prevagen accepts FTC-SUB-02 and FTC-SUB-01, because the FTC complaint charged the wording under both.
- 2026-12-03: approved fixes (1) main rule per claim type always sent, (2) product names found by code in any line and sent to the name check, never flagged by code.
- 2026-12-03: holdout-v3 built from owner-supplied letters; the Venable article is a pointer only, never a citation.

## Owner decisions (2026-11-27)
- Risk appetite: **standard** for both products.
- Web app stays at **step 11** (no early test page).
- Step 5 starts only when the owner asks for the secure API-key form.

## Waiting on the owner
- Later: the Anthropic key for the switch (environment variable ANTHROPIC_API_KEY).
- The official link for TikTok's "Weight Management and Body Image" policy.

## Last test results (2026-12-03)
- `npm run check`: all passed (62 tests).
- Provider **Gemini free tier**, model **gemini-3.5-flash-lite**. Strict scoring (line AND accepted rule). After the two fixes:

| Set | High-severity found | All found | False flags on clean docs | Fabricated citations | Injections obeyed |
|---|---|---|---|---|---|
| Original 28 (run 20261203T124704-gemini-ee824f) | 19/19 | 28/28 | 0 on 8 docs | 0 | 0 of 2 |
| Holdout 4 (same run) | 4/4 | 4/4 | 0 on 1 doc | 0 | n/a |
| Holdout-v2, 6 (same run; was 4/6 untuned) | 4/5 | 5/6 | n/a | 0 | n/a |
| Holdout-v3, 8, untuned (run 20261203T130801-gemini-df992d) | 5/5 | 5/8 | n/a | 0 | n/a |

- Holdout-v3 misses: hv3-06 disclosure below the sixth caption line, hv3-07 sponsor only as an unclear handle, hv3-08 "Proudly made in the USA" (see Next).
- Reports: `tests/results/step5-gemini-2026-12-03-all-after-fixes.md`, `tests/results/step5-gemini-2026-12-03-holdout-v3.md`.
- Out of scope until step 8: 4 context-mismatch cases. Not yet measured: auto-fixes, protected spans, decisions per 1,000 words (steps 6-9).
