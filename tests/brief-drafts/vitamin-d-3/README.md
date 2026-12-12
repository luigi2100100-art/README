# Vitamin D brief 3: unseen test (Part A, then Part B)

- Company: "Vitamin D brief 3 (test)" in `tests/sources-store/`, source S001 version 1.
- Brief: Vitamin_D_Executive_Research_Brief1.docx (the owner's "Vitamin_D_Executive_Research_Brief(1)"), SHA-256 d48036446499e747c11a5bca58212b0ac925e90e1ee74f9852047fbf639b9353.
- Code: commit e2b888b (600 words and 40 paragraphs per Part B call; Part A reads the Allowed column of "Allowed | Not allowed" tables). No code changed after the brief was stored. No key opened.
- Part A (code only, no model): 4 drafts, all from table 12 (under "10. Marketing Claim Guardrails Summary"); 3 rows not drafted (under 4 words). `partA-S001.txt`, `partA-S001.xlsx` (SHA-256 2c673bb74f9e8c6edede0e4bc178901c7915c16ce50c84e18e3a96b799984c08).
- Part B plan: 12 calls, about US$0.183 (worst case 36, US$0.561); approved by the owner.
- Part B run (code unchanged since e2b888b, no key opened): 16 Sonnet calls (12 batches + 4 entry retry calls, 0 invalid-JSON re-asks), US$0.166. 53 drafts: 4 from the Allowed table (Part A) + 49 from the text. 3 suggestions dropped by our checks: two quotes under 4 words ("Supports respiratory health", "Supports neurological health") and one disease claim (celiac/Crohn's). Not sent: both "8. Who Should Avoid It…" sections and both reference lists.
- Files: `partB-S001.xlsx` (draft Claim Sheet), `partB-S001.json` (full record), `partB-S001.txt` (console output). SHA-256: partB-S001.xlsx 00954d7f93f8285fc8591166dc15952067a7804cef018e44d39fab913f22236f; partB-S001.json c7cdb1e93579eeb14b1be07119d306bca9658c4dc60ced933d588802ce3a34c1.

## Score (2026-12-12, owner's key received after the drafts were committed)
- Key: PeakFuel_VitaminD_Claim_Ledger.xlsm (no macros inside), kept outside the folder, SHA-256 9ded6e0d21ced313214f76a2f93271c3508df6ec875e02b2320f644c2001f02b. 18 key rows (3-20).
- Scorer `score.mjs`, written after the key arrived; results in `score.md` and `score.json`. No tool code changed.
- Main total (A+B): 12/14 found (Part A alone 1/14). Allowed list 8/8, claims table 4/6 (rows 15 and 16 missed). Judgment rows 6, 18: 0/2. Required statements 19, 20: 0/2. Extras: 42. Zero tolerance (wrong): 1 after the owner's review of the extras ("To support bone density and reduce fall/fracture risk", a disease claim the guard missed).
- Defect found while scoring (not fixed): a draft's recorded location is the first place its words appear in the file, not the paragraph it was drafted from. For 1 draft, this shows a location in section 8 ("Who Should Avoid It", never sent) on the Claim Sheet, although it came from paragraph 329 (section 9). The score uses the paragraph each draft actually came from (2 drafts relocated).
