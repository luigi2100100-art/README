# Vitamin D brief 3: unseen test (Part A, then Part B)

- Company: "Vitamin D brief 3 (test)" in `tests/sources-store/`, source S001 version 1.
- Brief: Vitamin_D_Executive_Research_Brief1.docx (the owner's "Vitamin_D_Executive_Research_Brief(1)"), SHA-256 d48036446499e747c11a5bca58212b0ac925e90e1ee74f9852047fbf639b9353.
- Code: commit e2b888b (600 words and 40 paragraphs per Part B call; Part A reads the Allowed column of "Allowed | Not allowed" tables). No code changed after the brief was stored. No key opened.
- Part A (code only, no model): 4 drafts, all from table 12 (under "10. Marketing Claim Guardrails Summary"); 3 rows not drafted (under 4 words). `partA-S001.txt`, `partA-S001.xlsx` (SHA-256 2c673bb74f9e8c6edede0e4bc178901c7915c16ce50c84e18e3a96b799984c08).
- Part B plan: 12 calls, about US$0.183 (worst case 36, US$0.561); approved by the owner.
- Part B run (code unchanged since e2b888b, no key opened): 16 Sonnet calls (12 batches + 4 entry retry calls, 0 invalid-JSON re-asks), US$0.166. 53 drafts: 4 from the Allowed table (Part A) + 49 from the text. 3 suggestions dropped by our checks: two quotes under 4 words ("Supports respiratory health", "Supports neurological health") and one disease claim (celiac/Crohn's). Not sent: both "8. Who Should Avoid It…" sections and both reference lists.
- Files: `partB-S001.xlsx` (draft Claim Sheet), `partB-S001.json` (full record), `partB-S001.txt` (console output). SHA-256: partB-S001.xlsx 00954d7f93f8285fc8591166dc15952067a7804cef018e44d39fab913f22236f; partB-S001.json c7cdb1e93579eeb14b1be07119d306bca9658c4dc60ced933d588802ce3a34c1.
