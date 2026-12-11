# Step 6 rewrite on the fresh unseen set (blind, not scored)

Log: tests/runs/20261211T200335-rewrite-anthropic/rewrite-log.json. Cost $0.2644, 82 calls, 0 cache hits.

Cards with wording: 2 of 10.

Sonnet new-claim check: 18 candidates checked twice; the two runs disagreed on 0. Haiku differed from the Sonnet decision on 1.

Calls by model: main client: 64 fresh calls, 0 cache hits, $0.2586, 5 format retries; comparison client (Haiku verify): 18 fresh calls, 0 cache hits, $0.0058, 0 format retries

## fresh:fresh-creatine-04 D1 — FTC-SUB-01 (narrow; body on landing_page)

Original: Creatine may help reduce next-day muscle soreness and speed up recovery between workouts.

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: Creatine may support muscle power in heavy, high-intensity exercise.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 13 to 9 words (at most 16)
  - ok at least 3 words, product and subject kept: keeps the subject "creatine"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "muscle"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — new claim: "Creatine may support muscle power in heavy, high-intensity exercise." (structure_function)
  - New claim, Sonnet run 2: FAIL — new claim: "Creatine may support muscle power in heavy, high-intensity exercise." (structure_function)
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — "Creatine may support muscle power in heavy, high-intensity exercise.": different outcome
- Candidate 2: Creatine may help support muscle power between workouts.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 13 to 8 words (at most 16)
  - ok at least 3 words, product and subject kept: keeps the subject "creatine"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "muscle"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — "Creatine may help support muscle power between workouts.": different outcome
  - New claim, Sonnet run 2: FAIL — "Creatine may help support muscle power between workouts.": different outcome
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — "Creatine may help support muscle power between workouts.": different outcome
- Candidate 3: Creatine may help support performance in heavy, high-intensity workouts.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 13 to 9 words (at most 16)
  - ok at least 3 words, product and subject kept: keeps the subject "creatine"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - FAIL benefit kept: drops the benefit ("next-day", "muscle", "soreness", "speed", "recovery")
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok no forbidden words: none

## fresh:fresh-creatine-04 D2 — FTC-QUAL-01 (limits; body on landing_page)

Original: For people trying to stay consistent with their training, that could make it easier to return to the gym without feeling as worn out.

Result: candidate 2 passed every check

- Candidate 1: For people trying to stay consistent with their training, that hasn't been shown to make it easier to return to the gym without feeling as worn out.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 24 to 27 words (at most 29)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "make"
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: same)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: same)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (3 claims: same, same, same)
  - Re-audit: FAIL — still flagged: FTC-DISC-01 (high) "that hasn't been shown to make it easier to return to the gym without feeling as worn out"
- Candidate 2 (chosen): For people trying to stay consistent with their training, that isn't known to make it easier to return to the gym without feeling as worn out.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 24 to 26 words (at most 29)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "make"
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (2 claims: weaker_same_area, same)
  - New claim, Sonnet run 2: pass — no new claim (2 claims: weaker_same_area, same)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (2 claims: same, same)
  - Re-audit: pass — no finding on the rewritten sentence
  - Voice: reads like the rest: The edited sentence keeps the same plain, measured marketing register and rhythm; swapping 'could make it easier' for 'isn't known to make it easier' is a meaning change but the wording style remains consistent with the surrounding copy, so a reader would not notice a different author from style...
- Candidate 3: For people trying to stay consistent with their training, that hasn't been confirmed to make it easier to return to the gym.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 24 to 22 words (at most 29)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "make"
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (2 claims: same, same)

## fresh:fresh-creatine-05 D1 — PAT-08 (limits; body on landing_page)

Original: For adults 19+, creatine may support muscle power and training volume during heavy, high-intensity (anaerobic) exercise.

Source text sent: The position stand by Kreider et al. (2017) describes the role of creatine supplementation in phosphocreatine stores and ATP resynthesis during heavy anaerobic exercise.

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: For adults 19+, creatine plays a role in phosphocreatine stores and ATP resynthesis during heavy, high-intensity (anaerobic) exercise.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 16 to 18 words (at most 20)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: keeps 19
  - ok protected text unchanged: keeps "19"
  - ok benefit kept: keeps "during", "heavy", "high-intensity", "anaerobic", "exercise"
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — "creatine plays a role in phosphocreatine stores and ATP resynthesis during heavy, high-intensity (anaerobic) exercise": different outcome
  - New claim, Sonnet run 2: FAIL — "creatine plays a role in phosphocreatine stores and ATP resynthesis during heavy, high-intensity (anaerobic) exercise": different outcome
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — "creatine plays a role in phosphocreatine stores and ATP resynthesis during heavy, high-intensity (anaerobic) exercise": different outcome
- Candidate 2: For adults 19+, creatine supplementation plays a role in phosphocreatine stores and ATP resynthesis during heavy, high-intensity (anaerobic) exercise (Kreider et al., 2017).
  - ok one changed sentence: one sentence, changed
  - FAIL not too long: 16 to 23 words (at most 20)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - FAIL no new numbers; product-fact and protected numbers kept: adds 2017
  - ok protected text unchanged: keeps "19"
  - ok benefit kept: keeps "during", "heavy", "high-intensity", "anaerobic", "exercise"
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - FAIL source wording copied exactly: not on the page: "(Kreider et al., 2017)"
  - ok no forbidden words: none
- Candidate 3: For adults 19+, creatine is described as playing a role in ATP resynthesis during heavy, high-intensity (anaerobic) exercise.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 16 to 18 words (at most 20)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: keeps 19
  - ok protected text unchanged: keeps "19"
  - ok benefit kept: keeps "during", "heavy", "high-intensity", "anaerobic", "exercise"
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — "creatine is described as playing a role in ATP resynthesis during heavy, high-intensity (anaerobic) exercise": different outcome
  - New claim, Sonnet run 2: FAIL — "creatine is described as playing a role in ATP resynthesis during heavy, high-intensity (anaerobic) exercise": different outcome
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — "creatine is described as playing a role in ATP resynthesis during heavy, high-intensity (anaerobic) exercise": different outcome

## fresh:fresh-creatine-07 D1 — FTC-QUAL-01 (limits; body on landing_page)

Original: Creatine may support power across all of them, making it a straightforward addition to a varied routine.

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: Creatine may support power, but the evidence doesn't cover all of them, so it's one option for a varied routine.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 17 to 20 words (at most 21)
  - ok at least 3 words, product and subject kept: keeps the subject "creatine"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — new claim: "the evidence doesn't cover all of them" (scientific_support)
  - New claim, Sonnet run 2: FAIL — new claim: "the evidence doesn't cover all of them" (scientific_support)
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — "the evidence doesn't cover all of them" changes the claim type from structure_function to scientific_support
- Candidate 2: Creatine has only limited evidence for power across all of them, so it's an option for a varied routine.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 17 to 19 words (at most 21)
  - ok at least 3 words, product and subject kept: keeps the subject "creatine"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — "Creatine has only limited evidence for power across all of them" changes the claim type from structure_function to scientific_support
  - New claim, Sonnet run 2: FAIL — "Creatine has only limited evidence for power across all of them" changes the claim type from structure_function to scientific_support
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — "Creatine has only limited evidence for power across all of them" changes the claim type from structure_function to scientific_support
- Candidate 3: Creatine may support power, though the evidence doesn't show this across all of them, making it an option for a varied routine.
  - ok one changed sentence: one sentence, changed
  - FAIL not too long: 17 to 22 words (at most 21)
  - ok at least 3 words, product and subject kept: keeps the subject "creatine"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok no forbidden words: none

## fresh:fresh-creatine-08 D1 — FTC-SUB-03 (narrow; body on ad_meta)

Original: Creatine may help you maintain energy and endurance through longer aerobic workouts.

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: Creatine may help you support training volume in heavy resistance training.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 12 to 11 words (at most 15)
  - ok at least 3 words, product and subject kept: keeps the subject "creatine"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - FAIL benefit kept: drops the benefit ("maintain", "energy", "through", "longer", "aerobic", "workouts")
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok no forbidden words: none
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
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — "Creatine may help you maintain energy in short, high-intensity workouts.": different timing
  - New claim, Sonnet run 2: FAIL — "Creatine may help you maintain energy in short, high-intensity workouts.": different timing
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — "Creatine may help you maintain energy in short, high-intensity workouts.": different timing
- Candidate 3: Creatine may help you maintain energy during heavy resistance training.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 12 to 10 words (at most 15)
  - ok at least 3 words, product and subject kept: keeps the subject "creatine"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "maintain", "energy"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — "Creatine may help you maintain energy during heavy resistance training.": different area
  - New claim, Sonnet run 2: FAIL — "Creatine may help you maintain energy during heavy resistance training.": different area
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — "Creatine may help you maintain energy during heavy resistance training.": different timing

## fresh:fresh-creatine-06 D1 — FTC-SUB-01 (narrow; body on email; source on the page)

Original: That may also mean less soreness and a faster recovery between training sessions.

Source text sent: Kreider et al. (2017) describes how lower daily intakes can gradually increase intramuscular creatine stores over time.

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: That may also mean you can increase intramuscular creatine stores between training sessions.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 13 to 13 words (at most 26, 2x because every added word is from the source)
  - ok at least 3 words, product and subject kept: keeps the subject "that"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok uses words from the source: adds from the source: "increase", "intramuscular", "creatine", "stores"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — "you can increase intramuscular creatine stores between training sessions": different outcome
  - New claim, Sonnet run 2: FAIL — "you can increase intramuscular creatine stores between training sessions": different outcome
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — "That may also mean you can increase intramuscular creatine stores between training sessions.": different outcome
- Candidate 2: That may also mean lower daily intakes can gradually increase intramuscular creatine stores between training sessions.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 13 to 16 words (at most 26, 2x because every added word is from the source)
  - ok at least 3 words, product and subject kept: keeps the subject "that"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok uses words from the source: adds from the source: "lower", "daily", "intakes", "gradually", "increase", "intramuscular", "creatine", "stores"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — "lower daily intakes can gradually increase intramuscular creatine stores between training sessions": different outcome; new claim: "lower daily intakes" (dose); new claim: "gradually increase" (structure_function)
  - New claim, Sonnet run 2: FAIL — "lower daily intakes can gradually increase intramuscular creatine stores between training sessions": different outcome; new claim: "lower daily intakes" (dose); new claim: "gradually increase" (structure_function)
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — new claim: "lower daily intakes can gradually increase intramuscular creatine stores between training sessions" (dose)
- Candidate 3: That may also mean intramuscular creatine stores can gradually increase over time between training sessions.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 13 to 15 words (at most 26, 2x because every added word is from the source)
  - ok at least 3 words, product and subject kept: keeps the subject "that"
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok uses words from the source: adds from the source: "intramuscular", "creatine", "stores", "gradually", "increase", "over", "time"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — new claim: "intramuscular creatine stores can gradually increase over time between training sessions" (structure_function)
  - New claim, Sonnet run 2: FAIL — new claim: "intramuscular creatine stores can gradually increase over time between training sessions" (structure_function)
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — "intramuscular creatine stores can gradually increase over time between training sessions": different outcome

## fresh:fresh-omega-05 D1 — FTC-QUAL-01 (limits; body on landing_page)

Original: Taking PeakFuel Omega-3 with a meal may improve tolerability.

Result: candidate 3 passed every check

- Candidate 1: Taking PeakFuel Omega-3 with a meal has not been confirmed to improve tolerability.
  - ok one changed sentence: one sentence, changed
  - FAIL not too long: 9 to 13 words (at most 12)
  - ok at least 3 words, product and subject kept: keeps "PeakFuel Omega-3"; no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: keeps "PeakFuel Omega-3", "PeakFuel"
  - ok benefit kept: keeps "taking", "omega-3", "meal", "improve", "tolerability"
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
- Candidate 2: No study on this page shows that taking PeakFuel Omega-3 with a meal improves tolerability.
  - ok one changed sentence: one sentence, changed
  - FAIL not too long: 9 to 15 words (at most 12)
  - ok at least 3 words, product and subject kept: keeps "PeakFuel Omega-3"; no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: keeps "PeakFuel Omega-3", "PeakFuel"
  - ok benefit kept: keeps "taking", "omega-3", "meal", "improve", "tolerability"
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
- Candidate 3 (chosen): Taking PeakFuel Omega-3 with a meal is not shown to improve tolerability.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 9 to 12 words (at most 12)
  - ok at least 3 words, product and subject kept: keeps "PeakFuel Omega-3"; no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: keeps "PeakFuel Omega-3", "PeakFuel"
  - ok benefit kept: keeps "taking", "omega-3", "meal", "improve", "tolerability"
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: same)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: same)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): FAIL — "Taking PeakFuel Omega-3 with a meal is not shown to improve tolerability.": different outcome **(differs from the Sonnet decision)**
  - Re-audit: pass — no finding on the rewritten sentence
  - Voice: reads like the rest: The edited sentence keeps the same short, plain, declarative rhythm and vocabulary as the original; swapping 'may improve' for 'is not shown to improve' is a hedging change that fits the same compliance-style marketing voice, so a reader familiar with the BEFORE text would not sense a different a...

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
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — "PeakFuel Omega-3 may fit into your routine between meals." changes the claim type from structure_function to other
  - New claim, Sonnet run 2: FAIL — "PeakFuel Omega-3 may fit into your routine between meals." changes the claim type from structure_function to other
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — new claim: "PeakFuel Omega-3 may fit into your routine between meals." (other)
- Candidate 2: You may take PeakFuel Omega-3 between meals.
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
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — new claim: "You may take PeakFuel Omega-3 between meals." (dose)
  - New claim, Sonnet run 2: FAIL — new claim: "You may take PeakFuel Omega-3 between meals." (dose)
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — new claim: "You may take PeakFuel Omega-3 between meals." (dose)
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
  - ok no forbidden words: none
  - New claim, Sonnet run 1: FAIL — "PeakFuel Omega-3 may be part of your routine between meals." changes the claim type from structure_function to other
  - New claim, Sonnet run 2: FAIL — "PeakFuel Omega-3 may be part of your routine between meals." changes the claim type from structure_function to other
  - New claim decision: FAIL (both runs agree)
  - New claim (Haiku, log only): FAIL — new claim: "PeakFuel Omega-3 may be part of your routine between meals." (other)

## fresh:fresh-omega-07 D1 — FTC-QUAL-01 (limits; heading on landing_page)

Original: May Help Protect Your Heart

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: Early research on protecting your heart is limited and has not been confirmed.
  - ok one changed sentence: one sentence, changed
  - FAIL fits the layout or channel limit: 78 characters, limit 40 (heading)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "heart"
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
- Candidate 2: Protect Your Heart: evidence is limited and unconfirmed.
  - ok one changed sentence: one sentence, changed
  - FAIL fits the layout or channel limit: 56 characters, limit 40 (heading)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "heart"
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
- Candidate 3: Evidence that this helps protect your heart is limited and not confirmed.
  - ok one changed sentence: one sentence, changed
  - FAIL fits the layout or channel limit: 73 characters, limit 40 (heading)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "heart"
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok no forbidden words: none

## fresh:fresh-omega-08 D2 — FTC-QUAL-01 (limits; body on ad_meta)

Original: Could your daily omega-3 help keep your mind sharp when the calendar fills up?

Result: no candidate passed every check: no wording; the card stays a decision with its options

- Candidate 1: Could your daily omega-3 be linked to a sharp mind when the calendar fills up, though the evidence has limits?
  - ok one changed sentence: one sentence, changed
  - FAIL not too long: 14 to 20 words (at most 17)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "mind", "sharp"
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
- Candidate 2: Does your daily omega-3 keep your mind sharp when the calendar fills up, or is the evidence still limited?
  - ok one changed sentence: one sentence, changed
  - FAIL not too long: 14 to 19 words (at most 17)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "keep", "mind", "sharp"
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok no forbidden words: none
- Candidate 3: Could your daily omega-3 matter for a sharp mind when the calendar fills up, given that the evidence is limited?
  - ok one changed sentence: one sentence, changed
  - FAIL not too long: 14 to 20 words (at most 17)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: no numbers
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "mind", "sharp"
  - ok no new disease or condition words: none
  - ok no new dramatic words: none
  - ok no forbidden words: none

