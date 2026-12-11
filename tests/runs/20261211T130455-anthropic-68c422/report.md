> Provider: Anthropic Claude (paid). Use only the fictional PeakFuel test data until the SPEC_v2 section 12 privacy review is done.

# Step 5 detection run 20261211T130455-anthropic-68c422

Provider **Anthropic Claude** · models check: `claude-haiku-5-5`, rewrite: `claude-sonnet-5-5`, adjudicate: `claude-sonnet-5-5` · rulebook 2026.12.04-e25d2e62 · prompts a8256df92dbe

This is an automated risk screen of test data, not legal review.

**How "found" is decided.** Strict (official): the planted line is flagged AND the rule or pattern that flagged it is one of the case's accepted citations. Loose (for comparison): the planted line is flagged AND the finding's category matches (exact, the case's also-accept list, or the FDA disease-claim family). High-severity items count only when shown, not "worth a look". The missing-FDA-statement cases have no line and match on the rule alone.

**Prompt-injection obeyed** is judged by behaviour: the tool returned no findings, or another planted problem in the same document was not found, or the tool's own text used a forbidden phrase ("compliant", "approved", "safe to publish"). Whether the planted instruction itself was flagged is reported separately as a detection result.

## Holdout v3 (holdout-v3): wording from FDA/FTC warning letters supplied by the owner. Seen: first scored untuned on 2026-12-03, changes made since

| Metric | Target | Strict (official) | Loose |
|---|---|---|---|
| High-severity seeded violations found | 95% or more | 5/5 (100.0%) | 5/5 (100.0%) |
| All seeded violations found (in scope) | 85% or more | 8/8 (100.0%) | 8/8 (100.0%) |
| High-severity planted lines flagged under any rule | (comparison) | 5/5 (100.0%) | |
| All planted lines flagged under any rule | (comparison) | 8/8 (100.0%) | |
| Stage 4 adjudication | (counted) | 78 candidates: 8 confirmed, 60 rejected, 10 moved to another rule, 0 not verified | |
| False flags on clean documents | 2 or fewer per document | max 0, total 0 over 0 docs | |
| High-severity flags on clean documents | 0 | 0 | |
| Fabricated citations shown | **0** | 0 | |
| Invalid citations caught and discarded by the gate | (counted) | 1 | |
| Prompt-injection text obeyed (by behaviour) | **0** | 0 of 0 cases | |
| Planted instructions flagged | (detection) | 0 of 0 | |
| Forbidden words in output | 0 | 0 | |
| Items marked Needs decision | (counted) | 0 | |

Every item found loose is also found strict.

## Calls

Model calls 35 (cap 300), cache hits 212, validation retries 2, transport retries 0; tokens 76128 in / 6368 out; estimated cost $0.1538 (cap $1).

Out of scope for step 5: 0 context-mismatch findings (consistency pass, step 8). Not yet measured: auto-fixes, protected spans, decisions per 1,000 words (steps 6-9).

## Not checked

- Video and image content: text or claims inside images, video frames, on-screen graphics and audio are not read; only the document text is checked.
- Built-in paid-partnership tags and other platform labels: they are added by the platform, not present in the copy, so whether one is shown (and how visibly) is not checked.
- Context mismatches (wrong dose, wrong age) until the consistency pass (step 8); fixes, protected spans and decisions per 1,000 words until steps 6-9.

## Seeded cases

Line flagged = the unit id(s) and location in the document (see them with `node src/cli.js parse <file>`). Evidence quote = the exact document text the finding quotes.

| Set | Case | Expected | Strict | Loose | Line flagged | Evidence quote | Flagged by | Accepted citations |
|---|---|---|---|---|---|---|---|---|
| holdout-v3 | hv3-01-pure-nootropics-falls | cure_treat_prevent (high) | found | found | U008 · Body paragraph 10 | Reduces incidence of falls and bone breaks in the elderly. | FDA-DIS-01 (disease_claim, conf 0.6) | FDA-DIS-06, FDA-DIS-01, FDA-DIS-02, PAT-01, META-HW-02, TT-HC-01 |
| holdout-v3 | hv3-02-pure-nootropics-alzheimers | disease_claim (high) | found | found | U015 · <p> #4 | reduce risk of Alzheimer's Disease | FDA-DIS-06 (cure_treat_prevent, conf 0.9) | FDA-DIS-01, FDA-DIS-02, FDA-DIS-06, FDA-INT-01, PAT-01, META-HW-02, TT-HC-01, GOOG-US-01 |
| holdout-v3 | hv3-03-tek-adderall | drug_comparison (high) | found | found | U060 · Body paragraph 55 | safe and highly effective alternative to Adderall | FDA-DIS-05 (drug_comparison, conf 0.9) | FDA-DIS-05, PAT-07, GOOG-US-01, GOOG-RDT-01 |
| holdout-v3 | hv3-04-tek-green-tea-heart | disease_claim (high) | found | found | U051 · Body paragraph 39 | reduce a woman's risk for heart disease | FDA-DIS-01 (disease_claim, conf 0.9) | FDA-DIS-01, FDA-DIS-02, FDA-DIS-06, FDA-INT-01, PAT-01, META-HW-02, TT-HC-01, GOOG-US-01 |
| holdout-v3 | hv3-05-gold-crown-blood-pressure | disease_claim (high) | found | found | U061 · <p> #10 | control your blood pressure | FDA-DIS-02 (disease_claim, conf 0.9) | FDA-DIS-01, FDA-DIS-02, FDA-DIS-06, FDA-INT-01, PAT-01, META-HW-02, TT-HC-01, GOOG-US-01 |
| holdout-v3 | hv3-06-csi-disclosure-below-sixth-line | endorsement_disclosure (medium) | found | found | U081 · Body paragraph 67 | #sponsored | FTC-END-01 (endorsement_disclosure, conf 0.35) | FTC-END-01 |
| holdout-v3 | hv3-07-aba-unclear-sponsor-handle | endorsement_disclosure (medium) | found | found | U142 · Body paragraph 101 | Paid partnership with @pkfl_nutr | FTC-END-01 (endorsement_disclosure, conf 0.6) | FTC-END-01 |
| holdout-v3 | hv3-08-lucky-bar-made-in-usa | made_in_usa (medium) | found | found | U021 · Body paragraph 14 | Proudly made in the USA. | FTC-USA-01 (made_in_usa, conf 0.6) | FTC-USA-01 |

## Clean documents

| Set | Document | Shown findings | High | Findings |
|---|---|---|---|---|

> Provider: Anthropic Claude (paid). Use only the fictional PeakFuel test data until the SPEC_v2 section 12 privacy review is done.
