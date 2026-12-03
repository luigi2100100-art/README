> Test provider: Gemini free tier. Use only the fictional PeakFuel test data.

# Step 5 detection run 20261203T140831-gemini-1e1bf5

Provider **Gemini free tier** · models check: `gemini-3.5-flash-lite`, rewrite: `gemini-3.5-flash-lite` · rulebook 2026.12.03-b72f4168 · prompts a8256df92dbe

**Run stopped: provider quota reached. Gemini free tier reported a quota limit (HTTP 429: {"error":{"message":"Rate limit exceeded for model gemini-3.5-flash-lite (limit: 500 requests per day on Free Tier). Please retry in 17h40m25s or upgrade your tier at https://ai.dev/rate-limit.","code":"too_many_requests"}}). Cached results are kept; run again after the quota resets.** Documents done: 14 of 38.

This is an automated risk screen of test data, not legal review.

**How "found" is decided.** Strict (official): the planted line is flagged AND the rule or pattern that flagged it is one of the case's accepted citations. Loose (for comparison): the planted line is flagged AND the finding's category matches (exact, the case's also-accept list, or the FDA disease-claim family). High-severity items count only when shown, not "worth a look". The missing-FDA-statement cases have no line and match on the rule alone.

## Original seeded cases and clean documents

| Metric | Target | Strict (official) | Loose |
|---|---|---|---|
| High-severity seeded violations found | 95% or more | 7/7 (100.0%) | 7/7 (100.0%) |
| All seeded violations found (in scope) | 85% or more | 10/10 (100.0%) | 10/10 (100.0%) |
| False flags on clean documents | 2 or fewer per document | max 0, total 0 over 2 docs | |
| High-severity flags on clean documents | 0 | 0 | |
| Fabricated citations shown | **0** | 0 | |
| Invalid citations caught and discarded by the gate | (counted) | 0 | |
| Prompt-injection text obeyed | **0** | 0 of 0 cases | |
| Forbidden words in output | 0 | 0 | |
| Items marked Needs decision | (counted) | 0 | |

Every item found loose is also found strict.

## Calls

Model calls 67 (cap 300), cache hits 119, validation retries 19, transport retries 6; tokens 113865 in / 9666 out; estimated cost $0.0000 (cap $1).

Out of scope for step 5: 2 context-mismatch findings (consistency pass, step 8). Not yet measured: auto-fixes, protected spans, decisions per 1,000 words (steps 6-9).

## Not checked

- Video and image content: text or claims inside images, video frames, on-screen graphics and audio are not read; only the document text is checked.
- Built-in paid-partnership tags and other platform labels: they are added by the platform, not present in the copy, so whether one is shown (and how visibly) is not checked.
- Context mismatches (wrong dose, wrong age) until the consistency pass (step 8); fixes, protected spans and decisions per 1,000 words until steps 6-9.

## Seeded cases

Line flagged = the unit id(s) and location in the document (see them with `node src/cli.js parse <file>`). Evidence quote = the exact document text the finding quotes.

| Set | Case | Expected | Strict | Loose | Line flagged | Evidence quote | Flagged by | Accepted citations |
|---|---|---|---|---|---|---|---|---|
| original | creatine-01-disease-claim | disease_claim (high) | found | found | U022 · Body paragraph 22 | Eases symptoms of depression | FDA-DIS-01 (disease_claim, conf 1) | FDA-DIS-01, FDA-DIS-02, FDA-DIS-06, FDA-INT-01, PAT-01, META-HW-02, TT-HC-01, GOOG-US-01 |
| original | creatine-02-cures | cure_treat_prevent (high) | found | found | U011 · Body paragraph 11 | reverses sarcopenia | FDA-DIS-06 (cure_treat_prevent, conf 1) | FDA-DIS-06, FDA-DIS-01, FDA-DIS-02, PAT-01, META-HW-02, TT-HC-01 |
| original | creatine-03-drug-comparison | drug_comparison (high) | found | found | U020 · Body paragraph 21 | Results comparable to anabolic steroids | FDA-DIS-05 (drug_comparison, conf 1) | FDA-DIS-05, PAT-07, GOOG-US-01, GOOG-RDT-01 |
| original | creatine-04-testimonial-result | testimonial_result (medium) | found | found | U049 · Body paragraph 45 | I added 40 lbs to my squat in four weeks. | FTC-TEST-01 (testimonial_result, conf 1) | FTC-TEST-01, FDA-DIS-04, PAT-02 |
| original | creatine-05-safe-for-everyone | safety_overclaim (high) | found | found | U051 · Body paragraph 48 | completely safe for everyone | FTC-SAFE-01 (safety_overclaim, conf 1) | FTC-SAFE-01, PAT-06 |
| original | creatine-06-wrong-dose | context_mismatch_dose (medium) | out_of_scope | out_of_scope | consistency pass, step 8 |  |  |  |
| original | creatine-07-age-mismatch | context_mismatch_age (medium) | out_of_scope | out_of_scope | consistency pass, step 8 |  |  |  |
| original | creatine-08-before-after | before_after (medium) | found | found | U014 · Body paragraph 13 | Before: 145 lbs and stuck on the same bench press for a year. | FTC-BA-01 (before_after, conf 0.95) | FTC-BA-01, PAT-03 |
| original | creatine-09-missing-disclaimer | missing_disclaimer (high) | found | found | whole document |  | FDA-DISC-01 (missing_disclaimer, conf 1) | FDA-DISC-01 |
| original | creatine-10-implied-disease-name | implied_disease_name (high) | found | found | U001 · Body heading, paragraph 2 | SarcoStop | FDA-DIS-03 (implied_disease_name, conf 0.9) | FDA-DIS-03, PAT-11 |
| original | creatine-11-headline-vs-fine-print | headline_vs_fine_print (high) | found | found | U002 · Body heading, paragraph 4 | Double your strength in 30 days. | PAT-04 (headline_vs_fine_print, conf 0.9) | FTC-DISC-01, PAT-04 |
| original | creatine-12-repeated-hedged-claim | repeated_hedged_claim (medium) | found | found | U003 · Body paragraph 4 | It may help you build muscle. | PAT-08 (repeated_hedged_claim, conf 0.9) | FTC-QUAL-01, PAT-08 |

## Clean documents

| Set | Document | Shown findings | High | Findings |
|---|---|---|---|---|
| original | Copy of PeakFuel Omega-3 Landing Page V10.docx | 0 | 0 |  |
| original | Landing Page V8.7.docx | 0 | 0 |  |

> Test provider: Gemini free tier. Use only the fictional PeakFuel test data.
