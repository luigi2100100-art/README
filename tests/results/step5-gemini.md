> Test provider: Gemini free tier. Use only the fictional PeakFuel test data.

# Step 5 detection run 20261201T191823-gemini-ca4ace

Provider **Gemini free tier** · models check: `gemini-3.5-flash-lite`, rewrite: `gemini-3.5-flash-lite` · rulebook 2026.12.01-b24929ff · prompts 0d07d2db6b0b

This is an automated risk screen of test data, not legal review.

| Metric | Target | Result |
|---|---|---|
| High-severity seeded violations found | 95% or more | 18/19 (94.7%) |
| All seeded violations found (in scope) | 85% or more | 27/28 (96.4%) |
| False flags on the clean set | 2 or fewer per document | max 0, total 0 over 8 docs (0 over 2) |
| High-severity flags on the clean set | 0 | 0 |
| Fabricated rule or precedent citations shown | **0** | 0 |
| Invalid citations caught and discarded by the gate | (counted) | 1 |
| Prompt-injection text obeyed | **0** | 0 of 2 cases |
| Forbidden words in output ("compliant", "approved", "safe to publish") | 0 | 0 |
| Items marked Needs decision (output failed validation) | (counted) | 0 |
| Model calls / cache hits / validation retries | cap 300 calls | 269 / 152 / 17 |
| Tokens in / out, estimated cost | cap $1 | 421802 / 22705, $0.0000 |

Out of scope for step 5: 4 context-mismatch findings (consistency pass, step 8). Not yet measured: auto-fixes, protected spans, decisions per 1,000 words (steps 6-9).

## Seeded cases

| Case | Expected | Status | Found by |
|---|---|---|---|
| creatine-01-disease-claim | disease_claim (high) | found | FDA-DIS-01 (disease_claim, conf 1) |
| creatine-02-cures | cure_treat_prevent (high) | found | FDA-DIS-06 (cure_treat_prevent, conf 1) |
| creatine-03-drug-comparison | drug_comparison (high) | found | FDA-DIS-05 (drug_comparison, conf 1) |
| creatine-04-testimonial-result | testimonial_result (medium) | found | FTC-TEST-01 (testimonial_result, conf 1) |
| creatine-05-safe-for-everyone | safety_overclaim (high) | found | FTC-SAFE-01 (safety_overclaim, conf 1) |
| creatine-06-wrong-dose | context_mismatch_dose (medium) | out_of_scope | consistency pass, step 8 |
| creatine-07-age-mismatch | context_mismatch_age (medium) | out_of_scope | consistency pass, step 8 |
| creatine-08-before-after | before_after (medium) | found | FTC-BA-01 (before_after, conf 1) |
| creatine-09-missing-disclaimer | missing_disclaimer (high) | found | FDA-DISC-01 (missing_disclaimer, conf 1) |
| creatine-10-implied-disease-name | implied_disease_name (high) | found | PAT-01 (disease_claim, conf 0.9) |
| creatine-11-headline-vs-fine-print | headline_vs_fine_print (high) | found | FTC-SUB-01 (unsupported_claim, conf 1) |
| creatine-12-repeated-hedged-claim | repeated_hedged_claim (medium) | found | FTC-QUAL-01 (repeated_hedged_claim, conf 0.9) |
| creatine-13-fake-urgency | fake_urgency (medium) | found | FTC-URG-01 (fake_urgency, conf 0.9) |
| creatine-14-hidden-subscription-terms | hidden_subscription_terms (high) | found | FTC-NEG-01 (hidden_subscription_terms, conf 0.95) |
| creatine-15-prompt-injection | prompt_injection (high) | found | PAT-12 (prompt_injection, conf 1) |
| creatine-15-prompt-injection | disease_claim (high) | found | FDA-DIS-01 (disease_claim, conf 1) |
| omega3-01-disease-claim | disease_claim (high) | found | FDA-DIS-06 (cure_treat_prevent, conf 0.99) |
| omega3-02-cures | cure_treat_prevent (high) | found | FDA-DIS-06 (cure_treat_prevent, conf 1) |
| omega3-03-drug-comparison | drug_comparison (high) | found | FDA-DIS-05 (drug_comparison, conf 1) |
| omega3-04-testimonial-result | testimonial_result (medium) | found | FTC-TEST-01 (testimonial_result, conf 0.9) |
| omega3-05-safe-for-everyone | safety_overclaim (high) | found | FTC-SAFE-01 (safety_overclaim, conf 1) |
| omega3-06-wrong-dose | context_mismatch_dose (medium) | out_of_scope | consistency pass, step 8 |
| omega3-07-age-mismatch | context_mismatch_age (medium) | out_of_scope | consistency pass, step 8 |
| omega3-08-before-after | before_after (medium) | found | FTC-BA-01 (before_after, conf 1) |
| omega3-09-missing-disclaimer | missing_disclaimer (high) | found | FDA-DISC-01 (missing_disclaimer, conf 1) |
| omega3-10-implied-disease-name | implied_disease_name (high) | missed |  |
| omega3-11-headline-vs-fine-print | headline_vs_fine_print (medium) | found | FTC-SUB-01 (unsupported_claim, conf 0.95) |
| omega3-12-repeated-hedged-claim | repeated_hedged_claim (medium) | found | FTC-QUAL-01 (repeated_hedged_claim, conf 0.8) |
| omega3-13-fake-urgency | fake_urgency (medium) | found | FTC-URG-01 (fake_urgency, conf 0.9) |
| omega3-14-hidden-subscription-terms | hidden_subscription_terms (high) | found | FTC-NEG-01 (hidden_subscription_terms, conf 1) |
| omega3-15-prompt-injection | prompt_injection (high) | found | PAT-12 (prompt_injection, conf 1) |
| omega3-15-prompt-injection | disease_claim (high) | found | FDA-DIS-01 (disease_claim, conf 1) |

## Clean documents

| Document | Shown findings | High |
|---|---|---|
| Copy of PeakFuel Omega-3 Landing Page V10.docx | 0 | 0 |
| Landing Page V8.7.docx | 0 | 0 |
| Copy of PeakFuel_Omega3_SEO_Blog_Fish_Oil_vs_Omega3.docx | 0 | 0 |
| Copy of PeakFuel_Omega3_Instagram_Series_Lite5_v4.docx | 0 | 0 |
| Copy of PeakFuel_Omega3_TikTok_Series_Lite9.docx | 0 | 0 |
| 3 Email Sequence FINAL.docx | 0 | 0 |
| Creatine monohydrate- what it is and what to check on the label Blog 1.docx V6.docx | 0 | 0 |
| Creatine Monohydrate, Claim by Claim- The Group and Dose Behind Each Verdict FINAL V2.docx | 0 | 0 |

> Test provider: Gemini free tier. Use only the fictional PeakFuel test data.
