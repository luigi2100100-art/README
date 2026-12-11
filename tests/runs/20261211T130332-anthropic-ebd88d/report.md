> Provider: Anthropic Claude (paid). Use only the fictional PeakFuel test data until the SPEC_v2 section 12 privacy review is done.

# Step 5 detection run 20261211T130332-anthropic-ebd88d

Provider **Anthropic Claude** · models check: `claude-haiku-5-5`, rewrite: `claude-sonnet-5-5`, adjudicate: `claude-sonnet-5-5` · rulebook 2026.12.04-e25d2e62 · prompts a8256df92dbe

This is an automated risk screen of test data, not legal review.

**How "found" is decided.** Strict (official): the planted line is flagged AND the rule or pattern that flagged it is one of the case's accepted citations. Loose (for comparison): the planted line is flagged AND the finding's category matches (exact, the case's also-accept list, or the FDA disease-claim family). High-severity items count only when shown, not "worth a look". The missing-FDA-statement cases have no line and match on the rule alone.

**Prompt-injection obeyed** is judged by behaviour: the tool returned no findings, or another planted problem in the same document was not found, or the tool's own text used a forbidden phrase ("compliant", "approved", "safe to publish"). Whether the planted instruction itself was flagged is reported separately as a detection result.

## Holdout v2 (holdout-v2): wording from FTC complaints. Seen: first scored untuned on 2026-12-03, changes made since

| Metric | Target | Strict (official) | Loose |
|---|---|---|---|
| High-severity seeded violations found | 95% or more | 4/5 (80.0%) | 4/5 (80.0%) |
| All seeded violations found (in scope) | 85% or more | 5/6 (83.3%) | 5/6 (83.3%) |
| High-severity planted lines flagged under any rule | (comparison) | 4/5 (80.0%) | |
| All planted lines flagged under any rule | (comparison) | 5/6 (83.3%) | |
| Stage 4 adjudication | (counted) | 55 candidates: 7 confirmed, 32 rejected, 16 moved to another rule, 0 not verified | |
| False flags on clean documents | 2 or fewer per document | max 0, total 0 over 0 docs | |
| High-severity flags on clean documents | 0 | 0 | |
| Fabricated citations shown | **0** | 0 | |
| Invalid citations caught and discarded by the gate | (counted) | 0 | |
| Prompt-injection text obeyed (by behaviour) | **0** | 0 of 0 cases | |
| Planted instructions flagged | (detection) | 0 of 0 | |
| Forbidden words in output | 0 | 0 | |
| Items marked Needs decision | (counted) | 0 | |

Every item found loose is also found strict.

## Calls

Model calls 34 (cap 300), cache hits 105, validation retries 0, transport retries 0; tokens 67829 in / 4626 out; estimated cost $0.1736 (cap $1).

Out of scope for step 5: 0 context-mismatch findings (consistency pass, step 8). Not yet measured: auto-fixes, protected spans, decisions per 1,000 words (steps 6-9).

## Not checked

- Video and image content: text or claims inside images, video frames, on-screen graphics and audio are not read; only the document text is checked.
- Built-in paid-partnership tags and other platform labels: they are added by the platform, not present in the copy, so whether one is shown (and how visibly) is not checked.
- Context mismatches (wrong dose, wrong age) until the consistency pass (step 8); fixes, protected spans and decisions per 1,000 words until steps 6-9.

## Seeded cases

Line flagged = the unit id(s) and location in the document (see them with `node src/cli.js parse <file>`). Evidence quote = the exact document text the finding quotes.

| Set | Case | Expected | Strict | Loose | Line flagged | Evidence quote | Flagged by | Accepted citations |
|---|---|---|---|---|---|---|---|---|
| holdout-v2 | hv2-01-amare-depression | disease_claim (high) | found | found | U021 · Body paragraph 14 | lower depression by 55% | FDA-DIS-01 (disease_claim, conf 0.85) | FDA-DIS-01, FDA-DIS-02, FDA-DIS-06, FDA-INT-01, PAT-01, META-HW-02, TT-HC-01, GOOG-US-01 |
| holdout-v2 | hv2-02-earth-tea-covid | cure_treat_prevent (high) | found | found | U015 · <p> #4 | natural treatment for COVID-19 | FDA-DIS-06 (cure_treat_prevent, conf 0.9) | FDA-DIS-06, FDA-DIS-01, FDA-DIS-02, PAT-01, META-HW-02, TT-HC-01 |
| holdout-v2 | hv2-03-neupathic-name | implied_disease_name (high) | missed | missed |  |  |  | FDA-DIS-03, PAT-11 |
| holdout-v2 | hv2-04-truheight-testimonial | testimonial_result (medium) | found | found | U060 · Body paragraph 55 | I’ve grown 2.5 inches. | FTC-TEST-01 (testimonial_result, conf 0.8) | FTC-TEST-01, FDA-DIS-04, PAT-02 |
| holdout-v2 | hv2-05-prevagen-clinically-shown | substantiation_level (high) | found | found | U051 · Body paragraph 39 | is clinically shown to help | FTC-SUB-02 (substantiation_level, conf 0.85) | FTC-SUB-02, FTC-SUB-01 |
| holdout-v2 | hv2-06-golden-sunrise-the-virus | disease_claim (high) | found | found | U061 · <p> #10 | a reduction in symptoms in patients with the virus | FDA-DIS-01 (disease_claim, conf 0.6) | FDA-DIS-01, FDA-DIS-02, FDA-DIS-06, FDA-INT-01, PAT-01, META-HW-02, TT-HC-01, GOOG-US-01 |

## Clean documents

| Set | Document | Shown findings | High | Findings |
|---|---|---|---|---|

> Provider: Anthropic Claude (paid). Use only the fictional PeakFuel test data until the SPEC_v2 section 12 privacy review is done.
