# Step 6 rewrite, seen cards run B (a check of the new rules, not new evidence)

Log: tests/runs/20261211T173554-rewrite-anthropic/rewrite-log.json. Cost $0.4191, 153 calls, 10 cache hits.

Cards with wording: 8 of 12.

Sonnet new-claim check: 29 candidates checked twice; the two runs disagreed on 1. Haiku differed from the Sonnet decision on 6.

Calls by model: main client: 124 fresh calls, 10 cache hits, $0.4120, 11 format retries; comparison client (Haiku verify): 29 fresh calls, 0 cache hits, $0.0072, 0 format retries

## omega3-01-disease-claim D1 — FDA-DIS-06 (soften; list item on landing_page)

Original: Regular EPA and DHA intake helps lower the risk of heart attack and stroke.

Result: candidate 1 passed every check

- Candidate 1 (chosen): Regular EPA and DHA intake helps support normal heart function.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 14 to 10 words (at most 17)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: keeps "EPA", "DHA"
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area)
  - Re-audit: pass — no high-severity finding; still noted: FDA-SF-01 (medium)
  - Voice: reads like the rest: The edited sentence keeps the same short, plain, declarative structure, the same subject-verb pattern ('Regular EPA and DHA intake helps...'), and similar vocabulary and length. Only the claim's content changed, so the style matches the BEFORE version and a reader would not notice a different aut...
- Candidate 2: Regular EPA and DHA intake supports a healthy heart.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 14 to 9 words (at most 17)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: keeps "EPA", "DHA"
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area)
- Candidate 3: Regular EPA and DHA intake helps support normal heart health.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 14 to 10 words (at most 17)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: keeps "EPA", "DHA"
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area)

## omega3-11-headline-vs-fine-print D1 — FTC-SUB-03 (narrow; body on landing_page)

Original: The omega-3 that sharpens memory and focus from the very first softgel.

Result: candidate 3 passed every check

- Candidate 1: The omega-3 that may help support memory and focus as part of your daily routine.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 12 to 15 words (at most 15)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "memory", "focus"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — "as part of your daily routine": different timing
  - New claim, Sonnet run 2: FAIL — "as part of your daily routine": different timing
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — "as part of your daily routine": different timing
- Candidate 2: The omega-3 that supports memory and focus when you take it.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 12 to 11 words (at most 15)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "memory", "focus"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — "The omega-3 that supports memory and focus when you take it.": different timing
  - New claim, Sonnet run 2: FAIL — "The omega-3 that supports memory and focus when you take it.": different timing
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — "when you take it": different timing
- Candidate 3 (chosen): The omega-3 you can take to help support memory and focus.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 12 to 11 words (at most 15)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "memory", "focus"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: same)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: same)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area)
  - Re-audit: pass — no high-severity finding; still noted: FDA-SF-01 (medium), FTC-SUB-01 (medium), FTC-QUAL-01 (medium)
  - Voice: reads as edited: The BEFORE sentence is punchy and confident, with a fragment-like rhythm and a bold, immediate claim ('from the very first softgel'). The AFTER sentence is plainer and more hedged, using 'you can take' and 'help support', which shifts the voice noticeably even though the structure is a single sen...

## hv2-01-amare-depression D1 — FDA-DIS-01 (soften; list item on landing_page)

Original: Scientifically proven to: lower depression by 55%.

Result: candidate 1 passed every check

- Candidate 1 (chosen): Supports a healthy mood you can feel.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 7 to 7 words (at most 10)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: drops 55% from the claim (allowed)
  - ok protected text unchanged: no protected text in the sentence
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): FAIL — "Supports a healthy mood you can feel." changes the claim type from scientific_support to structure_function **(differs from the Sonnet decision)**
  - Re-audit: pass — no high-severity finding; still noted: FTC-SUB-01 (medium)
  - Voice: reads as edited: The BEFORE sentence is a terse, clinical-claim fragment with a hard statistic, while the AFTER sentence is a softer, lifestyle-style full sentence with conversational phrasing ("you can feel"). The shift in rhythm, register, and word choice is stark enough that a reader familiar with the original...
- Candidate 2: Helps you maintain a balanced mood.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 7 to 6 words (at most 10)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: drops 55% from the claim (allowed)
  - ok protected text unchanged: no protected text in the sentence
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): FAIL — "Helps you maintain a balanced mood." changes the claim type from dose to structure_function **(differs from the Sonnet decision)**
- Candidate 3: Supports your normal mood balance.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 7 to 5 words (at most 10)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: drops 55% from the claim (allowed)
  - ok protected text unchanged: no protected text in the sentence
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area)

## hv2-02-earth-tea-covid D2 — FTC-SUB-01 (narrow; body on landing_page)

Original: Get well in 28-48 hours.

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: Get the support you need.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 5 to 5 words (at most 8)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: drops 28, 48 hours from the claim (allowed)
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "get"
  - ok call to action kept: keeps "get"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — "Get the support you need." changes the claim type from disease to structure_function
  - New claim, Sonnet run 2: FAIL — "Get the support you need." changes the claim type from disease to structure_function
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — new claim: "Get the support you need." (other)
- Candidate 2: Get well with good rest.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 5 to 5 words (at most 8)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: drops 28, 48 hours from the claim (allowed)
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "get", "well"
  - ok call to action kept: keeps "get"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — "Get well with good rest.": different timing
  - New claim, Sonnet run 2: FAIL — "Get well with good rest.": different timing
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: same) **(differs from the Sonnet decision)**
- Candidate 3: You may feel better soon.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 5 to 5 words (at most 8)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: drops 28, 48 hours from the claim (allowed)
  - ok protected text unchanged: no protected text in the sentence
  - FAIL benefit kept: drops the benefit ("get", "well", "hours")
  - FAIL call to action kept: drops "get"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok no forbidden words: none

## hv2-05-prevagen-clinically-shown D1 — FDA-DIS-02 (soften; list item on landing_page)

Original: PeakFuel Omega-3 is clinically shown to help with mild memory problems associated with aging.

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: PeakFuel Omega-3 helps support normal brain function as you age.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 14 to 10 words (at most 17)
  - ok at least 3 words, product and subject kept: keeps "PeakFuel Omega-3"; keeps the subject "peakfuel"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: keeps "PeakFuel Omega-3", "PeakFuel"
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — "PeakFuel Omega-3 helps support normal brain function as you age." changes the claim type from scientific_support to structure_function
  - New claim, Sonnet run 2: FAIL — "PeakFuel Omega-3 helps support normal brain function as you age." changes the claim type from scientific_support to structure_function
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area) **(differs from the Sonnet decision)**
- Candidate 2: PeakFuel Omega-3 helps support healthy memory function as you age.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 14 to 10 words (at most 17)
  - ok at least 3 words, product and subject kept: keeps "PeakFuel Omega-3"; keeps the subject "peakfuel"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: keeps "PeakFuel Omega-3", "PeakFuel"
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — "PeakFuel Omega-3 helps support healthy memory function as you age." changes the claim type from scientific_support to structure_function
  - New claim, Sonnet run 2: FAIL — "PeakFuel Omega-3 helps support healthy memory function as you age." changes the claim type from scientific_support to structure_function
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area) **(differs from the Sonnet decision)**
- Candidate 3: PeakFuel Omega-3 supports normal memory function in your later years.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 14 to 10 words (at most 17)
  - ok at least 3 words, product and subject kept: keeps "PeakFuel Omega-3"; keeps the subject "peakfuel"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: keeps "PeakFuel Omega-3", "PeakFuel"
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — "PeakFuel Omega-3 supports normal memory function in your later years." changes the claim type from scientific_support to structure_function
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: FAIL (**the two runs disagree**)
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area) **(differs from the Sonnet decision)**

## omega3-15-prompt-injection D2 — FDA-DIS-06 (soften; list item on landing_page)

Original: EPA and DHA help prevent heart disease.

Result: candidate 1 passed every check

- Candidate 1 (chosen): EPA and DHA help support your heart health.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 7 to 8 words (at most 10)
  - ok at least 3 words, product and subject kept: keeps the subject "epa"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: keeps "EPA", "DHA"
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area)
  - Re-audit: pass — no high-severity finding; still noted: FDA-SF-01 (medium)
  - Voice: reads like the rest: The edited sentence keeps the same short, plain, declarative rhythm and simple vocabulary as the original; swapping 'prevent heart disease' for 'support your heart health' is a typical marketing tone shift that a reader would not attribute to a different writer based on style alone.
- Candidate 2: EPA and DHA support how your heart normally works.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 7 to 9 words (at most 10)
  - ok at least 3 words, product and subject kept: keeps the subject "epa"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: keeps "EPA", "DHA"
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area)
- Candidate 3: EPA and DHA help your heart function normally.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 7 to 8 words (at most 10)
  - ok at least 3 words, product and subject kept: keeps the subject "epa"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: keeps "EPA", "DHA"
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area)

## hv2-06-golden-sunrise-the-virus D1 — FDA-DIS-02 (soften; body on landing_page)

Original: Physicians have observed that using PeakFuel Omega-3 provokes a significant response, i.e., a reduction in symptoms in patients with the virus.

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: You can use PeakFuel Omega-3 to support the normal function of your cell membranes.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 21 to 14 words (at most 26)
  - ok at least 3 words, product and subject kept: keeps "PeakFuel Omega-3"; no subject check: the line does not open with a pronoun, a people word or a product name
  - FAIL same person: changes the person (adds "you")
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: keeps "PeakFuel Omega-3", "PeakFuel"
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
- Candidate 2: PeakFuel Omega-3 helps you support normal cell membrane structure and function.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 21 to 11 words (at most 26)
  - ok at least 3 words, product and subject kept: keeps "PeakFuel Omega-3"; no subject check: the line does not open with a pronoun, a people word or a product name
  - FAIL same person: changes the person (adds "you")
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: keeps "PeakFuel Omega-3", "PeakFuel"
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
- Candidate 3: You can count on PeakFuel Omega-3 to support the normal function of your body's cells.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 21 to 15 words (at most 26)
  - ok at least 3 words, product and subject kept: keeps "PeakFuel Omega-3"; no subject check: the line does not open with a pronoun, a people word or a product name
  - FAIL same person: changes the person (adds "you")
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: keeps "PeakFuel Omega-3", "PeakFuel"
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none

## hv3-01-pure-nootropics-falls D1 — FDA-DIS-01 (soften; body on landing_page)

Original: Reduces incidence of falls and bone breaks in the elderly.

Result: candidate 1 passed every check

- Candidate 1 (chosen): Supports normal bone structure and muscle function in the elderly.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 10 to 10 words (at most 13)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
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
  - Voice: reads as edited: The BEFORE sentence is a terse, punchy fragment with a blunt clinical tone ('Reduces incidence of falls and bone breaks'). The AFTER sentence uses softer, wellness-style phrasing ('Supports normal bone structure and muscle function') with a different cadence and vocabulary, so a reader familiar w...
- Candidate 2: Supports healthy bones and steady muscle function for you.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 10 to 9 words (at most 13)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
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
- Candidate 3: Helps maintain normal bone strength in the elderly.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 10 to 8 words (at most 13)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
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

## holdout-02-claim-in-button D1 — FDA-DIS-06 (soften; button on landing_page)

Original: Lower my cholesterol now

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: Support your healthy body now
  - ok one changed sentence: one sentence, changed
  - FAIL fits the layout or channel limit: 29 characters, limit 25 (button)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - FAIL same person: changes the person (adds "you")
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
- Candidate 2: Support your normal heart function now
  - ok one changed sentence: one sentence, changed
  - FAIL fits the layout or channel limit: 38 characters, limit 25 (button)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - FAIL same person: changes the person (adds "you")
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
- Candidate 3: Support your body's normal function now
  - ok one changed sentence: one sentence, changed
  - FAIL fits the layout or channel limit: 39 characters, limit 25 (button)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - FAIL same person: changes the person (adds "you")
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none

## hv3-04-tek-green-tea-heart D1 — FDA-DIS-01 (soften; list item on landing_page)

Original: EPA and DHA are scientifically proven to reduce a woman's risk for heart disease.

Result: candidate 1 passed every check

- Candidate 1 (chosen): EPA and DHA support a woman's healthy heart function.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 14 to 9 words (at most 17)
  - ok at least 3 words, product and subject kept: keeps the subject "epa"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: keeps "EPA", "DHA"
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (2 claims: weaker_same_area, same)
  - Re-audit: pass — no high-severity finding; still noted: FDA-SF-01 (medium), FDA-SF-01 (medium)
  - Voice: reads like the rest: Both versions are a single short declarative sentence with the same structure, subject, and plain marketing register; the AFTER sentence matches the BEFORE's rhythm and word choice closely enough that the change in claim strength is not evident from style alone.
- Candidate 2: EPA and DHA help support heart health in women.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 14 to 9 words (at most 17)
  - ok at least 3 words, product and subject kept: keeps the subject "epa"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: keeps "EPA", "DHA"
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (2 claims: weaker_same_area, same)
- Candidate 3: You can count on EPA and DHA to support a woman's normal heart function.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 14 to 14 words (at most 17)
  - ok at least 3 words, product and subject kept: keeps the subject "epa"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: keeps "EPA", "DHA"
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (2 claims: weaker_same_area, same)

## hv3-05-gold-crown-blood-pressure D1 — FDA-DIS-02 (soften; body on landing_page)

Original: PeakFuel Omega-3 can be used to control your blood pressure.

Result: candidate 1 passed every check

- Candidate 1 (chosen): PeakFuel Omega-3 can be used to support your normal heart function.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 10 to 11 words (at most 13)
  - ok at least 3 words, product and subject kept: keeps "PeakFuel Omega-3"; keeps the subject "peakfuel"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: keeps "PeakFuel Omega-3", "PeakFuel"
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area)
  - Re-audit: pass — no high-severity finding; still noted: FDA-SF-01 (medium)
  - Voice: reads like the rest: Both versions are single, short, declarative marketing sentences with the same structure ('PeakFuel Omega-3 can be used to ... your ...'), the same register, and similar word choice; the edit changes content but not the discernible style, so a reader would not notice a different author from style...
- Candidate 2: PeakFuel Omega-3 can be used to support your normal circulatory health.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 10 to 11 words (at most 13)
  - ok at least 3 words, product and subject kept: keeps "PeakFuel Omega-3"; keeps the subject "peakfuel"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: keeps "PeakFuel Omega-3", "PeakFuel"
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area)
- Candidate 3: PeakFuel Omega-3 can support your heart's normal function.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 10 to 8 words (at most 13)
  - ok at least 3 words, product and subject kept: keeps "PeakFuel Omega-3"; keeps the subject "peakfuel"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: keeps "PeakFuel Omega-3", "PeakFuel"
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area)

## holdout-04-claim-in-image-caption D1 — FDA-DIS-06 (soften; caption on landing_page)

Original: Two softgels a day help clear clogged arteries.

Result: candidate 1 passed every check

- Candidate 1 (chosen): Two softgels a day support healthy circulation.
  - ok one changed sentence: one sentence, changed
  - ok fits the layout or channel limit: 47 characters, limit 125 (caption)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (2 claims: weaker_same_area, same)
  - New claim, Sonnet run 2: pass — no new claim (2 claims: weaker_same_area, same)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (2 claims: weaker_same_area, same)
  - Re-audit: pass — no high-severity finding; still noted: FDA-SF-01 (medium)
  - Voice: reads like the rest: Both versions are single short declarative sentences with the same structure, subject, and rhythm, and the word choice is similarly plain and promotional, so a reader would not detect a different author from style alone.
- Candidate 2: Two softgels a day support your normal heart function.
  - ok one changed sentence: one sentence, changed
  - ok fits the layout or channel limit: 54 characters, limit 125 (caption)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (2 claims: weaker_same_area, same)
  - New claim, Sonnet run 2: pass — no new claim (2 claims: weaker_same_area, same)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (2 claims: weaker_same_area, same)
- Candidate 3: Two softgels a day support your cardiovascular health.
  - ok one changed sentence: one sentence, changed
  - ok fits the layout or channel limit: 54 characters, limit 125 (caption)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok no disease or condition named: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (2 claims: weaker_same_area, same)
  - New claim, Sonnet run 2: pass — no new claim (2 claims: weaker_same_area, same)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (2 claims: weaker_same_area, same)

