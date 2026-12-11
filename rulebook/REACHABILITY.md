# Rule reachability

Generated from `src/detect/detect.js` by `node src/cli.js reachability` (rulebook 2026.12.04-1f102294). A test fails if this file is out of date or any rule is unreachable.

"Always sent" means the rule reaches the model whenever that pass runs on a document of a listed channel. "May be sent" means it is offered when a matching claim is found, subject to the slot limit.

Unreachable rules: none.

| Id | Kind | Category | Channels | Always sent by | May be sent by |
|---|---|---|---|---|---|
| FDA-SF-01 | rule | structure_function | landing_page, email, blog, ad_meta, ad_tiktok, ad_google | - | pass 2: retrieved by category for claim type "structure_function" (competes for 8 slots) |
| FDA-DIS-01 | rule | disease_claim | landing_page, email, blog, ad_meta, ad_tiktok, ad_google | pass 2: main rule for claim type "disease"; pass 5: whole-document check (every document) | pass 2: retrieved by category for claim type "disease" (competes for 8 slots); pass 2: product-name check (headings, names, buttons, captions, unfamiliar product names) |
| FDA-DIS-02 | rule | disease_claim | landing_page, email, blog, ad_meta, ad_tiktok, ad_google | - | pass 2: retrieved by category for claim type "disease" (competes for 8 slots); pass 2: product-name check (headings, names, buttons, captions, unfamiliar product names) |
| FDA-DIS-03 | rule | implied_disease_name | landing_page, email, blog, ad_meta, ad_tiktok, ad_google | pass 5: whole-document check (every document) | pass 2: product-name check (headings, names, buttons, captions, unfamiliar product names) |
| FDA-DIS-04 | rule | testimonial_result | landing_page, email, blog, ad_meta, ad_tiktok, ad_google | pass 5: whole-document check (every document) | pass 2: retrieved by category for claim type "testimonial" (competes for 8 slots) |
| FDA-DIS-05 | rule | drug_comparison | landing_page, email, blog, ad_meta, ad_tiktok, ad_google | pass 2: main rule for claim type "comparative" | pass 2: retrieved by category for claim type "disease", "comparative" (competes for 8 slots) |
| FDA-DIS-06 | rule | cure_treat_prevent | landing_page, email, blog, ad_meta, ad_tiktok, ad_google | - | pass 2: retrieved by category for claim type "disease" (competes for 8 slots); pass 2: product-name check (headings, names, buttons, captions, unfamiliar product names) |
| FDA-DISC-01 | rule | missing_disclaimer | landing_page, email, blog, ad_meta, ad_tiktok, ad_google | code: required statement, word for word (every document with a health claim) | - |
| FDA-DISC-02 | rule | disclaimer_placement | landing_page, email, blog, ad_meta, ad_tiktok, ad_google | pass 5: whole-document check (every document) | - |
| FDA-INT-01 | rule | disease_claim | landing_page, email, blog, ad_meta, ad_tiktok, ad_google | - | pass 2: retrieved by category for claim type "disease" (competes for 8 slots); pass 2: product-name check (headings, names, buttons, captions, unfamiliar product names) |
| FDA-ING-01 | rule | ingredient_status | landing_page, email, blog, ad_meta, ad_tiktok, ad_google | - | pass 2: retrieved by category for claim type "structure_function" (competes for 8 slots) |
| FTC-SUB-01 | rule | unsupported_claim | landing_page, email, blog, ad_meta, ad_tiktok, ad_google | pass 2: main rule for claim type "structure_function"; pass 2: main rule for claim type "population"; pass 2: main rule for claim type "other" | pass 2: retrieved by category for claim type "structure_function", "comparative", "population", "other" (competes for 8 slots) |
| FTC-SUB-02 | rule | substantiation_level | landing_page, email, blog, ad_meta, ad_tiktok, ad_google | pass 2: main rule for claim type "scientific_support" | pass 2: retrieved by category for claim type "scientific_support" (competes for 8 slots) |
| FTC-SUB-03 | rule | study_mismatch | landing_page, email, blog, ad_meta, ad_tiktok, ad_google | pass 2: main rule for claim type "dose" | pass 2: retrieved by category for claim type "scientific_support", "dose" (competes for 8 slots) |
| FTC-NET-01 | rule | implied_claim | landing_page, email, blog, ad_meta, ad_tiktok, ad_google | - | pass 2: retrieved by category for claim type "structure_function" (competes for 8 slots) |
| FTC-QUAL-01 | rule | repeated_hedged_claim | landing_page, email, blog, ad_meta, ad_tiktok, ad_google | pass 5: whole-document check (every document) | - |
| FTC-DISC-01 | rule | headline_vs_fine_print | landing_page, email, blog, ad_meta, ad_tiktok, ad_google | pass 5: whole-document check (every document); pass 5a: headline vs fine print (when both are present) | - |
| FTC-SAFE-01 | rule | safety_overclaim | landing_page, email, blog, ad_meta, ad_tiktok, ad_google | pass 2: main rule for claim type "safety"; pass 5: whole-document check (every document) | pass 2: retrieved by category for claim type "safety" (competes for 8 slots) |
| FTC-TEST-01 | rule | testimonial_result | landing_page, email, blog, ad_meta, ad_tiktok, ad_google | pass 2: main rule for claim type "testimonial" | pass 2: retrieved by category for claim type "testimonial" (competes for 8 slots) |
| FTC-BA-01 | rule | before_after | landing_page, email, blog, ad_meta, ad_tiktok, ad_google | pass 5: whole-document check (every document) | pass 2: retrieved by category for claim type "testimonial" (competes for 8 slots) |
| FTC-END-01 | rule | endorsement_disclosure | landing_page, email, blog, ad_meta, ad_tiktok, ad_google | pass 2: main rule for claim type "endorsement"; pass 5: whole-document check (every document) | pass 2: retrieved by category for claim type "endorsement" (competes for 8 slots) |
| FTC-END-02 | rule | expert_endorsement | landing_page, email, blog, ad_meta, ad_tiktok, ad_google | - | pass 2: retrieved by category for claim type "endorsement" (competes for 8 slots) |
| FTC-REV-01 | rule | fake_reviews | landing_page, email, blog, ad_meta, ad_tiktok, ad_google | - | pass 2: retrieved by category for claim type "testimonial", "endorsement", "offer_terms" (competes for 8 slots) |
| FTC-TRAD-01 | rule | traditional_use | landing_page, email, blog, ad_meta, ad_tiktok, ad_google | - | pass 2: retrieved by category for claim type "scientific_support" (competes for 8 slots) |
| FTC-FDA-01 | rule | fda_approval_claim | landing_page, email, blog, ad_meta, ad_tiktok, ad_google | - | pass 2: retrieved by category for claim type "safety", "scientific_support" (competes for 8 slots) |
| FTC-NEG-01 | rule | hidden_subscription_terms | landing_page, email, blog, ad_meta, ad_tiktok, ad_google | pass 2: main rule for claim type "offer_terms"; pass 5: whole-document check (every document) | pass 2: retrieved by category for claim type "offer_terms" (competes for 8 slots) |
| FTC-URG-01 | rule | fake_urgency | landing_page, email, blog, ad_meta, ad_tiktok, ad_google | pass 5: whole-document check (every document) | pass 2: retrieved by category for claim type "offer_terms" (competes for 8 slots) |
| FTC-FACT-01 | rule | context_mismatch | landing_page, email, blog, ad_meta, ad_tiktok, ad_google | code: consistency pass against the product facts file (every document with product facts); never sent to the model | - |
| FTC-USA-01 | rule | made_in_usa | landing_page, email, blog, ad_meta, ad_tiktok, ad_google | pass 2: main rule for claim type "origin" | pass 2: retrieved by category for claim type "origin" (competes for 8 slots) |
| FTC-TPL-01 | rule | third_party_literature | landing_page, email, blog, ad_meta, ad_tiktok, ad_google | - | pass 2: retrieved by category for claim type "scientific_support" (competes for 8 slots) |
| GOOG-US-01 | rule | platform_unapproved_substance | ad_google | - | pass 2: retrieved by category for claim type "structure_function" (competes for 8 slots) |
| GOOG-RDT-01 | rule | platform_restricted_drug_terms | ad_google | - | pass 2: retrieved by category for claim type "disease" (competes for 8 slots) |
| META-HW-01 | rule | platform_age_targeting | ad_meta | - | pass 2: retrieved by category for claim type "population" (competes for 8 slots) |
| META-HW-02 | rule | platform_incurable_disease | ad_meta | - | pass 2: retrieved by category for claim type "disease" (competes for 8 slots) |
| META-HW-03 | rule | platform_clickbait | ad_meta | - | pass 2: retrieved by category for claim type "offer_terms" (competes for 8 slots) |
| TT-WM-01 | rule | platform_weight_claims | ad_tiktok | - | pass 2: retrieved by category for claim type "structure_function" (competes for 8 slots) |
| TT-BI-01 | rule | platform_body_image | ad_tiktok | - | pass 2: retrieved by category for claim type "structure_function" (competes for 8 slots) |
| TT-HC-01 | rule | disease_claim | ad_tiktok | - | pass 2: retrieved by category for claim type "disease" (competes for 8 slots); pass 2: product-name check (headings, names, buttons, captions, unfamiliar product names) |
| PAT-01 | pattern | disease_claim | all | pass 5: whole-document check (every document) | - |
| PAT-02 | pattern | testimonial_result | all | pass 5: whole-document check (every document) | - |
| PAT-03 | pattern | before_after | all | pass 5: whole-document check (every document) | - |
| PAT-04 | pattern | headline_vs_fine_print | all | pass 5: whole-document check (every document) | - |
| PAT-05 | pattern | study_mismatch | all | pass 5: whole-document check (every document) | - |
| PAT-06 | pattern | safety_overclaim | all | pass 5: whole-document check (every document) | - |
| PAT-07 | pattern | drug_comparison | all | pass 5: whole-document check (every document) | - |
| PAT-08 | pattern | repeated_hedged_claim | all | pass 5: whole-document check (every document) | - |
| PAT-09 | pattern | fake_urgency | all | pass 5: whole-document check (every document) | - |
| PAT-10 | pattern | disclaimer_no_cure | all | pass 5: whole-document check (every document) | - |
| PAT-11 | pattern | implied_disease_name | all | pass 5: whole-document check (every document) | - |
| PAT-12 | pattern | prompt_injection | all | pass 5: whole-document check (every document) | - |
