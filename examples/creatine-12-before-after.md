# creatine-12: decision cards before and after Part 0

Same saved model answers (option A, pass A, run 20261211T140113-anthropic-9a9c0d); only the report code changed. Open the two web pages side by side:

- Before: `examples/creatine-12-before/report.html` (6 decision cards, 8.8 per 1,000 words, over the target of 8).
- After: `examples/creatine-12-after/report.html` (2 decision cards, 2.9 per 1,000 words).

What changed on this page:
- The claim "may help you build muscle" was on 5 lines and got 5 cards with 4 different rules and mixed severity. It is now one card with all 5 locations, one primary rule (the study does not match the claim, high) and the other rules listed under "Also applies".
- The card offers "Keep the claim once, with clear limits" and says which line stays: the one next to the cited ISSN position stand. Choosing it logs one entry per location.
- "Help you build muscle" under the rule for health claims without evidence is now medium on its own ("check your evidence"): an ordinary claim on a page that cites a source. The card stays high because the study-mismatch rule is high.
- "Supports intramuscular creatine stores with daily use." keeps its own card (a different claim).
