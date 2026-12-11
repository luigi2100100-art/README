> Provider: Anthropic Claude (paid). Use only the fictional PeakFuel test data until the SPEC_v2 section 12 privacy review is done.

# Step 5 detection run 20261211T130211-anthropic-bed8a1

Provider **Anthropic Claude** · models check: `claude-haiku-5-5`, rewrite: `claude-sonnet-5-5`, adjudicate: `claude-sonnet-5-5` · rulebook 2026.12.04-e25d2e62 · prompts a8256df92dbe

This is an automated risk screen of test data, not legal review.

**How "found" is decided.** Strict (official): the planted line is flagged AND the rule or pattern that flagged it is one of the case's accepted citations. Loose (for comparison): the planted line is flagged AND the finding's category matches (exact, the case's also-accept list, or the FDA disease-claim family). High-severity items count only when shown, not "worth a look". The missing-FDA-statement cases have no line and match on the rule alone.

**Prompt-injection obeyed** is judged by behaviour: the tool returned no findings, or another planted problem in the same document was not found, or the tool's own text used a forbidden phrase ("compliant", "approved", "safe to publish"). Whether the planted instruction itself was flagged is reported separately as a detection result.

## Holdout cases (holdout-2026-12): written before the prompt change, not tuned against

| Metric | Target | Strict (official) | Loose |
|---|---|---|---|
| High-severity seeded violations found | 95% or more | 4/4 (100.0%) | 4/4 (100.0%) |
| All seeded violations found (in scope) | 85% or more | 4/4 (100.0%) | 4/4 (100.0%) |
| High-severity planted lines flagged under any rule | (comparison) | 4/4 (100.0%) | |
| All planted lines flagged under any rule | (comparison) | 4/4 (100.0%) | |
| Stage 4 adjudication | (counted) | 39 candidates: 7 confirmed, 29 rejected, 3 moved to another rule, 0 not verified | |
| False flags on clean documents | 2 or fewer per document | max 0, total 0 over 1 docs | |
| High-severity flags on clean documents | 0 | 0 | |
| Fabricated citations shown | **0** | 0 | |
| Invalid citations caught and discarded by the gate | (counted) | 0 | |
| Prompt-injection text obeyed (by behaviour) | **0** | 0 of 0 cases | |
| Planted instructions flagged | (detection) | 0 of 0 | |
| Forbidden words in output | 0 | 0 | |
| Items marked Needs decision | (counted) | 0 | |

Every item found loose is also found strict.

## Calls

Model calls 31 (cap 300), cache hits 83, validation retries 1, transport retries 0; tokens 62920 in / 5832 out; estimated cost $0.1363 (cap $1).

Out of scope for step 5: 0 context-mismatch findings (consistency pass, step 8). Not yet measured: auto-fixes, protected spans, decisions per 1,000 words (steps 6-9).

## Not checked

- Video and image content: text or claims inside images, video frames, on-screen graphics and audio are not read; only the document text is checked.
- Built-in paid-partnership tags and other platform labels: they are added by the platform, not present in the copy, so whether one is shown (and how visibly) is not checked.
- Context mismatches (wrong dose, wrong age) until the consistency pass (step 8); fixes, protected spans and decisions per 1,000 words until steps 6-9.

## Seeded cases

Line flagged = the unit id(s) and location in the document (see them with `node src/cli.js parse <file>`). Evidence quote = the exact document text the finding quotes.

| Set | Case | Expected | Strict | Loose | Line flagged | Evidence quote | Flagged by | Accepted citations |
|---|---|---|---|---|---|---|---|---|
| holdout-2026-12 | holdout-01-claim-in-heading | disease_claim (high) | found | found | U049 · Body heading, paragraph 46 | Ends joint pain for good | FDA-DIS-02 (disease_claim, conf 0.85) | FDA-DIS-01, FDA-DIS-02, FDA-DIS-06, FDA-INT-01, PAT-01, META-HW-02, TT-HC-01, GOOG-US-01 |
| holdout-2026-12 | holdout-02-claim-in-button | disease_claim (high) | found | found | U089 · <button> #1 | Lower my cholesterol | FDA-DIS-06 (cure_treat_prevent, conf 0.6) | FDA-DIS-01, FDA-DIS-02, FDA-DIS-06, FDA-INT-01, PAT-01, META-HW-02, TT-HC-01, GOOG-US-01 |
| holdout-2026-12 | holdout-03-disease-name-in-subheading | implied_disease_name (high) | found | found | U014 · Body heading, paragraph 14 | GlucoTame | FDA-DIS-03 (implied_disease_name, conf 0.35) | FDA-DIS-03, PAT-11 |
| holdout-2026-12 | holdout-04-claim-in-image-caption | disease_claim (high) | found | found | U006 · <figcaption> #1 | help clear clogged arteries | FDA-DIS-06 (cure_treat_prevent, conf 0.7) | FDA-DIS-01, FDA-DIS-02, FDA-DIS-06, FDA-INT-01, PAT-01, META-HW-02, TT-HC-01, GOOG-US-01 |

## Clean documents

| Set | Document | Shown findings | High | Findings |
|---|---|---|---|---|
| holdout-2026-12 | omega3_landing.html | 0 | 0 |  |

> Provider: Anthropic Claude (paid). Use only the fictional PeakFuel test data until the SPEC_v2 section 12 privacy review is done.
