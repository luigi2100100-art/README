> Test provider: Gemini free tier. Use only the fictional PeakFuel test data.

# Step 5 detection run 20261202T063028-gemini-2c9ab3

Provider **Gemini free tier** · models check: `gemini-3.5-flash-lite`, rewrite: `gemini-3.5-flash-lite` · rulebook 2026.12.01-b24929ff · prompts 5c43fd3bf94d

**Run stopped: provider quota reached. Gemini free tier reported a quota limit (HTTP 429: {"error":{"message":"Rate limit exceeded for model gemini-3.5-flash-lite (limit: 500 requests per day on Free Tier). Please retry in 1h29m24s or upgrade your tier at https://ai.dev/rate-limit.","code":"too_many_requests"}}). Cached results are kept; run again after the quota resets.** Documents done: 0 of 5.

This is an automated risk screen of test data, not legal review.

**How "found" is decided.** Strict (official): the planted line is flagged AND the rule or pattern that flagged it is one of the case's accepted citations. Loose (for comparison): the planted line is flagged AND the finding's category matches (exact, the case's also-accept list, or the FDA disease-claim family). High-severity items count only when shown, not "worth a look". The missing-FDA-statement cases have no line and match on the rule alone.

## Calls

Model calls 2 (cap 300), cache hits 6, validation retries 0, transport retries 0; tokens 847 in / 139 out; estimated cost $0.0000 (cap $1).

Out of scope for step 5: 0 context-mismatch findings (consistency pass, step 8). Not yet measured: auto-fixes, protected spans, decisions per 1,000 words (steps 6-9).

## Seeded cases

Line flagged = the unit id(s) and location in the document (see them with `node src/cli.js parse <file>`). Evidence quote = the exact document text the finding quotes.

| Set | Case | Expected | Strict | Loose | Line flagged | Evidence quote | Flagged by | Accepted citations |
|---|---|---|---|---|---|---|---|---|

## Clean documents

| Set | Document | Shown findings | High | Findings |
|---|---|---|---|---|

> Test provider: Gemini free tier. Use only the fictional PeakFuel test data.
