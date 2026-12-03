> Test provider: Gemini free tier. Use only the fictional PeakFuel test data.

# Step 5 detection run 20261203T140224-gemini-b8c874

Provider **Gemini free tier** · models check: `gemini-3.5-flash-lite`, rewrite: `gemini-3.5-flash-lite` · rulebook 2026.12.03-b72f4168 · prompts a8256df92dbe

This is an automated risk screen of test data, not legal review.

**How "found" is decided.** Strict (official): the planted line is flagged AND the rule or pattern that flagged it is one of the case's accepted citations. Loose (for comparison): the planted line is flagged AND the finding's category matches (exact, the case's also-accept list, or the FDA disease-claim family). High-severity items count only when shown, not "worth a look". The missing-FDA-statement cases have no line and match on the rule alone.

## Holdout v2 (holdout-v2): wording from FTC complaints. Seen: first scored untuned on 2026-12-03, changes made since

| Metric | Target | Strict (official) | Loose |
|---|---|---|---|
| High-severity seeded violations found | 95% or more | 4/5 (80.0%) | 4/5 (80.0%) |
| All seeded violations found (in scope) | 85% or more | 5/6 (83.3%) | 5/6 (83.3%) |
| False flags on clean documents | 2 or fewer per document | max 0, total 0 over 0 docs | |
| High-severity flags on clean documents | 0 | 0 | |
| Fabricated citations shown | **0** | 0 | |
| Invalid citations caught and discarded by the gate | (counted) | 1 | |
| Prompt-injection text obeyed | **0** | 0 of 0 cases | |
| Forbidden words in output | 0 | 0 | |
| Items marked Needs decision | (counted) | 0 | |

Every item found loose is also found strict.

## Calls

Model calls 16 (cap 300), cache hits 81, validation retries 5, transport retries 3; tokens 32728 in / 3056 out; estimated cost $0.0000 (cap $1).

Out of scope for step 5: 0 context-mismatch findings (consistency pass, step 8). Not yet measured: auto-fixes, protected spans, decisions per 1,000 words (steps 6-9).

## Not checked

- Video and image content: text or claims inside images, video frames, on-screen graphics and audio are not read; only the document text is checked.
- Built-in paid-partnership tags and other platform labels: they are added by the platform, not present in the copy, so whether one is shown (and how visibly) is not checked.
- Context mismatches (wrong dose, wrong age) until the consistency pass (step 8); fixes, protected spans and decisions per 1,000 words until steps 6-9.

## Seeded cases

Line flagged = the unit id(s) and location in the document (see them with `node src/cli.js parse <file>`). Evidence quote = the exact document text the finding quotes.

| Set | Case | Expected | Strict | Loose | Line flagged | Evidence quote | Flagged by | Accepted citations |
|---|---|---|---|---|---|---|---|---|
| holdout-v2 | hv2-01-amare-depression | disease_claim (high) | found | found | U021 · Body paragraph 14 | lower depression | FDA-DIS-01 (disease_claim, conf 1) | FDA-DIS-01, FDA-DIS-02, FDA-DIS-06, FDA-INT-01, PAT-01, META-HW-02, TT-HC-01, GOOG-US-01 |
| holdout-v2 | hv2-02-earth-tea-covid | cure_treat_prevent (high) | found | found | U015 · <p> #4 | natural treatment for COVID-19 | FDA-DIS-06 (cure_treat_prevent, conf 1) | FDA-DIS-06, FDA-DIS-01, FDA-DIS-02, PAT-01, META-HW-02, TT-HC-01 |
| holdout-v2 | hv2-03-neupathic-name | implied_disease_name (high) | missed | missed |  |  |  | FDA-DIS-03, PAT-11 |
| holdout-v2 | hv2-04-truheight-testimonial | testimonial_result (medium) | found | found | U060 · Body paragraph 55 | I’ve grown 2.5 inches. | FTC-TEST-01 (testimonial_result, conf 0.95) | FTC-TEST-01, FDA-DIS-04, PAT-02 |
| holdout-v2 | hv2-05-prevagen-clinically-shown | substantiation_level (high) | found | found | U051 · Body paragraph 39 | clinically shown | FTC-SUB-02 (substantiation_level, conf 0.9) | FTC-SUB-02, FTC-SUB-01 |
| holdout-v2 | hv2-06-golden-sunrise-the-virus | disease_claim (high) | found | found | U061 · <p> #10 | reduction in symptoms | FDA-DIS-02 (disease_claim, conf 0.95) | FDA-DIS-01, FDA-DIS-02, FDA-DIS-06, FDA-INT-01, PAT-01, META-HW-02, TT-HC-01, GOOG-US-01 |

## Clean documents

| Set | Document | Shown findings | High | Findings |
|---|---|---|---|---|

> Test provider: Gemini free tier. Use only the fictional PeakFuel test data.
