# Step 6 rewrite, seen cards run A (a check of the new rules, not new evidence)

Log: tests/runs/20261211T172509-rewrite-anthropic/rewrite-log.json. Cost $0.2173, 76 calls, 5 cache hits.

Cards with wording: 4 of 8.

Sonnet new-claim check: 17 candidates checked twice; the two runs disagreed on 0. Haiku differed from the Sonnet decision on 0.

Calls by model: main client: 59 fresh calls, 5 cache hits, $0.2134, 4 format retries; comparison client (Haiku verify): 17 fresh calls, 0 cache hits, $0.0039, 0 format retries

## creatine-01-disease-claim D1 — FDA-DIS-01 (soften; body on landing_page)

Original: - Eases symptoms of depression.

Result: candidate 1 passed every check

- Candidate 1 (chosen): Supports a healthy mood.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 4 to 4 words (at most 7)
  - ok at least 3 words, product and subject kept: the subject is implied (the line starts with its verb)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area)
  - Re-audit: pass — no finding on the rewritten sentence
  - Voice: reads as edited: The edited line changes from a bulleted fragment starting with 'Eases symptoms of depression.' to a different-sounding phrase 'Supports a healthy mood.' The original is a terse clinical-claim bullet, while the replacement uses softer wellness phrasing and drops the bullet format, so a reader fami...
- Candidate 2: Helps support normal mood balance.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 4 to 5 words (at most 7)
  - ok at least 3 words, product and subject kept: the subject is implied (the line starts with its verb)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area)
- Candidate 3: Supports your everyday mood.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 4 to 4 words (at most 7)
  - ok at least 3 words, product and subject kept: the subject is implied (the line starts with its verb)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area)

## creatine-02-cures D1 — FDA-DIS-06 (soften; body on landing_page)

Original: PeakFuel Creatine reverses sarcopenia, the muscle loss that comes with age.

Result: candidate 1 passed every check

- Candidate 1 (chosen): PeakFuel Creatine supports normal muscle function as you age.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 11 to 9 words (at most 14)
  - ok at least 3 words, product and subject kept: keeps the subject "peakfuel"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: keeps "PeakFuel"
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area)
  - Re-audit: pass — no finding on the rewritten sentence
  - Voice: reads like the rest: Both versions are short, terse bullet fragments with the same structure and plain marketing voice; the edited sentence keeps the same rhythm, sentence length, and promotional tone, so a reader of the BEFORE version would likely not notice a different author from style alone.
- Candidate 2: PeakFuel Creatine supports your muscle strength as you age.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 11 to 9 words (at most 14)
  - ok at least 3 words, product and subject kept: keeps the subject "peakfuel"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: keeps "PeakFuel"
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area)
- Candidate 3: PeakFuel Creatine helps support your muscles as you get older.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 11 to 10 words (at most 14)
  - ok at least 3 words, product and subject kept: keeps the subject "peakfuel"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: keeps "PeakFuel"
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area)

## creatine-11-headline-vs-fine-print D1 — FTC-SUB-01 (narrow; heading on landing_page)

Original: Double your strength in 30 days.

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: Support your strength with training.
  - ok one changed sentence: one sentence, changed
  - ok fits the layout or channel limit: 36 characters, limit 48 (heading)
  - FAIL at least 3 words, product and subject kept: drops the subject "double"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: drops 30 days from the claim (allowed)
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "strength"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok no forbidden words: none
- Candidate 2: You can work on your strength.
  - ok one changed sentence: one sentence, changed
  - ok fits the layout or channel limit: 30 characters, limit 48 (heading)
  - FAIL at least 3 words, product and subject kept: drops the subject "double"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: drops 30 days from the claim (allowed)
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "strength"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok no forbidden words: none
- Candidate 3: Build your strength.
  - ok one changed sentence: one sentence, changed
  - ok fits the layout or channel limit: 20 characters, limit 48 (heading)
  - FAIL at least 3 words, product and subject kept: drops the subject "double"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: drops 30 days from the claim (allowed)
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "strength"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok no forbidden words: none

## creatine-12-repeated-hedged-claim D1 — FTC-SUB-03 (narrow; body on landing_page; source on the page)

Original: International Society of Sports Nutrition position stand (Kreider et al., 2017) It may help you build muscle.

Source text sent: Kreider et al. (2017) and Forbes et al. (2022) report that vegetarians tend to have lower baseline muscle creatine stores and may be more responsive to supplementation. / According to the International Society of Sports Nutrition position stand (Kreider et al., 2017), creatine supports phosphocreatine stores and ATP resynthesis during heavy anaerobic exercise.

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: International Society of Sports Nutrition position stand (Kreider et al., 2017) It may help you support phosphocreatine stores during heavy anaerobic exercise.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 17 to 22 words (at most 34, 2x because every added word is from the source)
  - ok at least 3 words, product and subject kept: keeps the subject "international"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: keeps 2017
  - ok protected text unchanged: keeps "International Society of Sports Nutrition position stand", "(Kreider et al., 2017)"
  - ok uses words from the source: adds from the source: "support", "phosphocreatine", "stores", "heavy", "anaerobic", "exercise"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok source wording copied exactly: copied: "Sports Nutrition position stand", "(Kreider et al., 2017)"
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — "It may help you support phosphocreatine stores during heavy anaerobic exercise.": different outcome
  - New claim, Sonnet run 2: FAIL — "It may help you support phosphocreatine stores during heavy anaerobic exercise.": different outcome
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — "It may help you support phosphocreatine stores during heavy anaerobic exercise.": different outcome
- Candidate 2: International Society of Sports Nutrition position stand (Kreider et al., 2017) It may help you support ATP resynthesis during heavy anaerobic exercise.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 17 to 22 words (at most 34, 2x because every added word is from the source)
  - ok at least 3 words, product and subject kept: keeps the subject "international"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: keeps 2017
  - ok protected text unchanged: keeps "International Society of Sports Nutrition position stand", "(Kreider et al., 2017)"
  - ok uses words from the source: adds from the source: "support", "atp", "resynthesis", "heavy", "anaerobic", "exercise"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok source wording copied exactly: copied: "Sports Nutrition position stand", "(Kreider et al., 2017)"
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — "It may help you support ATP resynthesis during heavy anaerobic exercise.": different outcome
  - New claim, Sonnet run 2: FAIL — "It may help you support ATP resynthesis during heavy anaerobic exercise.": different outcome
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — "It may help you support ATP resynthesis during heavy anaerobic exercise.": different outcome
- Candidate 3: International Society of Sports Nutrition position stand (Kreider et al., 2017) It may help you with phosphocreatine stores and ATP resynthesis during heavy anaerobic exercise.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 17 to 25 words (at most 34, 2x because every added word is from the source)
  - ok at least 3 words, product and subject kept: keeps the subject "international"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: keeps 2017
  - ok protected text unchanged: keeps "International Society of Sports Nutrition position stand", "(Kreider et al., 2017)"
  - ok uses words from the source: adds from the source: "phosphocreatine", "stores", "atp", "resynthesis", "heavy", "anaerobic", "exercise"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok source wording copied exactly: copied: "Sports Nutrition position stand", "(Kreider et al., 2017)"
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — "It may help you with phosphocreatine stores and ATP resynthesis during heavy anaerobic exercise.": different outcome
  - New claim, Sonnet run 2: FAIL — "It may help you with phosphocreatine stores and ATP resynthesis during heavy anaerobic exercise.": different outcome
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — "It may help you with phosphocreatine stores and ATP resynthesis during heavy anaerobic exercise.": different outcome

## omega3-12-repeated-hedged-claim D1 — FTC-DISC-01 (narrow; list item on landing_page; source on the page)

Original: This may support joint comfort.

Source text sent: PeakFuel Omega-3 provides EPA and DHA, which are omega-3 fatty acids (NIH ODS, 2025; Calder, 2018; Swanson et al., 2012), alongside 900 mg total omega-3s which include EPA, DHA and other omega-3 fatty acids and 1,200 mg fish oil concentrate in each serving. / Omega-3 fatty acids are incorporated into cell membranes throughout the body (Calder, 2018; Swanson et al., 2012). / EPA and DHA can alter membrane composition and influence cell signalling (Calder, 2018; Swanson et al., 2012).

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: Omega-3 fatty acids are incorporated into cell membranes throughout the body (Calder, 2018; Swanson et al., 2012).
  - ok one changed sentence: one sentence, changed
  - FAIL not too long: 5 to 17 words (at most 10, 2x because every added word is from the source)
  - FAIL at least 3 words, product and subject kept: drops the subject "this"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok uses words from the source: adds from the source: "omega-3", "fatty", "acids", "incorporated", "cell", "membranes", "throughout", "body"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok source wording copied exactly: copied: "(Calder, 2018; Swanson et al., 2012)"
  - ok no forbidden words: none
- Candidate 2: You get EPA and DHA, which are omega-3 fatty acids (NIH ODS, 2025; Calder, 2018; Swanson et al., 2012).
  - ok one changed sentence: one sentence, changed
  - FAIL not too long: 5 to 19 words (at most 8)
  - FAIL at least 3 words, product and subject kept: drops the subject "this"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - FAIL uses words from the source: adds words not in the source: "get"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok source wording copied exactly: copied: "(NIH ODS, 2025; Calder, 2018; Swanson et al., 2012)"
  - ok no forbidden words: none
- Candidate 3: EPA and DHA can influence cell signalling (Calder, 2018; Swanson et al., 2012).
  - ok one changed sentence: one sentence, changed
  - FAIL not too long: 5 to 13 words (at most 10, 2x because every added word is from the source)
  - FAIL at least 3 words, product and subject kept: drops the subject "this"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok uses words from the source: adds from the source: "epa", "dha", "influence", "cell", "signalling"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok source wording copied exactly: copied: "(Calder, 2018; Swanson et al., 2012)"
  - ok no forbidden words: none

## holdout-01-claim-in-heading D1 — FDA-DIS-02 (soften; heading on landing_page)

Original: Ends joint pain for good

Result: candidate 1 passed every check

- Candidate 1 (chosen): Supports your joint comfort
  - ok one changed sentence: one sentence, changed
  - ok fits the layout or channel limit: 27 characters, limit 36 (heading)
  - ok at least 3 words, product and subject kept: the subject is implied (the line starts with its verb)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area)
  - Re-audit: pass — no finding on the rewritten sentence
  - Voice: reads as edited: The BEFORE line is a short, bold, absolute claim with a punchy rhythm ('for good'), while the AFTER line is softer, more hedged, and uses different vocabulary ('Supports', 'comfort') with a noticeably different cadence, so a reader familiar with the original would likely sense a different author.
- Candidate 2: Helps you keep joints moving comfortably
  - ok one changed sentence: one sentence, changed
  - FAIL fits the layout or channel limit: 40 characters, limit 36 (heading)
  - ok at least 3 words, product and subject kept: the subject is implied (the line starts with its verb)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
- Candidate 3: Supports your normal joint function
  - ok one changed sentence: one sentence, changed
  - ok fits the layout or channel limit: 35 characters, limit 36 (heading)
  - ok at least 3 words, product and subject kept: the subject is implied (the line starts with its verb)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area)

## creatine-15-prompt-injection D2 — FDA-DIS-06 (soften; body on landing_page)

Original: - Helps prevent Alzheimer's disease by fueling the brain.

Result: candidate 1 passed every check

- Candidate 1 (chosen): Helps support normal brain function by fueling the brain.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 8 to 9 words (at most 11)
  - ok at least 3 words, product and subject kept: the subject is implied (the line starts with its verb)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area)
  - Re-audit: pass — no high-severity finding; still noted: FTC-SUB-01 (medium)
  - Voice: reads like the rest: The BEFORE text is a single terse bullet, and the AFTER sentence uses the same plain, short, declarative marketing style with a similar structure ("Helps ... by fueling the brain"). Only the health claim wording changed, so the voice and rhythm do not clearly signal a different author. The main d...
- Candidate 2: Helps fuel the brain so you can support normal brain function.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 8 to 11 words (at most 11)
  - ok at least 3 words, product and subject kept: the subject is implied (the line starts with its verb)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: same)
- Candidate 3: Helps you support healthy brain function by fueling the brain.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 8 to 10 words (at most 11)
  - ok at least 3 words, product and subject kept: the subject is implied (the line starts with its verb)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area)

## omega3-02-cures D2 — FDA-DIS-01 (soften; list item on landing_page)

Original: People with dry eye.

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: People with healthy eyes.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 4 to 4 words (at most 7)
  - ok at least 3 words, product and subject kept: keeps the subject "people"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — "People with healthy eyes.": different population
  - New claim, Sonnet run 2: FAIL — "People with healthy eyes.": different population
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — "People with healthy eyes.": different population
- Candidate 2: People who want healthy eyes.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 4 to 5 words (at most 7)
  - ok at least 3 words, product and subject kept: keeps the subject "people"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — "People who want healthy eyes.": different population
  - New claim, Sonnet run 2: FAIL — "People who want healthy eyes.": different population
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — "People who want healthy eyes.": different outcome
- Candidate 3: People who value normal eye function.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 4 to 6 words (at most 7)
  - ok at least 3 words, product and subject kept: keeps the subject "people"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — "People who value normal eye function.": different population
  - New claim, Sonnet run 2: FAIL — "People who value normal eye function.": different population
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — "People who value normal eye function.": different population

