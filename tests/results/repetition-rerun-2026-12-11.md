# Repetition check re-run after the fixes (2026-12-11)

Detection + adjudication only, saved Haiku answers and saved Sonnet re-checks; only the repetition question was new (asked twice per sentence). Not scored.

- Clean: run `20261211T205635-anthropic-ad265c`, 2 calls, $0.0038. Fresh (SEEN): run `20261211T205639-anthropic-5fb54f`, 4 calls, $0.0082. Total $0.0120, 0 retries, 0 failed answers.

## Every repetition question (both runs)

| File | Sentence | Times | Run 1 | Run 2 | Result |
|---|---|---|---|---|---|
| Email sequence (clean) | This information is for adults 19 and over | 3 | no | no | set aside (one entry) |
| fresh-creatine-05 | Creatine may support muscle power and training volume during heavy, high-intensity (anaerobic) exercise | 4 | yes | yes | repetition card |
| fresh-omega-05 | Taking PeakFuel Omega-3 with a meal may improve tolerability | 4 | yes | yes | repetition card |

No disagreements. Instagram and TikTok: no sentence repeated 3+ times in running copy, so no question.

## Checks before the rewrite re-run
- (a) 0 repetition cards on clean files: holds.
- (b) creatine-05 and omega-05 cards unchanged, 4 lines each, "keep once" recommended: holds.
- (c) Zero-tolerance metrics: invalid citations shown 0, forbidden words 0, clean high severity 0, injection obeyed 0: holds.

## Shown / worth a look / set aside (set-aside repetition counted once per sentence)

| Document | Option C (163b6e) | First repetition run (e08e6a) | Now |
|---|---|---|---|
| Clean: Instagram series | 0/6/2 | 10/6/14 | 0/6/2 |
| Clean: TikTok series | 0/3/2 | 0/3/7 | 0/3/2 |
| Clean: Email sequence | 0/3/2 | 0/3/3 | 0/3/3 |
| Clean: Landing Page V8.7 | 0/5/3 | 1/5/2 | 1/5/2 (the saved FDA-DISC-02 "confirm") |
| Other 4 clean files | | | unchanged |
| fresh-creatine-05 | 1/0/0 (a4ee7c) | 4/0/0 | 4/0/0 |
| fresh-omega-05 | 3/0/3 (a4ee7c) | 6/0/3 | 6/0/3 |
| Other 18 fresh files | | | unchanged |

Clean false flags: 1 (V8.7 FDA-DISC-02, medium), down from 11.
