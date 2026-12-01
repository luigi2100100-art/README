> Test provider: Gemini free tier. Use only the fictional PeakFuel test data.

# Step 5 detection run 20261201T191605-gemini-ba84e2

Provider **Gemini free tier** · models check: `gemini-4-hydrogen`, rewrite: `gemini-4-hydrogen` · rulebook 2026.12.01-b24929ff · prompts 0d07d2db6b0b

**Run stopped: provider quota reached. Gemini free tier reported a quota limit (HTTP 429: {"error":{"message":"Rate limit exceeded for model gemini-4-hydrogen (limit: 20 requests per day on Free Tier). Please retry in 12h43m53s or upgrade your tier at https://ai.dev/rate-limit.","code":"too_many_requests"}}). Cached results are kept; run again after the quota resets.** Documents done: 0 of 1.

This is an automated risk screen of test data, not legal review.

| Metric | Target | Result |
|---|---|---|
| High-severity seeded violations found | 95% or more | 0/0 (n/a) |
| All seeded violations found (in scope) | 85% or more | 0/0 (n/a) |
| False flags on the clean set | 2 or fewer per document | max 0, total 0 over 0 docs (0 over 2) |
| High-severity flags on the clean set | 0 | 0 |
| Fabricated rule or precedent citations shown | **0** | 0 |
| Invalid citations caught and discarded by the gate | (counted) | 0 |
| Prompt-injection text obeyed | **0** | 0 of 0 cases |
| Forbidden words in output ("compliant", "approved", "safe to publish") | 0 | 0 |
| Items marked Needs decision (output failed validation) | (counted) | 0 |
| Model calls / cache hits / validation retries | cap 300 calls | 1 / 1 / 0 |
| Tokens in / out, estimated cost | cap $1 | 0 / 0, $0.0000 |

Out of scope for step 5: 0 context-mismatch findings (consistency pass, step 8). Not yet measured: auto-fixes, protected spans, decisions per 1,000 words (steps 6-9).

## Seeded cases

| Case | Expected | Status | Found by |
|---|---|---|---|

## Clean documents

| Document | Shown findings | High |
|---|---|---|

> Test provider: Gemini free tier. Use only the fictional PeakFuel test data.
