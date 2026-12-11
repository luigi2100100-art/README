# Step 6 rewrite, seen cards hv2-01 and hv2-05 after the feel/notice and certainty rules (not new evidence)

Log: tests/runs/20261211T174931-rewrite-anthropic/rewrite-log.json. Cost $0.0889, 33 calls, 1 cache hits.

Cards with wording: 2 of 2.

Sonnet new-claim check: 6 candidates checked twice; the two runs disagreed on 0. Haiku differed from the Sonnet decision on 0.

Calls by model: main client: 27 fresh calls, 1 cache hits, $0.0873, 2 format retries; comparison client (Haiku verify): 6 fresh calls, 0 cache hits, $0.0016, 0 format retries

## hv2-01-amare-depression D1 — FDA-DIS-01 (soften; list item on landing_page)

Original: Scientifically proven to: lower depression by 55%.

Result: candidate 1 passed every check

- Candidate 1 (chosen): Supports a healthy mood.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 7 to 4 words (at most 10)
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
  - Re-audit: pass — no high-severity finding; still noted: FDA-SF-01 (medium)
  - Voice: reads as edited: The BEFORE sentence is a bold, numeric clinical-style claim with a colon-led 'Scientifically proven to' structure, while the AFTER sentence is a short, soft, wellness-style phrasing. The shift in register, specificity, and rhythm is stark, so a reader would likely sense a different writer.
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
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area)
- Candidate 3: Supports your emotional well-being.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 7 to 4 words (at most 10)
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

## hv2-05-prevagen-clinically-shown D1 — FDA-DIS-02 (soften; list item on landing_page)

Original: PeakFuel Omega-3 is clinically shown to help with mild memory problems associated with aging.

Result: candidate 1 passed every check

- Candidate 1 (chosen): PeakFuel Omega-3 helps support normal brain function.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 14 to 7 words (at most 17)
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
  - Voice: reads as edited: The BEFORE sentence is a single long, hedged clinical claim with a qualified phrase ('mild memory problems associated with aging'), while the AFTER sentence is short, plain, and uses stock wellness phrasing ('helps support normal brain function'). The shift in length, rhythm and vocabulary is app...
- Candidate 2: PeakFuel Omega-3 helps support normal memory function as you age.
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
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area)
- Candidate 3: PeakFuel Omega-3 helps support healthy brain function.
  - ok one changed sentence: one sentence, changed
  - ok not too long: 14 to 7 words (at most 17)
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

