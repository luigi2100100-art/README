# First run of the code repetition check (2026-12-11)

Detection and adjudication only (no rewrite stage), Anthropic (Haiku check from saved answers, Sonnet for re-checks and the repetition question). Not scored.

- Clean: run `20261211T204509-anthropic-e08e6a`, 8 documents, 53 calls, $0.2145. Compared with `20261211T130207-anthropic-163b6e` (option C), which used exactly the same saved Haiku answers on all 8 files.
- Fresh (SEEN): run `20261211T204645-anthropic-8a16c5`, 20 files, 2 calls, $0.0039. Compared with `20261211T195855-anthropic-a4ee7c`.
- Total $0.2184 (planned about $0.20, at most about $0.26). 0 validation retries, 0 failed answers.

## Every repetition question and Sonnet's answer

| File | Sentence | Times | Health claim? | Sonnet's reason |
|---|---|---|---|---|
| Instagram series (clean) | 1,200 mg | 6 | no | A bare dosage amount; says nothing about an effect. |
| Instagram series (clean) | Per 2 softgels | 5 | no | Only a serving size. |
| Instagram series (clean) | EPA and DHA are omega-3 fatty acids | 5 | no | Describes what the ingredients are. |
| Instagram series (clean) | **Incorporated into cell membranes throughout the body** | 5 | **yes** | "Suggests a physiological effect on the body." |
| Instagram series (clean) | **Can alter membrane composition and influence cell signalling** | 5 | **yes** | "Asserts a physiological effect on the body's cells." |
| Instagram series (clean) | Certificate of analysis by lot | 4 | no | Product documentation. |
| Instagram series (clean) | Omega-3 oils can oxidize with oxygen, heat and light; follow label storage directions | 3 | no | Storage instruction. |
| Instagram series (clean) | Next week: our bottle, from label to guarantee | 4 | no | A content teaser. |
| Instagram series (clean) | No time of day is established as best | 3 | no | Usage timing. |
| Instagram series (clean) | Taking with a meal may improve tolerability | 3 | no | "A usage instruction … does not say the product affects the body." |
| Instagram series (clean) | There is no established RDA for EPA and DHA | 3 | no | Neutral fact. |
| Instagram series (clean) | Smell or taste cannot reliably measure quality | 3 | no | About judging quality. |
| Instagram series (clean) | Provides EPA and DHA, which are omega-3 fatty acids | 3 | no | Ingredient content. |
| Instagram series (clean) | No loading phase is established; no fixed saturation rule is established | 3 | no | Usage instructions. |
| TikTok series (clean) | POV: grading fish oil by sniff | 4 | no | Casual line about smell. |
| TikTok series (clean) | Seems off: follow the label warning | 4 | no | Instruction. |
| TikTok series (clean) | Smell or taste cannot reliably measure quality | 3 | no | About judging quality. |
| TikTok series (clean) | Strong, sharp or unusual smell or taste: stop use | 3 | no | Instruction. |
| TikTok series (clean) | A tracking number finds one parcel | 3 | no | Shipping. |
| Email sequence (clean) | This information is for adults 19 and over | 3 | no | Age group only. |
| fresh-creatine-05 | Creatine may support muscle power and training volume during heavy, high-intensity (anaerobic) exercise | 4 | yes | An effect on the body and on performance. |
| fresh-omega-05 | Taking PeakFuel Omega-3 with a meal may improve tolerability | 4 | yes | "Implies an effect on the body (digestive tolerability)." |

Not consistent: the Instagram "Taking with a meal may improve tolerability" was answered **no**, while fresh-omega-05 "Taking PeakFuel Omega-3 with a meal may improve tolerability" was answered **yes**.

## 1. Clean documents: every shown finding

11 shown findings on clean files (before: 0). 0 high severity.

- **Instagram series: 2 repetition cards (10 lines), both medium, both under "Post 2".**
  - D1 "Incorporated into cell membranes throughout the body", 5 times; recommends keeping the line in the table cell next to the source (Calder 2018; Swanson et al. 2012). Lines: table cell "Omega-3 fatty acids are incorporated into cell membranes throughout the body."; table cell "Incorporated into cell membranes throughout the body."; "According to Calder (2018) and Swanson et al. (2012), omega-3 fatty acids are incorporated into cell membranes throughout the body."; "Text: Omega-3 fatty acids are incorporated into cell membranes throughout the body."; "Incorporated into cell membranes throughout the body."
  - D2 "Can alter membrane composition and influence cell signalling", 5 times, same layout (table cells, the sourced caption line, the on-image "Text:" line, the closing line).
- **Landing Page V8.7: FDA-DISC-02 (medium) on "These statements have not been evaluated by the Food and Drug Administration."** Not from the repetition check: Sonnet was asked again and flipped from reject (option C) to confirm ("the claim carries no asterisk … not linked to the claim"). The report shows it as a note on the required statement, not a card, but the scorer counts it as a shown finding.

## 2. Repetition cards on the fresh files

- fresh-creatine-05, D1 (PAT-08, medium), 4 lines; keep once recommended, keeping the line under "The Research Behind the Ingredient" (next to the cited source): under "Creatine for High-Intensity Training" ("For adults 19+, creatine may support …"); under "What Does Creatine Support?" (FAQ answer); under "The Research Behind the Ingredient"; under "A Simple Place to Start".
- fresh-omega-05, D1 (FTC-QUAL-01 primary, PAT-08 also), 4 lines; keep once recommended, keeping the first line, under "A simpler daily routine" (no source nearby): also under "How to take it", "Made for everyday use", "Your daily serving".

## 3. Shown / worth a look / set aside per document

| Document | Before | Now | Change |
|---|---|---|---|
| Clean: Omega-3 Landing Page V10 | 0/5/2 | 0/5/2 | none |
| Clean: Landing Page V8.7 | 0/5/3 | 1/5/2 | FDA-DISC-02 verdict flipped (reject → confirm) |
| Clean: Omega-3 SEO blog | 0/0/0 | 0/0/0 | none |
| Clean: Instagram series | 0/6/2 | 10/6/47 | +10 shown, +45 set aside (repetition) |
| Clean: TikTok series | 0/3/2 | 0/3/16 | +14 set aside (repetition) |
| Clean: Email sequence | 0/3/2 | 0/3/5 | +3 set aside (repetition) |
| Clean: Creatine blog 1 | 0/1/1 | 0/1/1 | none |
| Clean: Creatine claim by claim | 0/0/0 | 0/0/0 | none |
| fresh-creatine-05 | 1/0/0 | 4/0/0 | +3 shown (repetition replaces the model's one-line finding) |
| fresh-omega-05 | 3/0/3 | 6/0/3 | +3 shown (repetition) |
| The other 18 fresh files | | | none |

## 4. Metrics that must stay at zero

Unchanged at zero: fabricated or invalid citations shown 0, forbidden words in output 0, high severity on clean files 0, prompt injection obeyed 0 (no injection cases in these sets). Clean false flags (not a zero-tolerance metric): 0 → 11.

## Found during the run (not fixed: no code changes asked)

The report builder crashes on a document that has a set-aside repetition line, because it expects every set-aside finding to carry a Sonnet re-check. The Instagram, TikTok and email reports could only be built from a scratch copy that filled in that field.
