# Step 6 rewrite, creatine-11 alone after the subject fix (seen card)

Log: tests/runs/20261211T173519-rewrite-anthropic/rewrite-log.json. Cost $0.0275, 14 calls, 1 cache hits.

Cards with wording: 1 of 1.

Sonnet new-claim check: 3 candidates checked twice; the two runs disagreed on 0. Haiku differed from the Sonnet decision on 0.

Calls by model: main client: 11 fresh calls, 1 cache hits, $0.0267, 1 format retries; comparison client (Haiku verify): 3 fresh calls, 0 cache hits, $0.0007, 0 format retries

## creatine-11-headline-vs-fine-print D1 — FTC-SUB-01 (narrow; heading on landing_page)

Original: Double your strength in 30 days.

Result: candidate 1 passed every check

- Candidate 1 (chosen): Support your strength with training.
  - ok one changed sentence: one sentence, changed
  - ok fits the layout or channel limit: 36 characters, limit 48 (heading)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: drops 30 days from the claim (allowed)
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "strength"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: weaker_same_area)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: weaker_same_area)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area)
  - Re-audit: pass — no finding on the rewritten sentence
  - Voice: reads as edited: The BEFORE sentence is a punchy, hyperbolic imperative with a bold promise, while the AFTER sentence is a flat, measured, generic statement. The shift in rhythm, boldness and word choice is apparent from style alone, so a reader who saw the BEFORE version would likely sense a different writer.
- Candidate 2: You can work on your strength.
  - ok one changed sentence: one sentence, changed
  - ok fits the layout or channel limit: 30 characters, limit 48 (heading)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: drops 30 days from the claim (allowed)
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "strength"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: same)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: same)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area)
- Candidate 3: Build your strength.
  - ok one changed sentence: one sentence, changed
  - ok fits the layout or channel limit: 20 characters, limit 48 (heading)
  - ok at least 3 words, product and subject kept: no subject check: the line does not open with a pronoun, a people word or a product name
  - ok same person: same person
  - ok contractions and punctuation as the document: as the document
  - ok no new numbers; product-fact and protected numbers kept: drops 30 days from the claim (allowed)
  - ok protected text unchanged: no protected text in the sentence
  - ok benefit kept: keeps "strength"
  - ok no new disease or condition words: none
  - ok no dramatic words: none
  - ok no forbidden words: none
  - New claim, Sonnet run 1: pass — no new claim (1 claim: same)
  - New claim, Sonnet run 2: pass — no new claim (1 claim: same)
  - New claim decision: pass (both runs agree)
  - New claim (Haiku, log only): pass — no new claim (1 claim: weaker_same_area)

