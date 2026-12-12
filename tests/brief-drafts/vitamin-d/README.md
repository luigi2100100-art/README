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
