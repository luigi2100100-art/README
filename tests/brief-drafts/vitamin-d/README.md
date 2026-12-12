# Vitamin D unseen test: Parts A and B (frozen before the owner's key)

- Company: "Vitamin D (test)" in `tests/sources-store/`.
- S001 `Vitamin_D_Executive_Research_Brief_Final_Version.docx`, SHA-256 f805de318a4ce41322f7430373aa244da76bf2f5f4bd414d9150b024f37695c1
- S002 `VITAMIN_D_EXECUTIVE_RESEARCH_BRIEF_2.docx`, SHA-256 aa31562e13063683e4be2fe66345adbb9688e92b26986efff845261ed0760009
- Code frozen at commit 944a9f4 (Part B built and tested before the briefs were opened). No code changes after.
- Part A (code, no model), run as built: `partA-S001.txt`, `partA-S002.txt`. Result: no table with a "Licensed wording" column in either brief, so **0 drafts** from Part A (no draft sheet written).
- Part B: not run (waiting for the owner's approval of the plan figure).
- Scoring (method agreed 2026-12-12): each key row is matched to a draft when both quotes come from the same paragraph or table row of the same brief and one quote contains the other or they share at least half their words (at least 4 in common). Found / missed / wrong per brief, Part A alone and A+B; zero tolerance counted separately (drafts from prohibited or INTERNAL text, drafts whose quote fails the word-for-word check).
