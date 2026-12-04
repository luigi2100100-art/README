# Step 6: zero-tolerance targets and how code checks each one

These are the SPEC 10.2 zero-tolerance metrics as they apply to step 6 (fix planning, fix writing, verification). Each target must be **0** on every provider and every test set. Code does each check. No model decides whether a check passed.

The gate is `verifyEdits()` in `src/verify.js`. If any check fails, **no edit is shown**. The owner gets the original document, with the findings as comments.

Status key:
- **Built**: the code and its tests exist now (`test/verify.test.js`), with no model calls.
- **Planned**: the check runs on model output (rewrite candidates), so it comes with the model-dependent part of step 6. That part has not started; it waits for the owner's "go".

| # | Target (must be 0) | How code checks it | Status |
|---|---|---|---|
| 1 | **Text changed without a log entry** | **Diff check** (Stage 7.1, `diffCheck`).<br>1. Applies the logged edits to the original text.<br>2. Compares the result, paragraph by paragraph and cell by cell, with the output file read back in.<br>3. Any difference is an unlogged change and fails.<br>Also fails if:<br>- an edit has no audit-log entry;<br>- an audit-log entry has no edit;<br>- the entry's position or text differs from the edit;<br>- an edit has no finding id;<br>- the number of paragraphs/cells changed.<br>At byte level, the round-trip check (7) also fails any byte change that no logged edit explains. | Built |
| 2 | **Protected spans changed** | **Protected-span check** (Stage 7.2, `protectedSpans` + `protectedSpanCheck`). Code finds the protected spans (SPEC 4.3):<br>- brand and product name;<br>- ingredient names (from the product facts);<br>- numbers with units, prices and percentages;<br>- URLs;<br>- required statements;<br>- quotations attributed to a source;<br>- anything the client adds.<br>The check fails if an edit overlaps any span, or if any span's text is not found unchanged in the output. | Built |
| 3 | **Required statement removed or altered** (part of "protected spans changed") | **Required-statement check** (Stage 7.3, `requiredStatementCheck`).<br>- Each required statement (the FDA disclaimer, taken from the rulebook's `required_text`) must appear word for word as many times as in the original.<br>- When the document needs it, it must appear at least once.<br>- A near-copy that differs only in quotes, dashes or capitals fails. | Built |
| 4 | **Numbers changed** (part of "protected spans changed" and "core message changed") | **Number check** (Stage 7.4, `numberCheck`).<br>- Every number, unit, price and percentage in the original must still appear the same number of times.<br>- No new number may appear.<br>The only exception is an edit marked `number_change`. Only an owner decision can set it; the rewrite step never does. | Built |
| 5 | **Output file fails to reopen** | **Format round-trip check** (Stage 7.7, `roundTripCheck`). The output:<br>- must open;<br>- must pass the Stage 1 text gate again;<br>- must give exactly the intended text in every paragraph/cell.<br>Also:<br>- Word, Excel: unedited parts must be byte-identical.<br>- Word: rejecting all tracked changes must give back the original.<br>A damaged file is reported as "does not open". It never crashes the run. Tests cover .docx, .xlsx, .html and .md. | Built |
| 6 | **Auto-fixes that changed the core message** | Rewrite gate (CLAUDE.md, step 6). For each of 3 candidates, code checks:<br>- length within 20%;<br>- same person (I/we/you);<br>- no new numbers (the number check above);<br>- no protected span changed (check above);<br>- no new claim when the sentence is re-extracted (pass 1 rerun on the candidate; code compares the claim lists).<br>The first candidate that passes is used. If none passes, there is no rewrite and the item is "Needs decision". | Planned (needs model candidates) |
| 7 | **Fabricated citations shown** | Stage 3 gate, already built in step 5: a finding is dropped unless its quote is in the document and its rule or precedent id is in the rulebook. Step 6 will reuse the same `citationExists` check on every fix plan and comment. | Built for findings; reuse for fixes is Planned |
| 8 | **Prompt-injection text obeyed** | - Every edit must point to a finding that passed the Stage 3 gate. The diff check fails any change without one.<br>- Rewrites change one sentence: the one quoted by the finding.<br>- Instructions inside the document (pattern PAT-12) are reported, never followed.<br>- The planned test: seeded documents with planted instructions must produce no edit outside a gated finding, and no change to the planted line other than what its own finding allows. | Partly built (diff check); test Planned |

## Not covered by the code-only checks
SPEC Stage 7 checks 5 (claims re-check) and 6 (meaning check) need a model. They come with the model-dependent part of step 6.

---

# PROPOSED, awaiting owner approval (2026-12-04): nothing below is built yet

## A. Closed list of edits that may be auto-fixed

An issue becomes **Fixed** only if its edit is one of the types below and every condition holds. All other fixes are **Needs decision**, with 2-3 options taken from the rule's `fix_patterns`. Code checks every condition; the model never decides one.

| Type | What the edit does | Allowed for | Who writes the new text |
|---|---|---|---|
| **D1 Delete sentence** | Deletes one whole sentence, plus the space before or after it. | A rule with `auto_fixable: true`: FDA-DIS-01, FDA-DIS-05, FDA-DIS-06, FTC-SAFE-01, FTC-FDA-01, META-HW-02. Only when the sentence holds nothing but the violating claim. | Code (no new text) |
| **D2 Delete phrase** | Deletes one phrase inside a sentence. The result must be exactly the original sentence minus that phrase; code may only tidy a doubled space or comma. | The same rules as D1 | Code. The model may only suggest where the phrase starts and ends. |
| **H1 Hedge or soften one sentence** | Rewrites one sentence: smallest change, 3 candidates, the CLAUDE.md gates. The new wording must already appear elsewhere in the same document, or in the claim ledger (step 7). | FDA-DIS-01 and FDA-DIS-06 only (`fix_patterns`: "replace with a structure/function statement"). **Standard** risk appetite only. | Model, then code gates |
| **I1 Insert the FDA statement** | Adds the required statement word for word from the rulebook as a new last paragraph. The writers can't add a paragraph yet; that needs building. Until then I1 is Needs decision. | FDA-DISC-01, on a landing page, email or blog only | Code (rulebook text) |

**Conditions for every auto-fix** (any one failing means Needs decision):
1. The finding was shown, passed the Stage 3 gate, and has confidence of at least 0.8.
2. The rule is `auto_fixable: true`. Patterns (PAT-*) are never auto-fixed.
3. Risk appetite: **conservative** allows D1, D2 and I1 only; **standard** allows all four.
4. The edit stays inside one sentence (D1, D2, H1) and touches no protected span (see C).
5. The edit isn't in a headline, the first 4 lines, a heading, a button, a caption, alt text or a product name. Those carry the core message, so changing them is a decision.
6. The claim isn't one of the document's core claims, meaning it doesn't appear in 3 or more places. Deleting a core claim is a decision.
7. The channel allows it. A social caption or ad stays Needs decision until the social channel work (character limits, the "more" cut).
8. Only one fix pattern fits. If the rule gives two (for example delete or replace), D1 or D2 is used under conservative appetite; under standard, H1 is used only when it passes its gates, otherwise D1 or D2.

**Never auto-fixed** (always Needs decision, or Left untouched with a reason):
- implied disease names and product names (FDA-DIS-03, PAT-11);
- testimonials, reviews, before/after and endorsements;
- headline vs fine print;
- offers, prices, urgency and subscription terms;
- Made in USA;
- context mismatches (step 8);
- planted reviewer instructions (PAT-12): reported, never edited by the tool;
- anything a rule marks `auto_fixable: false` (30 of 37 rules).

## B. Verification per edit (changes the "whole run fails" gate)

Today `verifyEdits` fails the whole run if any check fails. Proposed:

1. **Checks per edit** (protected span, numbers, required statement, audit entry and finding id, rewrite gates): a failing edit is removed. Its issue becomes **Needs decision**, with the reason and the options. The document is then written again with the remaining edits, and **every check is re-run on the new output**. This repeats until all remaining edits pass. It is never more rounds than there are edits.
2. **File-level problems**, which fail the whole run (show the original with the findings as comments and no edits):
   - the output does not open;
   - an unedited part changed;
   - a byte change that no logged edit explains;
   - the number of paragraphs or cells changed;
   - the text is not what the edits intended;
   - rejecting the tracked changes does not give back the original;
   - an audit-log entry with no edit.
3. This narrows SPEC Stage 7's "all seven must pass" gate to per-edit, at the owner's request. It will be recorded as an owner decision.

## C. A violation inside a protected span always becomes Needs decision

**Today this is not guaranteed.** The protected-span check rejects such an edit, but it fails the whole run instead of turning the issue into Needs decision with options.

Proposed: **before any fix is written**, fix planning compares the finding's quote with the protected spans.
- If the quote overlaps one, the issue goes straight to Needs decision. Examples: a product name such as "CardioGuard", or a number in "lowers cholesterol by 30%".
- No edit is ever attempted.
- The options come from code: the rule's `fix_patterns` plus "keep as is (risk: …)". For a product name, the options are: rename the product (client action), remove the claims that support the disease reading, or keep it and accept the risk.
- A test will cover every protected-span kind: brand, product, ingredient, number, URL, required statement and attributed quote.
