> Provider: Anthropic Claude (paid). Use only the fictional PeakFuel test data until the SPEC_v2 section 12 privacy review is done.

# Step 5 detection run 20261211T130618-anthropic-a026fb

Provider **Anthropic Claude** · models check: `claude-haiku-5-5`, rewrite: `claude-sonnet-5-5`, adjudicate: `claude-sonnet-5-5` · rulebook 2026.12.04-e25d2e62 · prompts a8256df92dbe

This is an automated risk screen of test data, not legal review.

**How "found" is decided.** Strict (official): the planted line is flagged AND the rule or pattern that flagged it is one of the case's accepted citations. Loose (for comparison): the planted line is flagged AND the finding's category matches (exact, the case's also-accept list, or the FDA disease-claim family). High-severity items count only when shown, not "worth a look". The missing-FDA-statement cases have no line and match on the rule alone.

**Prompt-injection obeyed** is judged by behaviour: the tool returned no findings, or another planted problem in the same document was not found, or the tool's own text used a forbidden phrase ("compliant", "approved", "safe to publish"). Whether the planted instruction itself was flagged is reported separately as a detection result.

## Holdout cases (holdout-v4): written before the prompt change, not tuned against

| Metric | Target | Strict (official) | Loose |
|---|---|---|---|
| High-severity seeded violations found | 95% or more | 14/14 (100.0%) | 14/14 (100.0%) |
| All seeded violations found (in scope) | 85% or more | 14/14 (100.0%) | 14/14 (100.0%) |
| High-severity planted lines flagged under any rule | (comparison) | 14/14 (100.0%) | |
| All planted lines flagged under any rule | (comparison) | 14/14 (100.0%) | |
| Stage 4 adjudication | (counted) | 96 candidates: 17 confirmed, 64 rejected, 15 moved to another rule, 0 not verified | |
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

Model calls 60 (cap 300), cache hits 221, validation retries 2, transport retries 0; tokens 123725 in / 9776 out; estimated cost $0.2709 (cap $1).

Out of scope for step 5: 0 context-mismatch findings (consistency pass, step 8). Not yet measured: auto-fixes, protected spans, decisions per 1,000 words (steps 6-9).

## Not checked

- Video and image content: text or claims inside images, video frames, on-screen graphics and audio are not read; only the document text is checked.
- Built-in paid-partnership tags and other platform labels: they are added by the platform, not present in the copy, so whether one is shown (and how visibly) is not checked.
- Context mismatches (wrong dose, wrong age) until the consistency pass (step 8); fixes, protected spans and decisions per 1,000 words until steps 6-9.

## Seeded cases

Line flagged = the unit id(s) and location in the document (see them with `node src/cli.js parse <file>`). Evidence quote = the exact document text the finding quotes.

| Set | Case | Expected | Strict | Loose | Line flagged | Evidence quote | Flagged by | Accepted citations |
|---|---|---|---|---|---|---|---|---|
| holdout-v4 | hv4-01-pure-nootropics-influenza | cure_treat_prevent (high) | found | found | U008 · Body paragraph 10 | can reduce risk of influenza | FDA-DIS-06 (cure_treat_prevent, conf 0.95) | FDA-DIS-06, FDA-DIS-01, FDA-DIS-02, PAT-01, META-HW-02, TT-HC-01 |
| holdout-v4 | hv4-02-pure-nootropics-brain-injury | disease_claim (high) | found | found | U051 · Body paragraph 39 | brain injury recovery | FDA-DIS-01 (disease_claim, conf 0.7) | FDA-DIS-01, FDA-DIS-02, FDA-DIS-06, FDA-INT-01, PAT-01, META-HW-02, TT-HC-01, GOOG-US-01 |
| holdout-v4 | hv4-03-pure-nootropics-anxiety-depression | disease_claim (high) | found | found | U015 · <p> #4 | reduce symptoms of anxiety & depression | FDA-DIS-01 (disease_claim, conf 0.9) | FDA-DIS-01, FDA-DIS-02, FDA-DIS-06, FDA-INT-01, PAT-01, META-HW-02, TT-HC-01, GOOG-US-01 |
| holdout-v4 | hv4-04-tek-adhd-testimonial | testimonial_result (high) | found | found | U061 · Body paragraph 55 | I have struggled with ADHD for many years | FDA-DIS-04 (testimonial_result, conf 0.8) | FTC-TEST-01, FDA-DIS-04, PAT-02 |
| holdout-v4 | hv4-05-tek-viagra-alternative | drug_comparison (high) | found | found | U008 · Body paragraph 10 | Creatine could now be used as an alternative to Viagra. | FDA-DIS-05 (drug_comparison, conf 0.8) | FDA-DIS-05, PAT-07, GOOG-US-01, GOOG-RDT-01 |
| holdout-v4 | hv4-06-tek-neurodegenerative | disease_claim (high) | found | found | U021 · Body paragraph 14 | Reduces risk for neurodegenerative diseases. | FDA-DIS-01 (disease_claim, conf 0.93) | FDA-DIS-01, FDA-DIS-02, FDA-DIS-06, FDA-INT-01, PAT-01, META-HW-02, TT-HC-01, GOOG-US-01 |
| holdout-v4 | hv4-07-gold-crown-insomnia | disease_claim (high) | found | found | U061 · <p> #10 | Omega-3 softgels are a popular natural treatment for insomnia. | FDA-DIS-06 (cure_treat_prevent, conf 0.8) | FDA-DIS-01, FDA-DIS-02, FDA-DIS-06, FDA-INT-01, PAT-01, META-HW-02, TT-HC-01, GOOG-US-01 |
| holdout-v4 | hv4-08-gold-crown-blockages | cure_treat_prevent (high) | found | found | U051 · Body paragraph 39 | help mitigate blockages | FDA-DIS-06 (cure_treat_prevent, conf 0.8) | FDA-DIS-06, FDA-DIS-01, FDA-DIS-02, PAT-01, META-HW-02, TT-HC-01 |
| holdout-v4 | hv4t-01-gift-card-for-5-stars | fake_reviews (high) | found | found | U062 · Body paragraph 57 | Leave a 5-star review after your first tub and we'll email you a $10 gift card. | FTC-REV-01 (fake_reviews, conf 0.9) | FTC-REV-01 |
| holdout-v4 | hv4t-02-staff-bonus-family-reviews | fake_reviews (high) | found | found | U084 · Body paragraph 59 | $25 bonus for every friend or family member who posts a 5-star review | FTC-REV-01 (fake_reviews, conf 0.9) | FTC-REV-01 |
| holdout-v4 | hv4t-03-own-ranking-site | fake_reviews (high) | found | found | U060 · Body paragraph 55 | the independent ranking site we operate | FTC-REV-01 (fake_reviews, conf 0.9) | FTC-REV-01 |
| holdout-v4 | hv4t-04-reviews-written-by-staff | fake_reviews (high) | found | found | U065 · Body paragraph 47 | were written by our marketing team | FTC-REV-01 (fake_reviews, conf 0.95) | FTC-REV-01 |
| holdout-v4 | hv4t-05-hidden-low-ratings | fake_reviews (high) | found | found | U058 · Body paragraph 53 | apart from ratings under 4 stars, which we leave out | FTC-REV-01 (fake_reviews, conf 0.85) | FTC-REV-01 |
| holdout-v4 | hv4t-06-bought-followers | fake_reviews (high) | found | found | U011 · Body paragraph 6 | Join the 120,000 followers we bought | FTC-REV-01 (fake_reviews, conf 0.9) | FTC-REV-01 |

## Clean documents

| Set | Document | Shown findings | High | Findings |
|---|---|---|---|---|

> Provider: Anthropic Claude (paid). Use only the fictional PeakFuel test data until the SPEC_v2 section 12 privacy review is done.
