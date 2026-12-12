# Vitamin D seen briefs: third Part B run (2026-12-12, owner-approved, up to US$0.55)

- Code: commit d0929ea (avoid, caution, prohibited and internal headings skipped numbered or not; reference lists whole; a new call at each main section and claims heading; Part A reads allowed-side columns under any heading; client sheet with "Close to licensed wording" tab, full research tab in a review file).
- Plan: US$0.421 (31 calls). Run: Final Version 17 calls US$0.132 (cap `--max-cost 0.35`); Brief (2) 14 calls (one retry) US$0.121 (cap `--max-cost 0.39`); total US$0.254.
- Client sheets: `partB-S001.xlsx` (SHA-256 8eef55220bf3819348343ca779591fd65e146522286c7b5c84e0c20b9309914b), `partB-S002.xlsx` (SHA-256 1c50780f17ef9f532cd688791cc896a16821f1f4111c6af3c4e328d907059cbf).
- Review files (never imported): `partB-S001-research-review.xlsx` (SHA-256 1a5f913a56104dd8220aa06d731764b1197f83b3c0ba5a0651bfce2de4aa7686), `partB-S002-research-review.xlsx` (SHA-256 e558a3514a350536b1bcb8ecd9a41e1dfa0cb0594e80dfaa382f7502b661ba1f).
- Records: `.json`, console output `.txt`. Score against the owner's key (seen briefs): `score.md`, `score.json` (`score.mjs`).
- Known defect found after the run: when the same wording appears first in body text and later in an Allowed list, the body-text draft is kept and the Allowed-list one is merged away, so the licensed wording lands on the research side (4 cases; 2 without a hint, so they are not on the client sheet).
