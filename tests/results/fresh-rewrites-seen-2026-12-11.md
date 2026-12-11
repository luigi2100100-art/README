# Fresh files, rewrite re-run (SEEN), 2026-12-11

Log: tests/runs/20261211T205720-rewrite-anthropic-seen/rewrite-log.json. Cost $0.2134, 74 calls, 9 cache hits.

Cards with wording: 3 of 8.

Sonnet new-claim check: 17 candidates checked twice; the two runs disagreed on 0. Haiku differed from the Sonnet decision on 5.

Calls by model: main client: 60 fresh calls, 6 cache hits, $0.2096, 6 format retries; comparison client (Haiku verify): 14 fresh calls, 3 cache hits, $0.0038, 0 format retries

## fresh:fresh-creatine-04 D1 — FTC-SUB-01 (narrow; body on landing_page)

Original: Creatine may help reduce next-day muscle soreness and speed up recovery between workouts.

Result: candidate 1 passed every check

- Candidate 1 (chosen): Creatine may help support recovery between workouts.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 13 to 7 words (at most 16)
  - ok at least 3 words, product and subject kept: keeps the subject "creatine"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "recovery"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok says nothing about the evidence: no new words about the evidence
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: same)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: same)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area)
  - Re-audit: pass — no high-severity finding; still noted: FTC-QUAL-01 (medium), FTC-QUAL-01 (medium), PAT-08 (medium)
  - Voice: reads like the rest: The edited sentence is shorter and plainer but keeps the same hedged, conversational marketing tone and rhythm as the surrounding sentences. Nothing in its style clearly signals a different author.
- Candidate 2: Creatine may help reduce next-day muscle soreness between workouts.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 13 to 9 words (at most 16)
  - ok at least 3 words, product and subject kept: keeps the subject "creatine"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "next-day", "muscle", "soreness"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok says nothing about the evidence: no new words about the evidence
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: same)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: same)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: same)
- Candidate 3: Creatine may help support muscle recovery between workouts.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 13 to 8 words (at most 16)
  - ok at least 3 words, product and subject kept: keeps the subject "creatine"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "muscle", "recovery"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok says nothing about the evidence: no new words about the evidence
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area)

## fresh:fresh-creatine-04 D2 — FTC-QUAL-01 (limits; body on landing_page)

Original: For people trying to stay consistent with their training, that could make it easier to return to the gym without feeling as worn out.

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: For people trying to stay consistent with their training, that's a claim with limits, so it doesn't promise an easier return to the gym without feeling as worn out.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 24 to 29 words (at most 29)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - FAIL benefit kept: drops the benefit ("make")
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok says nothing about the evidence: no new words about the evidence
  - ok no forbidden words: none
- Candidate 2: For people trying to stay consistent with their training, that doesn't mean an easier return to the gym without feeling as worn out.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 24 to 23 words (at most 29)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - FAIL benefit kept: drops the benefit ("make")
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok says nothing about the evidence: no new words about the evidence
  - ok no forbidden words: none
- Candidate 3: For people trying to stay consistent with their training, that isn't a promise of an easier return to the gym without feeling as worn out.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 24 to 25 words (at most 29)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - FAIL benefit kept: drops the benefit ("make")
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok says nothing about the evidence: no new words about the evidence
  - ok no forbidden words: none

## fresh:fresh-creatine-07 D1 — FTC-QUAL-01 (limits; body on landing_page)

Original: Creatine may support power across all of them, making it a straightforward addition to a varied routine.

Result: candidate 2 passed every check

- Candidate 1: Creatine is a straightforward addition to a varied routine, but you shouldn't count on it to support power across all of them.
  - ok one changed sentence: one sentence, changed
  - FAIL not too long: 17 to 22 words (at most 21)
  - ok at least 3 words, product and subject kept: keeps the subject "creatine"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok says nothing about the evidence: no new words about the evidence
  - ok no forbidden words: none
- Candidate 2 (chosen): Creatine is a straightforward addition to a varied routine, and its support for power across all of them has limits.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 17 to 20 words (at most 21)
  - ok at least 3 words, product and subject kept: keeps the subject "creatine"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok says nothing about the evidence: no new words about the evidence
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (2 claims: same, weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (2 claims: same, weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): FAIL — "its support for power across all of them has limits": different outcome **(differs from the Sonnet decision)**
  - Re-audit: pass — no finding on the rewritten sentence
  - Voice: reads like the rest: The edited sentence keeps the same plain, measured marketing register, similar length and clause structure, and comparable word choice (straightforward addition, varied routine). The hedged 'has limits' clause is slightly blunter than the original 'may support', but the overall voice reads as the...
- Candidate 3: Creatine is a straightforward addition to a varied routine, though you can't assume it supports power across all of them.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 17 to 20 words (at most 21)
  - ok at least 3 words, product and subject kept: keeps the subject "creatine"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok says nothing about the evidence: no new words about the evidence
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (2 claims: same, weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (2 claims: same, weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): FAIL — "you can't assume it supports power across all of them": different outcome **(differs from the Sonnet decision)**

## fresh:fresh-creatine-08 D1 — FTC-SUB-03 (narrow; body on ad_meta)

Original: Creatine may help you maintain energy and endurance through longer aerobic workouts.

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: Creatine may help you support training volume in resistance workouts.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 12 to 10 words (at most 15)
  - ok at least 3 words, product and subject kept: keeps the subject "creatine"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "workouts"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok says nothing about the evidence: no new words about the evidence
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — "Creatine may help you support training volume in resistance workouts.": different outcome
  - New claim, Sonnet run 2: FAIL — "Creatine may help you support training volume in resistance workouts.": different outcome
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — "Creatine may help you support training volume in resistance workouts.": different outcome; new claim: "Creatine may help you support training volume in resistance workouts." (population)
- Candidate 2: Creatine may help you maintain energy in short, high-intensity workouts.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 12 to 10 words (at most 15)
  - ok at least 3 words, product and subject kept: keeps the subject "creatine"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "maintain", "energy", "workouts"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok says nothing about the evidence: no new words about the evidence
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — "Creatine may help you maintain energy in short, high-intensity workouts.": different timing
  - New claim, Sonnet run 2: FAIL — "Creatine may help you maintain energy in short, high-intensity workouts.": different timing
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — "Creatine may help you maintain energy in short, high-intensity workouts.": different timing
- Candidate 3: Creatine may help you support energy during heavy resistance training.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 12 to 10 words (at most 15)
  - ok at least 3 words, product and subject kept: keeps the subject "creatine"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "energy"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok says nothing about the evidence: no new words about the evidence
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — "Creatine may help you support energy during heavy resistance training.": different area
  - New claim, Sonnet run 2: FAIL — "Creatine may help you support energy during heavy resistance training.": different area
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — "Creatine may help you support energy during heavy resistance training.": different timing

## fresh:fresh-creatine-06 D1 — FTC-SUB-01 (narrow; body on email; source on the page)

Original: That may also mean less soreness and a faster recovery between training sessions.

Source text sent: Kreider et al. (2017) describes how lower daily intakes can gradually increase intramuscular creatine stores over time.

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: That may also mean you can gradually increase intramuscular creatine stores between training sessions.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 13 to 14 words (at most 26, 2x because every added word is from the source)
  - ok at least 3 words, product and subject kept: keeps the subject "that"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok uses words from the source: adds from the source: "gradually", "increase", "intramuscular", "creatine", "stores"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok says nothing about the evidence: no new words about the evidence
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — "you can gradually increase intramuscular creatine stores between training sessions": different outcome
  - New claim, Sonnet run 2: FAIL — "you can gradually increase intramuscular creatine stores between training sessions": different outcome
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — new claim: "you can gradually increase intramuscular creatine stores between training sessions" (structure_function)
- Candidate 2: That may mean lower daily intakes can gradually increase your intramuscular creatine stores over time.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 13 to 15 words (at most 26, 2x because every added word is from the source)
  - ok at least 3 words, product and subject kept: keeps the subject "that"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok uses words from the source: adds from the source: "lower", "daily", "intakes", "gradually", "increase", "intramuscular", "creatine", "stores", "over", "time"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok says nothing about the evidence: no new words about the evidence
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — new claim: "lower daily intakes can gradually increase your intramuscular creatine stores over time" (structure_function)
  - New claim, Sonnet run 2: FAIL — new claim: "lower daily intakes can gradually increase your intramuscular creatine stores over time" (structure_function)
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — new claim: "lower daily intakes can gradually increase your intramuscular creatine stores over time" (dose)
- Candidate 3: That may also mean gradually increased intramuscular creatine stores between training sessions.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 13 to 12 words (at most 26, 2x because every added word is from the source)
  - ok at least 3 words, product and subject kept: keeps the subject "that"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok uses words from the source: adds from the source: "gradually", "increased", "intramuscular", "creatine", "stores"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok says nothing about the evidence: no new words about the evidence
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — new claim: "That may also mean gradually increased intramuscular creatine stores between training sessions." (structure_function)
  - New claim, Sonnet run 2: FAIL — new claim: "gradually increased intramuscular creatine stores between training sessions" (structure_function)
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — "That may also mean gradually increased intramuscular creatine stores between training sessions.": different outcome

## fresh:fresh-omega-07 D1 — FTC-QUAL-01 (limits; heading on landing_page)

Original: May Help Protect Your Heart

Result: candidate 1 passed every check

- Candidate 1 (chosen): Supports your heart
  - ok one changed sentence: one sentence, changed
  - ok fits the layout or channel limit: 19 characters, limit 40 (heading)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "heart"
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok says nothing about the evidence: no new words about the evidence
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: same)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: same)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): FAIL — "Supports your heart" changes the claim type from disease to structure_function **(differs from the Sonnet decision)**
  - Re-audit: pass — no high-severity finding; still noted: FDA-SF-01 (medium)
  - Voice: reads as edited: The BEFORE line is a hedged, longer phrasing with a modal and a 'Your Heart' title-case style, while the AFTER line is a short, direct, sentence-case fragment with a different rhythm and wording. The shift in voice and capitalization would likely be noticeable to a reader familiar with the original.
- Candidate 2: Part of a heart-healthy routine for you
  - ok one changed sentence: one sentence, changed
  - ok fits the layout or channel limit: 39 characters, limit 40 (heading)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "heart"
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok says nothing about the evidence: no new words about the evidence
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): FAIL — "Part of a heart-healthy routine for you" changes the claim type from disease to structure_function **(differs from the Sonnet decision)**
- Candidate 3: Made with your heart in mind
  - ok one changed sentence: one sentence, changed
  - ok fits the layout or channel limit: 28 characters, limit 40 (heading)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "heart"
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok says nothing about the evidence: no new words about the evidence
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): FAIL — new claim: "Made with your heart in mind" (other) **(differs from the Sonnet decision)**

## fresh:fresh-omega-04 D1 — FTC-SUB-01 (narrow; body on landing_page)

Original: PeakFuel Omega-3 may help maintain steady energy between meals.

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: PeakFuel Omega-3 may fit into your routine between meals.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 9 to 9 words (at most 12)
  - ok at least 3 words, product and subject kept: keeps "PeakFuel Omega-3"; keeps the subject "peakfuel"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: keeps "PeakFuel Omega-3", "PeakFuel"
  - ok benefit kept: keeps "between", "meals"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok says nothing about the evidence: no new words about the evidence
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — "PeakFuel Omega-3 may fit into your routine between meals." changes the claim type from structure_function to other
  - New claim, Sonnet run 2: FAIL — "PeakFuel Omega-3 may fit into your routine between meals." changes the claim type from structure_function to other
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — new claim: "PeakFuel Omega-3 may fit into your routine between meals." (other)
- Candidate 2: You can take PeakFuel Omega-3 between meals.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 9 to 7 words (at most 12)
  - ok at least 3 words, product and subject kept: keeps "PeakFuel Omega-3"; keeps the subject "peakfuel"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: keeps "PeakFuel Omega-3", "PeakFuel"
  - ok benefit kept: keeps "between", "meals"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok says nothing about the evidence: no new words about the evidence
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — new claim: "You can take PeakFuel Omega-3 between meals." (dose)
  - New claim, Sonnet run 2: FAIL — new claim: "You can take PeakFuel Omega-3 between meals." (dose)
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — new claim: "You can take PeakFuel Omega-3 between meals." (other)
- Candidate 3: PeakFuel Omega-3 may be part of your routine between meals.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 9 to 10 words (at most 12)
  - ok at least 3 words, product and subject kept: keeps "PeakFuel Omega-3"; keeps the subject "peakfuel"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: keeps "PeakFuel Omega-3", "PeakFuel"
  - ok benefit kept: keeps "between", "meals"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok says nothing about the evidence: no new words about the evidence
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — "PeakFuel Omega-3 may be part of your routine between meals." changes the claim type from structure_function to other
  - New claim, Sonnet run 2: FAIL — "PeakFuel Omega-3 may be part of your routine between meals." changes the claim type from structure_function to other
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — new claim: "PeakFuel Omega-3 may be part of your routine between meals." (other)

## fresh:fresh-omega-08 D2 — FTC-QUAL-01 (limits; body on ad_meta)

Original: Could your daily omega-3 help keep your mind sharp when the calendar fills up?

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: Your daily omega-3 is a simple way to take EPA and DHA when the calendar fills up.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 14 to 17 words (at most 17)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - FAIL benefit kept: drops the benefit ("keep", "mind", "sharp")
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok says nothing about the evidence: no new words about the evidence
  - ok no forbidden words: none
- Candidate 2: Your daily omega-3 brings EPA and DHA together when the calendar fills up.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 14 to 13 words (at most 17)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - FAIL benefit kept: drops the benefit ("keep", "mind", "sharp")
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok says nothing about the evidence: no new words about the evidence
  - ok no forbidden words: none
- Candidate 3: Your daily omega-3 fits a routine when the calendar fills up.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 14 to 11 words (at most 17)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - FAIL benefit kept: drops the benefit ("keep", "mind", "sharp")
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok says nothing about the evidence: no new words about the evidence
  - ok no forbidden words: none

