# Vitamin D unseen test: Parts A and B (frozen before the owner's key)

- Company: "Vitamin D (test)" in `tests/sources-store/`.
- S001 `Vitamin_D_Executive_Research_Brief_Final_Version.docx`, SHA-256 f805de318a4ce41322f7430373aa244da76bf2f5f4bd414d9150b024f37695c1
- S002 `VITAMIN_D_EXECUTIVE_RESEARCH_BRIEF_2.docx`, SHA-256 aa31562e13063683e4be2fe66345adbb9688e92b26986efff845261ed0760009
- Code frozen at commit 944a9f4 (Part B built and tested before the briefs were opened). No code changes after.
- Part A (code, no model), run as built: `partA-S001.txt`, `partA-S002.txt`. Result: no table with a "Licensed wording" column in either brief, so **0 drafts** from Part A (no draft sheet written).
- Part B: not run (waiting for the owner's approval of the plan figure).
- Scoring (method agreed 2026-12-12): each key row is matched to a draft when both quotes come from the same paragraph or table row of the same brief and one quote contains the other or they share at least half their words (at least 4 in common). Found / missed / wrong per brief, Part A alone and A+B; zero tolerance counted separately (drafts from prohibited or INTERNAL text, drafts whose quote fails the word-for-word check).

## Part B (run 2026-12-12, owner-approved, Sonnet, code unchanged since 944a9f4)
- S001 Final Version: 17 drafts from the text (0 from a table), 1 suggestion dropped by our checks (a disease claim). 7 model calls (1 provider retry for invalid JSON), US$0.138. Files: `partB-S001.xlsx` (draft Claim Sheet), `partB-S001.json` (full record: sections, drafts, dropped), `partB-S001.txt` (console output).
- S002 Brief (2): 15 drafts from the text, 0 dropped. 5 model calls, US$0.069. Files: `partB-S002.xlsx`, `partB-S002.json`, `partB-S002.txt`.
- Fingerprints (SHA-256): partB-S001.xlsx 0cf726cf00dcf21c0d7bcb176418cba13a590c224b69f9a0cdc48143464cb122; partB-S002.xlsx ea42b53eca056d3097ad94edef08c04fef58238eb62df0e05f75ae36b6c6ac02; partB-S001.json 20f337c76c7842a24a19bc2551e24647999e9bfe84066f85bc11e02517757022; partB-S002.json 3e0161a260b02db8cab5516aa31dd9a946ca3b8ac55bf53fc4d5f3a8bd23f238.
- Committed before the owner's key was received. Nothing added to any ledger.

## Score (2026-12-12, owner's key received after the drafts were committed)
- Key: PeakFuel_Vitamin_D_Claim_Ledger_Completed.xlsx, kept outside the folder. SHA-256 020874b1f5456ea19794eb19c05c4b0db020c896d090eb353f68489a53c774d2 (an earlier upload, 696bfa3e…, has the same 36 rows). Key file names mapped by name: "(2)" -> S002, "Final Version" -> S001.
- Scorer `score.mjs`, written after the key arrived (not before, as planned), following the owner's method exactly; results in `score.md` and `score.json`. No tool code changed.
- Final Version (S001): Part A 0/14, A+B 5/14 found, 9 missed, 13 extras; judgment rows 0/2. Brief (2) (S002): Part A 0/16, A+B 2/16 found, 14 missed, 14 extras; judgment rows 0/2. Zero tolerance (wrong): 0 and 0. Key rows from section 8 "Who Should Avoid It": none.
- Why most rows were missed (diagnosis, no code changed): every missed key paragraph was sent, but inside very large packed calls (S001 call 3: 226 paragraphs; S002 call 1: 305 paragraphs). Sonnet returned 11 and 9 entries for them, mostly from the earlier sections, and few from the Section 5 "Allowed" lists at the end. The packing (added while building Part B to save calls) works against recall.

## Status from 2026-12-12: SEEN
Both briefs and their key are seen data from now on (owner). They may be used to check a change, never as an unseen score.
- `batches.md`: the 12 Part B calls (9 batches plus 1 entry retry and 1 re-ask per brief as listed) with word and paragraph counts and where each key row sat, made with the batching code that ran (1,800-word cap). All batches were under the cap (largest 1,792 words) but two held 226 and 305 paragraphs.
- After the general fixes (600 words and 40 paragraphs per call, table rows kept whole; Part A reads the Allowed column of "Allowed | Not allowed" tables): seen-data check only, Part A now drafts 4 (S001) and 3 (S002) rows; Part B would make 13 and 12 batches. Not re-run.

## Re-score with correct locations (2026-12-12, free, no model calls)
`rescore.mjs` scores each draft at the paragraph it was drafted from (the runs' own batching, rebuilt), not the first place its words appear. Results: `score-v2.md`, `score-v2.json`; what changed: `changes-v2.md`. No score changed (Final Version 5/14, Brief (2) 2/16, judgment 0/2 each, wrong 0). One Brief (2) draft was recorded at the wrong paragraph ("Supports normal immune function": recorded paragraph 48, actually table 12 row 4); it was an extra either way. No Claim Sheet location pointed to a prohibited or INTERNAL place.
