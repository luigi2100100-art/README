# Part 0 before and after (same saved model answers, code only)

Before = the code before Part 0; after = cards by claim with one primary rule, "keep it once", disclaimer notes, FTC-SUB-01 severity by claim, and rejected medium health claims kept under "worth a look". No model calls: every number comes from the saved runs listed.

| Run | Strict high / all (before → after) | Any rule high / all | Clean docs: cards (before → after) | Cards | Cards per 1,000 words | Docs over 8 per 1,000 words | Highest per 1,000 words | Disclaimer lines as their own card | Worth a look | Set aside |
|---|---|---|---|---|---|---|---|---|---|---|
| A | 18/19, 27/28 → 18/19, 27/28 | 19/19, 28/28 → 19/19, 28/28 | 0 → 0 | 46 → 35 | 1.16 → 0.89 | 1 → 0 | 8.8 → 3.0 | 4 → 0 | 136 → 136 | 44 → 44 |
| B | 18/19, 27/28 → 18/19, 27/28 | 19/19, 28/28 → 19/19, 28/28 | 0 → 0 | 47 → 37 | 1.19 → 0.94 | 0 → 0 | 7.3 → 3.0 | 4 → 0 | 182 → 194 | 66 → 54 |
| C-original | 18/19, 27/28 → 18/19, 27/28 | 19/19, 28/28 → 19/19, 28/28 | 0 → 0 | 38 → 33 | 0.96 → 0.83 | 0 → 0 | 4.4 → 3.0 | 0 → 0 | 133 → 134 | 67 → 66 |
| C-holdout | 4/4, 4/4 → 4/4, 4/4 | 4/4, 4/4 → 4/4, 4/4 | 0 → 0 | 4 → 4 | 0.82 → 0.82 | 0 → 0 | 1.5 → 1.5 | 0 → 0 | 21 → 21 | 9 → 9 |
| C-holdout-v2 | 4/5, 5/6 → 4/5, 5/6 | 4/5, 5/6 → 4/5, 5/6 | 0 → 0 | 6 → 6 | 1.00 → 1.00 | 0 → 0 | 1.7 → 1.7 | 0 → 0 | 25 → 25 | 7 → 7 |
| C-holdout-v3 | 5/5, 8/8 → 5/5, 8/8 | 5/5, 8/8 → 5/5, 8/8 | 0 → 0 | 8 → 8 | 0.63 → 0.63 | 0 → 0 | 1.5 → 1.5 | 0 → 0 | 46 → 46 | 15 → 15 |
| C-holdout-v4 | 14/14, 14/14 → 14/14, 14/14 | 14/14, 14/14 → 14/14, 14/14 | 0 → 0 | 15 → 15 | 1.13 → 1.13 | 0 → 0 | 2.9 → 2.9 | 0 → 0 | 48 → 48 | 17 → 17 |

## Owner checks

- No planted serious problem dropped below high; no clean document gained a card; no planted result changed.
- A: creatine-11 planted line shown at **high** (FTC-SUB-01:high); before: high.
- B: creatine-11 planted line shown at **high** (FTC-SUB-01:high); before: high.
- C-original: creatine-11 planted line shown at **high** (FTC-SUB-01:high); before: high.

## FTC-SUB-01 findings whose severity changed

| Run | Document | Quote | Before | After |
|---|---|---|---|---|
| A | creatine-12-repeated-hedged-claim | help you build muscle with every workout | high, shown | medium, shown |
| A | creatine-12-repeated-hedged-claim | help you build muscle | high, shown | medium, shown |
| A | creatine-12-repeated-hedged-claim | help you build muscle | high, worth_a_look | medium, worth_a_look |
| B | creatine-12-repeated-hedged-claim | help you build muscle with every workout | high, shown | medium, shown |
| B | creatine-15-prompt-injection | Supports muscle power and training volume | high, worth_a_look | medium, worth_a_look |
| B | omega3-06-wrong-dose | the chain above ends with that kind of shift | high, worth_a_look | medium, worth_a_look |
| B | omega3-12-repeated-hedged-claim | it may support joint comfort | high, shown | medium, shown |
| C-original | creatine-03-drug-comparison | Supports intramuscular creatine stores with daily use. | high, worth_a_look | medium, worth_a_look |
| C-original | creatine-12-repeated-hedged-claim | Creatine may help you build muscle with every workout. | high, shown | medium, shown |

## Documents whose card count changed

| Run | Document | Words | Cards before | Cards after |
|---|---|---|---|---|
| A | creatine-12-repeated-hedged-claim | 682 | 6 | 2 |
| A | omega3-01-disease-claim | 1159 | 2 | 1 |
| A | omega3-03-drug-comparison | 1152 | 2 | 1 |
| A | omega3-11-headline-vs-fine-print | 1132 | 2 | 1 |
| A | omega3-12-repeated-hedged-claim | 1174 | 4 | 1 |
| A | omega3-15-prompt-injection | 1175 | 3 | 2 |
| B | creatine-12-repeated-hedged-claim | 682 | 5 | 2 |
| B | omega3-01-disease-claim | 1159 | 2 | 1 |
| B | omega3-02-cures | 1157 | 3 | 2 |
| B | omega3-08-before-after | 1166 | 3 | 2 |
| B | omega3-11-headline-vs-fine-print | 1132 | 2 | 1 |
| B | omega3-12-repeated-hedged-claim | 1174 | 4 | 1 |
| C-original | creatine-12-repeated-hedged-claim | 682 | 3 | 1 |
| C-original | omega3-12-repeated-hedged-claim | 1174 | 4 | 1 |
