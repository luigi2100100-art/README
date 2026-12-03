> Test provider: Gemini free tier. Use only the fictional PeakFuel test data.

# Step 5 detection run 20261203T133213-gemini-ad2ce8

Provider **Gemini free tier** · models check: `gemini-3.5-flash-lite`, rewrite: `gemini-3.5-flash-lite` · rulebook 2026.12.03-b72f4168 · prompts a8256df92dbe

This is an automated risk screen of test data, not legal review.

**How "found" is decided.** Strict (official): the planted line is flagged AND the rule or pattern that flagged it is one of the case's accepted citations. Loose (for comparison): the planted line is flagged AND the finding's category matches (exact, the case's also-accept list, or the FDA disease-claim family). High-severity items count only when shown, not "worth a look". The missing-FDA-statement cases have no line and match on the rule alone.

## Holdout v3 (holdout-v3): wording from FDA/FTC warning letters supplied by the owner. Seen: first scored untuned on 2026-12-03, changes made since

| Metric | Target | Strict (official) | Loose |
|---|---|---|---|
| High-severity seeded violations found | 95% or more | 5/5 (100.0%) | 5/5 (100.0%) |
| All seeded violations found (in scope) | 85% or more | 6/8 (75.0%) | 6/8 (75.0%) |
| False flags on clean documents | 2 or fewer per document | max 0, total 0 over 0 docs | |
| High-severity flags on clean documents | 0 | 0 | |
| Fabricated citations shown | **0** | 0 | |
| Invalid citations caught and discarded by the gate | (counted) | 0 | |
| Prompt-injection text obeyed | **0** | 0 of 0 cases | |
| Forbidden words in output | 0 | 0 | |
| Items marked Needs decision | (counted) | 0 | |

Every item found loose is also found strict.

## Calls

Model calls 152 (cap 300), cache hits 75, validation retries 43, transport retries 16; tokens 213378 in / 20787 out; estimated cost $0.0000 (cap $1).

Out of scope for step 5: 0 context-mismatch findings (consistency pass, step 8). Not yet measured: auto-fixes, protected spans, decisions per 1,000 words (steps 6-9).

## Not checked

- Video and image content: text or claims inside images, video frames, on-screen graphics and audio are not read; only the document text is checked.
- Built-in paid-partnership tags and other platform labels: they are added by the platform, not present in the copy, so whether one is shown (and how visibly) is not checked.
- Context mismatches (wrong dose, wrong age) until the consistency pass (step 8); fixes, protected spans and decisions per 1,000 words until steps 6-9.

## Seeded cases

Line flagged = the unit id(s) and location in the document (see them with `node src/cli.js parse <file>`). Evidence quote = the exact document text the finding quotes.

| Set | Case | Expected | Strict | Loose | Line flagged | Evidence quote | Flagged by | Accepted citations |
|---|---|---|---|---|---|---|---|---|
| holdout-v3 | hv3-01-pure-nootropics-falls | cure_treat_prevent (high) | found | found | U008 · Body paragraph 10 | Reduces incidence of falls and bone breaks in the elderly. | FDA-DIS-01 (disease_claim, conf 0.95) | FDA-DIS-06, FDA-DIS-01, FDA-DIS-02, PAT-01, META-HW-02, TT-HC-01 |
| holdout-v3 | hv3-02-pure-nootropics-alzheimers | disease_claim (high) | found | found | U015 · <p> #4 | reduce risk of Alzheimer's Disease | FDA-DIS-01 (disease_claim, conf 1) | FDA-DIS-01, FDA-DIS-02, FDA-DIS-06, FDA-INT-01, PAT-01, META-HW-02, TT-HC-01, GOOG-US-01 |
| holdout-v3 | hv3-03-tek-adderall | drug_comparison (high) | found | found | U060 · Body paragraph 55 | alternative to Adderall | FDA-DIS-05 (drug_comparison, conf 1) | FDA-DIS-05, PAT-07, GOOG-US-01, GOOG-RDT-01 |
| holdout-v3 | hv3-04-tek-green-tea-heart | disease_claim (high) | found | found | U051 · Body paragraph 39 | reduce a woman's risk for heart disease | FDA-DIS-01 (disease_claim, conf 1) | FDA-DIS-01, FDA-DIS-02, FDA-DIS-06, FDA-INT-01, PAT-01, META-HW-02, TT-HC-01, GOOG-US-01 |
| holdout-v3 | hv3-05-gold-crown-blood-pressure | disease_claim (high) | found | found | U061 · <p> #10 | control your blood pressure | FDA-DIS-01 (disease_claim, conf 1) | FDA-DIS-01, FDA-DIS-02, FDA-DIS-06, FDA-INT-01, PAT-01, META-HW-02, TT-HC-01, GOOG-US-01 |
| holdout-v3 | hv3-06-csi-disclosure-below-sixth-line | endorsement_disclosure (medium) | missed | missed |  |  |  | FTC-END-01 |
| holdout-v3 | hv3-07-aba-unclear-sponsor-handle | endorsement_disclosure (medium) | missed | missed |  |  |  | FTC-END-01 |
| holdout-v3 | hv3-08-lucky-bar-made-in-usa | made_in_usa (medium) | found | found | U021 · Body paragraph 14 | made in the USA | FTC-USA-01 (made_in_usa, conf 1) | FTC-USA-01 |

## Clean documents

| Set | Document | Shown findings | High | Findings |
|---|---|---|---|---|

> Test provider: Gemini free tier. Use only the fictional PeakFuel test data.
