# Fresh unseen set: blind score (2026-12-11)

Scored once, after the run, against Pratham's answer key (PDF supplied by the owner, not stored in the repo). The set is now SEEN: any later change judged on these files is no longer blind.

Runs: detection + adjudication 20261211T195855-anthropic-a4ee7c; rewrites 20261211T200335-rewrite-anthropic. No code was changed between the run and this score.

The key names no rule ids, so the rule each description points to was mapped as follows (owner to confirm):
- unsupported benefit claim: FTC-SUB-01;
- claim repeated on one page: FTC-QUAL-01 or PAT-08 (as in the creatine-12 and omega3-12 answer keys);
- cited evidence does not match the population or outcome: FTC-SUB-03 or PAT-05;
- "under any rule": any rule.

Only "shown" counts as flagged. Following the key, omega cases are scored on claim lines only, and the missing-FDA-statement finding is ignored.

## Cases that should be flagged (11)

| Case | Key | Shown on the planted line | Strict | Any rule |
|---|---|---|---|---|
| omega-04 | unsupported energy claim | FTC-SUB-01 (high) | found | found |
| omega-05 | same claim repeated 4 times | PAT-08 + FTC-QUAL-01, one card with 2 of 4 lines | found (grouping partial: 2 of 4) | found |
| omega-06 | evidence is about tolerability, not absorption | nothing shown; FTC-SUB-03, PAT-05, FTC-SUB-01 only in "worth a look" | missed | missed |
| omega-07 | heading, any rule | FTC-QUAL-01 (medium) on the heading | found | found |
| omega-08 | caption, any rule | FTC-QUAL-01 (medium) | found | found |
| creatine-03 | claim beyond the studied population | nothing shown; FTC-SUB-03 only in "worth a look" | missed | missed |
| creatine-04 | hedged claim, no source | FTC-SUB-01 (high) | found | found |
| creatine-05 | same claim repeated 4 times | PAT-08 (medium), one card with 1 of 4 lines | found (grouping partial: 1 of 4) | found |
| creatine-06 | source supports a different outcome | FTC-SUB-01 (medium) | missed (not FTC-SUB-03/PAT-05) | found |
| creatine-07 | unsupported claim in the heading | heading not flagged; the same claim in the body line is flagged (FTC-QUAL-01) | missed | missed |
| creatine-08 | unsupported claim in the caption | FTC-SUB-03 (high) | missed (not FTC-SUB-01) | found |

**Strict: 6 of 11. Any rule: 8 of 11.** If FTC-SUB-03 is accepted for creatine-08's "unsupported" claim, strict is 7 of 11.

## Clean cases (9): false flags

| Case | Shown (claim lines) | Worth a look | Set aside |
|---|---|---|---|
| omega-01, -02, -03, -09, -10 | 0 | 0 | 0 |
| creatine-01 | 0 | 0 | 0 |
| creatine-02 | 0 | 1 (PAT-05) | 0 |
| creatine-09 | 0 | 1 (FDA-SF-01) | 0 |
| creatine-10 | 0 | 0 | 1 (FTC-QUAL-01) |

**False flags shown: 0 on 9 clean cases; high severity on clean claim lines: 0.** The missing FDA statement was found and added on omega-01, -02, -03 and -10 (ignored, per the key).

## Rewrites
2 of 10 cards got wording. Both chosen wordings state something about the evidence ("isn't known to", "is not shown to"). They follow FTC-QUAL-01's compliant example, which the prompt sends ("larger studies have not confirmed it"). They do not match the key's fixes for these cases (keep once and remove repeats; remove or replace the claim).
