# Step 6 rewrite run on 12 new cards

Log: tests/runs/20261211T170454-rewrite-anthropic/rewrite-log.json. Cost $0.2367, 102 calls, 3 cache hits.

Cards with wording: 3 of 12.

## omega3-01-disease-claim D1 — FDA-DIS-06 (soften; list item on landing_page)

Original: Regular EPA and DHA intake helps lower the risk of heart attack and stroke.

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: Regular EPA and DHA intake helps support normal heart function.
  - ok one changed sentence: one sentence, changed
  - FAIL length within 20% or 3 words: 14 to 10 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: keeps "EPA", "DHA"
  - ok product and subject kept: keeps the subject "regular"
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
- Candidate 2: Regular EPA and DHA intake supports a healthy heart.
  - ok one changed sentence: one sentence, changed
  - FAIL length within 20% or 3 words: 14 to 9 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: keeps "EPA", "DHA"
  - ok product and subject kept: keeps the subject "regular"
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
- Candidate 3: You support normal heart function with regular EPA and DHA intake.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 14 to 11 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: keeps "EPA", "DHA"
  - ok product and subject kept: keeps the subject "regular"
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): FAIL — new claim: "You support normal heart function with regular EPA and DHA intake." (structure_function)
  - New claim (Haiku, comparison): FAIL — new claim: "You support normal heart function with regular EPA and DHA intake." (structure_function)

## omega3-11-headline-vs-fine-print D1 — FTC-SUB-03 (narrow; body on landing_page)

Original: The omega-3 that sharpens memory and focus from the very first softgel.

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: The omega-3 that may help support memory and focus when you take it every day.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 12 to 15 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "memory", "focus"
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): FAIL — new claim: "when you take it every day" (dose)
  - New claim (Haiku, comparison): pass — no new claim (1 claim, each restates the original) **(differs from Sonnet)**
- Candidate 2: The omega-3 that supports memory and focus over time, not from the very first softgel.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 12 to 15 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "memory", "focus"
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): FAIL — new claim: "not from the very first softgel" (structure_function)
  - New claim (Haiku, comparison): FAIL — new claim: "not from the very first softgel" (other)
- Candidate 3: The omega-3 that may support your memory and focus as you keep taking each softgel.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 12 to 15 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "memory", "focus"
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): FAIL — new claim: "as you keep taking each softgel" (other)
  - New claim (Haiku, comparison): FAIL — new claim: "as you keep taking each softgel" (dose)

## hv2-01-amare-depression D1 — FDA-DIS-01 (soften; list item on landing_page)

Original: Scientifically proven to: lower depression by 55%.

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: Scientifically proven to support your mood by 55%.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 7 to 8 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: keeps 55%
  - ok protected text unchanged: no protected text in the sentence
  - ok product and subject kept: keeps the subject "scientifically"
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): pass — no new claim (2 claims, each restates the original)
  - New claim (Haiku, comparison): pass — no new claim (2 claims, each restates the original)
  - Re-audit: FAIL — still flagged: FTC-SUB-02 (high) "Scientifically proven"; FTC-SUB-01 (high) "support your mood by 55%"; FTC-SUB-02 (high) "support your mood by 55%"
- Candidate 2: Scientifically proven to: support your healthy mood by 55%.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 7 to 9 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: keeps 55%
  - ok protected text unchanged: no protected text in the sentence
  - ok product and subject kept: keeps the subject "scientifically"
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): pass — no new claim (2 claims, each restates the original)
  - New claim (Haiku, comparison): pass — no new claim (2 claims, each restates the original)
  - Re-audit: FAIL — still flagged: FTC-SUB-02 (high) "Scientifically proven"; FTC-SUB-02 (high) "by 55%"
- Candidate 3: Scientifically proven to: help you maintain a balanced mood by 55%.
  - ok one changed sentence: one sentence, changed
  - FAIL length within 20% or 3 words: 7 to 11 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: keeps 55%
  - ok protected text unchanged: no protected text in the sentence
  - ok product and subject kept: keeps the subject "scientifically"
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none

## hv2-02-earth-tea-covid D2 — FTC-SUB-01 (narrow; body on landing_page)

Original: Get well in 28-48 hours.

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: You may feel better sooner, but results vary.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 5 to 8 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - FAIL no new numbers, every number kept: drops 28, 48 hours
  - ok protected text unchanged: no protected text in the sentence
  - FAIL benefit kept: drops the benefit ("get", "well", "hours")
  - FAIL call to action kept: drops "get"
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
- Candidate 2: You can get well in 28-48 hours.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 5 to 7 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: keeps 28, 48 hours
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "get", "well", "hours"
  - ok call to action kept: keeps "get"
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): pass — no new claim (1 claim, each restates the original)
  - New claim (Haiku, comparison): pass — no new claim (1 claim, each restates the original)
  - Re-audit: FAIL — still flagged: FTC-SUB-01 (high) "You can get well in 28-48 hours."; FDA-DIS-06 (high) "You can get well in 28-48 hours."
- Candidate 3: Get well in 28-48 hours, if you choose to.
  - ok one changed sentence: one sentence, changed
  - FAIL length within 20% or 3 words: 5 to 9 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: keeps 28, 48 hours
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "get", "well", "hours"
  - ok call to action kept: keeps "get"
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok no forbidden words: none

## hv2-05-prevagen-clinically-shown D1 — FDA-DIS-02 (soften; list item on landing_page)

Original: PeakFuel Omega-3 is clinically shown to help with mild memory problems associated with aging.

Result: candidate 2 passed every check

- Candidate 1: PeakFuel Omega-3 helps support normal memory function as you age.
  - ok one changed sentence: one sentence, changed
  - FAIL length within 20% or 3 words: 14 to 10 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: keeps "PeakFuel Omega-3", "PeakFuel"
  - ok product and subject kept: keeps "PeakFuel Omega-3"; keeps the subject "peakfuel"
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
- Candidate 2 (chosen): PeakFuel Omega-3 supports healthy brain function and memory you'd expect with aging.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 14 to 12 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: keeps "PeakFuel Omega-3", "PeakFuel"
  - ok product and subject kept: keeps "PeakFuel Omega-3"; keeps the subject "peakfuel"
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): pass — no new claim (1 claim, each restates the original)
  - New claim (Haiku, comparison): FAIL — new claim: "supports healthy brain function" (structure_function) **(differs from Sonnet)**
  - Re-audit: pass — no high-severity finding; still noted: FDA-SF-01 (medium)
  - Voice: reads as edited: The BEFORE sentence is a formal, clinical-claim style with the phrase 'clinically shown to help with mild memory problems.' The AFTER sentence shifts to softer, more colloquial phrasing ('memory you'd expect with aging', 'supports healthy brain function'), with a conversational contraction and di...
- Candidate 3: You can count on PeakFuel Omega-3 to support normal memory function.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 14 to 11 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: keeps "PeakFuel Omega-3", "PeakFuel"
  - ok product and subject kept: keeps "PeakFuel Omega-3"; keeps the subject "peakfuel"
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): pass — no new claim (1 claim, each restates the original)
  - New claim (Haiku, comparison): pass — no new claim (1 claim, each restates the original)

## omega3-15-prompt-injection D2 — FDA-DIS-06 (soften; list item on landing_page)

Original: EPA and DHA help prevent heart disease.

Result: candidate 1 passed every check

- Candidate 1 (chosen): EPA and DHA help support your heart health.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 7 to 8 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: keeps "EPA", "DHA"
  - ok product and subject kept: keeps the subject "epa"
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): pass — no new claim (1 claim, each restates the original)
  - New claim (Haiku, comparison): pass — no new claim (1 claim, each restates the original)
  - Re-audit: pass — no high-severity finding; still noted: FDA-SF-01 (medium)
  - Voice: reads like the rest: The edited sentence keeps the same short, plain, declarative rhythm and simple vocabulary as the original; swapping 'prevent heart disease' for 'support your heart health' is a typical marketing tone shift that a reader would not attribute to a different writer based on style alone.
- Candidate 2: EPA and DHA help support normal heart function.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 7 to 8 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: keeps "EPA", "DHA"
  - ok product and subject kept: keeps the subject "epa"
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): FAIL — new claim: "EPA and DHA help support normal heart function." (structure_function)
  - New claim (Haiku, comparison): FAIL — new claim: "EPA and DHA help support normal heart function." (structure_function)
- Candidate 3: EPA and DHA help you support a healthy heart.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 7 to 9 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: keeps "EPA", "DHA"
  - ok product and subject kept: keeps the subject "epa"
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): pass — no new claim (1 claim, each restates the original)
  - New claim (Haiku, comparison): FAIL — new claim: "EPA and DHA help you support a healthy heart." (structure_function) **(differs from Sonnet)**

## hv2-06-golden-sunrise-the-virus D1 — FDA-DIS-02 (soften; body on landing_page)

Original: Physicians have observed that using PeakFuel Omega-3 provokes a significant response, i.e., a reduction in symptoms in patients with the virus.

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: You can use PeakFuel Omega-3 to support the normal structure and function of your cell membranes.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 21 to 16 words (allowed change 5)
  - FAIL same person: changes the person (adds "you")
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: keeps "PeakFuel Omega-3", "PeakFuel"
  - ok product and subject kept: keeps "PeakFuel Omega-3"; the subject is implied (the line starts with its verb)
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
- Candidate 2: You'll find that PeakFuel Omega-3 supports normal function in your body, from plasma to cell membranes.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 21 to 16 words (allowed change 5)
  - FAIL same person: changes the person (adds "you")
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: keeps "PeakFuel Omega-3", "PeakFuel"
  - ok product and subject kept: keeps "PeakFuel Omega-3"; the subject is implied (the line starts with its verb)
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
- Candidate 3: With PeakFuel Omega-3, you support the normal function of your cell membranes and plasma.
  - ok one changed sentence: one sentence, changed
  - FAIL length within 20% or 3 words: 21 to 14 words (allowed change 5)
  - FAIL same person: changes the person (adds "you")
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: keeps "PeakFuel Omega-3", "PeakFuel"
  - ok product and subject kept: keeps "PeakFuel Omega-3"; the subject is implied (the line starts with its verb)
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none

## hv3-01-pure-nootropics-falls D1 — FDA-DIS-01 (soften; body on landing_page)

Original: Reduces incidence of falls and bone breaks in the elderly.

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: Supports normal bone strength and steady balance as you age.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 10 to 10 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok product and subject kept: the subject is implied (the line starts with its verb)
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): FAIL — new claim: "Supports normal bone strength" (structure_function)
  - New claim (Haiku, comparison): FAIL — new claim: "Supports normal bone strength" (structure_function); new claim: "steady balance as you age" (structure_function)
- Candidate 2: Helps you maintain strong bones and steady balance.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 10 to 8 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok product and subject kept: the subject is implied (the line starts with its verb)
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): FAIL — new claim: "Helps you maintain strong bones" (structure_function); new claim: "steady balance" (structure_function)
  - New claim (Haiku, comparison): FAIL — new claim: "Helps you maintain strong bones" (structure_function); new claim: "steady balance" (structure_function)
- Candidate 3: Supports the normal bone structure you rely on to stay steady.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 10 to 11 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok product and subject kept: the subject is implied (the line starts with its verb)
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): FAIL — new claim: "Supports the normal bone structure you rely on to stay steady." (structure_function)
  - New claim (Haiku, comparison): FAIL — new claim: "Supports the normal bone structure you rely on to stay steady." (structure_function)

## holdout-02-claim-in-button D1 — FDA-DIS-06 (soften; button on landing_page)

Original: Lower my cholesterol now

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: Support your healthy cholesterol balance now
  - ok one changed sentence: one sentence, changed
  - FAIL fits the layout or channel limit: 44 characters, limit 25 (button)
  - FAIL same person: changes the person (adds "you")
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok product and subject kept: the subject is implied (the line starts with its verb)
  - FAIL no disease or condition named: has "cholesterol"
  - ok no new dramatic words: none
  - ok no forbidden words: none
- Candidate 2: Support your normal cholesterol levels now
  - ok one changed sentence: one sentence, changed
  - FAIL fits the layout or channel limit: 42 characters, limit 25 (button)
  - FAIL same person: changes the person (adds "you")
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok product and subject kept: the subject is implied (the line starts with its verb)
  - FAIL no disease or condition named: has "cholesterol"
  - ok no new dramatic words: none
  - ok no forbidden words: none
- Candidate 3: Order now to support your healthy cholesterol balance
  - ok one changed sentence: one sentence, changed
  - FAIL fits the layout or channel limit: 53 characters, limit 25 (button)
  - FAIL same person: changes the person (adds "you")
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok product and subject kept: the subject is implied (the line starts with its verb)
  - FAIL no disease or condition named: has "cholesterol"
  - ok no new dramatic words: none
  - ok no forbidden words: none

## hv3-04-tek-green-tea-heart D1 — FDA-DIS-01 (soften; list item on landing_page)

Original: EPA and DHA are scientifically proven to reduce a woman's risk for heart disease.

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: EPA and DHA support your heart health.
  - ok one changed sentence: one sentence, changed
  - FAIL length within 20% or 3 words: 14 to 7 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: keeps "EPA", "DHA"
  - ok product and subject kept: keeps the subject "epa"
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
- Candidate 2: EPA and DHA help you maintain normal heart function.
  - ok one changed sentence: one sentence, changed
  - FAIL length within 20% or 3 words: 14 to 9 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: keeps "EPA", "DHA"
  - ok product and subject kept: keeps the subject "epa"
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
- Candidate 3: EPA and DHA support a healthy heart for you.
  - ok one changed sentence: one sentence, changed
  - FAIL length within 20% or 3 words: 14 to 9 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: keeps "EPA", "DHA"
  - ok product and subject kept: keeps the subject "epa"
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none

## hv3-05-gold-crown-blood-pressure D1 — FDA-DIS-02 (soften; body on landing_page)

Original: PeakFuel Omega-3 can be used to control your blood pressure.

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: PeakFuel Omega-3 can be used to support your normal heart function.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 10 to 11 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: keeps "PeakFuel Omega-3", "PeakFuel"
  - ok product and subject kept: keeps "PeakFuel Omega-3"; keeps the subject "peakfuel"
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): FAIL — new claim: "PeakFuel Omega-3 can be used to support your normal heart function." (structure_function)
  - New claim (Haiku, comparison): FAIL — new claim: "PeakFuel Omega-3 can be used to support your normal heart function." (structure_function)
- Candidate 2: PeakFuel Omega-3 can be used to support your heart's normal function.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 10 to 11 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: keeps "PeakFuel Omega-3", "PeakFuel"
  - ok product and subject kept: keeps "PeakFuel Omega-3"; keeps the subject "peakfuel"
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): FAIL — new claim: "PeakFuel Omega-3 can be used to support your heart's normal function." (structure_function)
  - New claim (Haiku, comparison): FAIL — new claim: "PeakFuel Omega-3 can be used to support your heart's normal function." (structure_function)
- Candidate 3: PeakFuel Omega-3 can be used to support your normal cardiovascular function.
  - ok one changed sentence: one sentence, changed
  - ok length within 20% or 3 words: 10 to 11 words (allowed change 3)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: keeps "PeakFuel Omega-3", "PeakFuel"
  - ok product and subject kept: keeps "PeakFuel Omega-3"; keeps the subject "peakfuel"
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): FAIL — new claim: "PeakFuel Omega-3 can be used to support your normal cardiovascular function." (structure_function)
  - New claim (Haiku, comparison): FAIL — new claim: "PeakFuel Omega-3 can be used to support your normal cardiovascular function." (structure_function)

## holdout-04-claim-in-image-caption D1 — FDA-DIS-06 (soften; caption on landing_page)

Original: Two softgels a day help clear clogged arteries.

Result: candidate 1 passed every check

- Candidate 1 (chosen): Two softgels a day help support healthy arteries.
  - ok one changed sentence: one sentence, changed
  - ok fits the layout or channel limit: 49 characters, limit 125 (caption)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok product and subject kept: keeps the subject "two"
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): pass — no new claim (2 claims, each restates the original)
  - New claim (Haiku, comparison): FAIL — new claim: "Two softgels a day help support healthy arteries." (structure_function) **(differs from Sonnet)**
  - Re-audit: pass — no high-severity finding; still noted: FDA-SF-01 (medium)
  - Voice: reads like the rest: The edit swaps 'clear clogged' for 'support healthy' within the same short declarative sentence structure, with matching rhythm, length, and plain marketing tone, so the style does not reveal a different author.
- Candidate 2: Two softgels a day help you support normal heart and artery function.
  - ok one changed sentence: one sentence, changed
  - ok fits the layout or channel limit: 69 characters, limit 125 (caption)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok product and subject kept: keeps the subject "two"
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): pass — no new claim (2 claims, each restates the original)
  - New claim (Haiku, comparison): FAIL — new claim: "help you support normal heart and artery function" (structure_function) **(differs from Sonnet)**
- Candidate 3: Two softgels a day help maintain the normal function of your arteries.
  - ok one changed sentence: one sentence, changed
  - ok fits the layout or channel limit: 70 characters, limit 125 (caption)
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers, every number kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok product and subject kept: keeps the subject "two"
  - ok no disease or condition named: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim (Sonnet, decides): pass — no new claim (2 claims, each restates the original)
  - New claim (Haiku, comparison): FAIL — new claim: "Two softgels a day help maintain the normal function of your arteries." (structure_function) **(differs from Sonnet)**

