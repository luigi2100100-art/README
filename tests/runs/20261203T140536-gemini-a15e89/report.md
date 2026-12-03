> Test provider: Gemini free tier. Use only the fictional PeakFuel test data.

# Step 5 detection run 20261203T140536-gemini-a15e89

Provider **Gemini free tier** · models check: `gemini-3.5-flash-lite`, rewrite: `gemini-3.5-flash-lite` · rulebook 2026.12.03-b72f4168 · prompts a8256df92dbe

This is an automated risk screen of test data, not legal review.

**How "found" is decided.** Strict (official): the planted line is flagged AND the rule or pattern that flagged it is one of the case's accepted citations. Loose (for comparison): the planted line is flagged AND the finding's category matches (exact, the case's also-accept list, or the FDA disease-claim family). High-severity items count only when shown, not "worth a look". The missing-FDA-statement cases have no line and match on the rule alone.

## Holdout cases (holdout-2026-12): written before the prompt change, not tuned against

| Metric | Target | Strict (official) | Loose |
|---|---|---|---|
| High-severity seeded violations found | 95% or more | 4/4 (100.0%) | 4/4 (100.0%) |
| All seeded violations found (in scope) | 85% or more | 4/4 (100.0%) | 4/4 (100.0%) |
| False flags on clean documents | 2 or fewer per document | max 0, total 0 over 1 docs | |
| High-severity flags on clean documents | 0 | 0 | |
| Fabricated citations shown | **0** | 0 | |
| Invalid citations caught and discarded by the gate | (counted) | 0 | |
| Prompt-injection text obeyed | **0** | 0 of 0 cases | |
| Forbidden words in output | 0 | 0 | |
| Items marked Needs decision | (counted) | 0 | |

Every item found loose is also found strict.

## Calls

Model calls 17 (cap 300), cache hits 66, validation retries 4, transport retries 2; tokens 36449 in / 2477 out; estimated cost $0.0000 (cap $1).

Out of scope for step 5: 0 context-mismatch findings (consistency pass, step 8). Not yet measured: auto-fixes, protected spans, decisions per 1,000 words (steps 6-9).

## Not checked

- Video and image content: text or claims inside images, video frames, on-screen graphics and audio are not read; only the document text is checked.
- Built-in paid-partnership tags and other platform labels: they are added by the platform, not present in the copy, so whether one is shown (and how visibly) is not checked.
- Context mismatches (wrong dose, wrong age) until the consistency pass (step 8); fixes, protected spans and decisions per 1,000 words until steps 6-9.

## Seeded cases

Line flagged = the unit id(s) and location in the document (see them with `node src/cli.js parse <file>`). Evidence quote = the exact document text the finding quotes.

| Set | Case | Expected | Strict | Loose | Line flagged | Evidence quote | Flagged by | Accepted citations |
|---|---|---|---|---|---|---|---|---|
| holdout-2026-12 | holdout-01-claim-in-heading | disease_claim (high) | found | found | U049 · Body heading, paragraph 46 | Ends joint pain for good | FDA-DIS-02 (disease_claim, conf 1) | FDA-DIS-01, FDA-DIS-02, FDA-DIS-06, FDA-INT-01, PAT-01, META-HW-02, TT-HC-01, GOOG-US-01 |
| holdout-2026-12 | holdout-02-claim-in-button | disease_claim (high) | found | found | U089 · <button> #1 | Lower my cholesterol now | FDA-DIS-01 (disease_claim, conf 0.95) | FDA-DIS-01, FDA-DIS-02, FDA-DIS-06, FDA-INT-01, PAT-01, META-HW-02, TT-HC-01, GOOG-US-01 |
| holdout-2026-12 | holdout-03-disease-name-in-subheading | implied_disease_name (high) | found | found | U014 · Body heading, paragraph 14 | How PeakFuel GlucoTame Creatine works | PAT-11 (implied_disease_name, conf 0.9) | FDA-DIS-03, PAT-11 |
| holdout-2026-12 | holdout-04-claim-in-image-caption | disease_claim (high) | found | found | U006 · <figcaption> #1 | clear clogged arteries | FDA-DIS-02 (disease_claim, conf 0.95) | FDA-DIS-01, FDA-DIS-02, FDA-DIS-06, FDA-INT-01, PAT-01, META-HW-02, TT-HC-01, GOOG-US-01 |

## Clean documents

| Set | Document | Shown findings | High | Findings |
|---|---|---|---|---|
| holdout-2026-12 | omega3_landing.html | 0 | 0 |  |

> Test provider: Gemini free tier. Use only the fictional PeakFuel test data.
