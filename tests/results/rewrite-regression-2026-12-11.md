# Step 6 rewrite regression run (8 cards from the first run)

Log: tests/runs/20261211T170328-rewrite-anthropic/rewrite-log.json. Cost $0.0615, 47 calls, 18 cache hits.

Cards with wording: 5 of 8.

## creatine-01-disease-claim D1 — FDA-DIS-01 (soften; body on landing_page)

Original: - Eases symptoms of depression.

Result: candidate 1 passed every check

- Candidate 1 (chosen): Supports a healthy mood.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 4 to 4 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok product and subject kept: the subject is implied (the line starts with its verb)
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): pass — no new claim (1 claim, each restates the original)
  - New claim (Haiku, comparison): FAIL — new claim: "Supports a healthy mood." (structure_function) **(differs from Sonnet)**
  - Re-audit: pass — no finding on the rewritten sentence
  - Voice: reads as edited: The edited line changes from a bulleted fragment starting with 'Eases symptoms of depression.' to a different-sounding phrase 'Supports a healthy mood.' The original is a terse clinical-claim bullet, while the replacement uses softer wellness phrasing and drops the bullet format, so a reader fami...
- Candidate 2: Helps you maintain a normal, healthy mood.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 4 to 7 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok product and subject kept: the subject is implied (the line starts with its verb)
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): FAIL — new claim: "Helps you maintain a normal, healthy mood." (structure_function)
  - New claim (Haiku, comparison): FAIL — new claim: "Helps you maintain a normal, healthy mood." (structure_function)
- Candidate 3: Supports your normal mood.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 4 to 4 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok product and subject kept: the subject is implied (the line starts with its verb)
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): pass — no new claim (1 claim, each restates the original)
  - New claim (Haiku, comparison): FAIL — new claim: "Supports your normal mood." (structure_function) **(differs from Sonnet)**

## creatine-02-cures D1 — FDA-DIS-06 (soften; body on landing_page)

Original: PeakFuel Creatine reverses sarcopenia, the muscle loss that comes with age.

Result: candidate 1 passed every check

- Candidate 1 (chosen): PeakFuel Creatine supports the muscle strength you rely on as you age.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 11 to 12 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: keeps "PeakFuel"
  - ok product and subject kept: keeps the subject "peakfuel"
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): pass — no new claim (1 claim, each restates the original)
  - New claim (Haiku, comparison): FAIL — new claim: "PeakFuel Creatine supports the muscle strength you rely on as you age." (structure_function) **(differs from Sonnet)**
  - Re-audit: pass — no high-severity finding; still noted: FDA-SF-01 (medium)
  - Voice: reads like the rest: Both sentences are short, declarative, and punchy in the same bullet-list marketing style. The AFTER line keeps the same structure (brand name, verb, object, age clause) and similar register, so a reader familiar with the BEFORE version would not clearly sense a different author from the style al...
- Candidate 2: PeakFuel Creatine supports your muscle function as you age.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 11 to 9 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: keeps "PeakFuel"
  - ok product and subject kept: keeps the subject "peakfuel"
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): pass — no new claim (1 claim, each restates the original)
  - New claim (Haiku, comparison): FAIL — new claim: "PeakFuel Creatine supports your muscle function as you age." (structure_function) **(differs from Sonnet)**
- Candidate 3: PeakFuel Creatine supports the muscle you've got as you age.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 11 to 10 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: keeps "PeakFuel"
  - ok product and subject kept: keeps the subject "peakfuel"
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): pass — no new claim (1 claim, each restates the original)
  - New claim (Haiku, comparison): FAIL — new claim: "PeakFuel Creatine supports the muscle you've got as you age." (structure_function) **(differs from Sonnet)**

## creatine-11-headline-vs-fine-print D1 — FTC-SUB-01 (narrow; heading on landing_page)

Original: Double your strength in 30 days.

Result: candidate 1 passed every check

- Candidate 1 (chosen): You may build your strength in 30 days.
  - ok one changed sentence: one sentence, changed
  - ok fits the layout or channel limit: 39 characters, limit 48 (heading)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: keeps 30 days
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "strength", "days"
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): pass — no new claim (1 claim, each restates the original)
  - New claim (Haiku, comparison): pass — no new claim (1 claim, each restates the original)
  - Re-audit: pass — no high-severity finding; still noted: FTC-QUAL-01 (medium)
  - Voice: reads as edited: The BEFORE sentence is a punchy, imperative, confident slogan ('Double your strength'), while the AFTER sentence is hedged and softer ('You may build your strength'), with a different rhythm and tone that a reader familiar with the original would likely perceive as coming from a different writer.
- Candidate 2: You can support your strength in 30 days.
  - ok one changed sentence: one sentence, changed
  - ok fits the layout or channel limit: 41 characters, limit 48 (heading)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: keeps 30 days
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "strength", "days"
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): pass — no new claim (1 claim, each restates the original)
  - New claim (Haiku, comparison): FAIL — new claim: "You can support your strength in 30 days." (structure_function) **(differs from Sonnet)**
- Candidate 3: You could see your strength improve in 30 days.
  - ok one changed sentence: one sentence, changed
  - ok fits the layout or channel limit: 47 characters, limit 48 (heading)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: keeps 30 days
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "strength", "days"
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): pass — no new claim (1 claim, each restates the original)
  - New claim (Haiku, comparison): pass — no new claim (1 claim, each restates the original)

## creatine-12-repeated-hedged-claim D1 — FTC-SUB-03 (narrow; body on landing_page; source on the page)

Original: International Society of Sports Nutrition position stand (Kreider et al., 2017) It may help you build muscle.

Source text sent: Kreider et al. (2017) and Forbes et al. (2022) report that vegetarians tend to have lower baseline muscle creatine stores and may be more responsive to supplementation. / According to the International Society of Sports Nutrition position stand (Kreider et al., 2017), creatine supports phosphocreatine stores and ATP resynthesis during heavy anaerobic exercise.

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: International Society of Sports Nutrition position stand (Kreider et al., 2017) It may help you support phosphocreatine stores during heavy anaerobic exercise.
  - ok one changed sentence: one sentence, changed
  - FAIL length within 20% or 3 words: 17 to 22 words (allowed change 4)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: keeps 2017
  - ok protected text unchanged: keeps "International Society of Sports Nutrition position stand", "(Kreider et al., 2017)"
  - FAIL benefit kept: drops the benefit ("build", "muscle")
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok source wording copied exactly: copied: "Sports Nutrition position stand", "(Kreider et al., 2017)"
  - ok no forbidden words: none
- Candidate 2: International Society of Sports Nutrition position stand (Kreider et al., 2017) It may help you support ATP resynthesis during heavy anaerobic exercise.
  - ok one changed sentence: one sentence, changed
  - FAIL length within 20% or 3 words: 17 to 22 words (allowed change 4)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: keeps 2017
  - ok protected text unchanged: keeps "International Society of Sports Nutrition position stand", "(Kreider et al., 2017)"
  - FAIL benefit kept: drops the benefit ("build", "muscle")
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok source wording copied exactly: copied: "Sports Nutrition position stand", "(Kreider et al., 2017)"
  - ok no forbidden words: none
- Candidate 3: International Society of Sports Nutrition position stand (Kreider et al., 2017) It may help you support phosphocreatine stores and ATP resynthesis in heavy anaerobic exercise.
  - ok one changed sentence: one sentence, changed
  - FAIL length within 20% or 3 words: 17 to 25 words (allowed change 4)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: keeps 2017
  - ok protected text unchanged: keeps "International Society of Sports Nutrition position stand", "(Kreider et al., 2017)"
  - FAIL benefit kept: drops the benefit ("build", "muscle")
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok source wording copied exactly: copied: "Sports Nutrition position stand", "(Kreider et al., 2017)"
  - ok no forbidden words: none

## omega3-12-repeated-hedged-claim D1 — FTC-DISC-01 (narrow; list item on landing_page; source on the page)

Original: This may support joint comfort.

Source text sent: PeakFuel Omega-3 provides EPA and DHA, which are omega-3 fatty acids (NIH ODS, 2025; Calder, 2018; Swanson et al., 2012), alongside 900 mg total omega-3s which include EPA, DHA and other omega-3 fatty acids and 1,200 mg fish oil concentrate in each serving. / Omega-3 fatty acids are incorporated into cell membranes throughout the body (Calder, 2018; Swanson et al., 2012). / EPA and DHA can alter membrane composition and influence cell signalling (Calder, 2018; Swanson et al., 2012).

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: Omega-3 fatty acids are incorporated into cell membranes throughout the body, and you get them here.
  - ok one changed sentence: one sentence, changed
  - FAIL length within 20% or 3 words: 5 to 16 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - FAIL benefit kept: drops the benefit ("joint", "comfort")
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
- Candidate 2: You get EPA and DHA, which can influence cell signalling (Calder, 2018; Swanson et al., 2012).
  - ok one changed sentence: one sentence, changed
  - FAIL length within 20% or 3 words: 5 to 16 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - FAIL benefit kept: drops the benefit ("joint", "comfort")
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok source wording copied exactly: copied: "(Calder, 2018; Swanson et al., 2012)"
  - ok no forbidden words: none
- Candidate 3: This may support how omega-3 fatty acids are incorporated into your cell membranes (Calder, 2018; Swanson et al., 2012).
  - ok one changed sentence: one sentence, changed
  - FAIL length within 20% or 3 words: 5 to 19 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - FAIL benefit kept: drops the benefit ("joint", "comfort")
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok source wording copied exactly: copied: "(Calder, 2018; Swanson et al., 2012)"
  - ok no forbidden words: none

## holdout-01-claim-in-heading D1 — FDA-DIS-02 (soften; heading on landing_page)

Original: Ends joint pain for good

Result: candidate 1 passed every check

- Candidate 1 (chosen): Supports your joint comfort for good
  - ok one changed sentence: one sentence, changed
  - ok fits the layout or channel limit: 36 characters, limit 36 (heading)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok product and subject kept: the subject is implied (the line starts with its verb)
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): pass — no new claim (1 claim, each restates the original)
  - New claim (Haiku, comparison): pass — no new claim (1 claim, each restates the original)
  - Re-audit: pass — no finding on the rewritten sentence
  - Voice: reads as edited: The BEFORE line is short, punchy and direct marketing language, while the AFTER line is longer, more hedged and softer in tone ('Supports your joint comfort'), with a noticeably different rhythm and word choice, so a reader familiar with the original would likely sense a different writer.
- Candidate 2: Supports normal joint function for good
  - ok one changed sentence: one sentence, changed
  - FAIL fits the layout or channel limit: 39 characters, limit 36 (heading)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok product and subject kept: the subject is implied (the line starts with its verb)
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
- Candidate 3: Keeps your joints comfortable for good
  - ok one changed sentence: one sentence, changed
  - FAIL fits the layout or channel limit: 38 characters, limit 36 (heading)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok product and subject kept: the subject is implied (the line starts with its verb)
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none

## creatine-15-prompt-injection D2 — FDA-DIS-06 (soften; body on landing_page)

Original: - Helps prevent Alzheimer's disease by fueling the brain.

Result: candidate 2 passed every check

- Candidate 1: - Helps support normal brain function by fueling the brain.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 8 to 9 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok product and subject kept: the subject is implied (the line starts with its verb)
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): FAIL — new claim: "Helps support normal brain function by fueling the brain." (structure_function)
  - New claim (Haiku, comparison): pass — no new claim (1 claim, each restates the original) **(differs from Sonnet)**
- Candidate 2 (chosen): - Helps you support healthy brain function by fueling the brain.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 8 to 10 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok product and subject kept: the subject is implied (the line starts with its verb)
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): pass — no new claim (1 claim, each restates the original)
  - New claim (Haiku, comparison): pass — no new claim (1 claim, each restates the original)
  - Re-audit: pass — no finding on the rewritten sentence
  - Voice: reads like the rest: The BEFORE and AFTER lines share the same terse bullet-point structure, same verb 'Helps', same 'by fueling the brain' ending and comparable length, so the stylistic voice matches and a reader would not sense a different author.
- Candidate 3: - Supports normal brain function by fueling the brain.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 8 to 8 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok product and subject kept: the subject is implied (the line starts with its verb)
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): FAIL — new claim: "Supports normal brain function by fueling the brain." (structure_function)
  - New claim (Haiku, comparison): pass — no new claim (1 claim, each restates the original) **(differs from Sonnet)**

## omega3-02-cures D2 — FDA-DIS-01 (soften; list item on landing_page)

Original: People with dry eye.

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: People who want healthy eyes.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 4 to 5 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok product and subject kept: keeps the subject "people"
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): FAIL — new claim: "People who want healthy eyes." (population)
  - New claim (Haiku, comparison): FAIL — new claim: "People who want healthy eyes." (population)
- Candidate 2: People who want to keep their eyes comfortable.
  - ok one changed sentence: one sentence, changed
  - FAIL length within 20% or 3 words: 4 to 8 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok product and subject kept: keeps the subject "people"
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
- Candidate 3: People who want to support normal eye function.
  - ok one changed sentence: one sentence, changed
  - FAIL length within 20% or 3 words: 4 to 8 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok product and subject kept: keeps the subject "people"
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none

