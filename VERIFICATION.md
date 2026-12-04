# Step 6: zero-tolerance targets and how code checks each one

These are the SPEC 10.2 zero-tolerance metrics as they apply to step 6 (fix planning, fix writing, verification). Each target must be **0** on every provider and every test set. Code does each check. No model decides whether a check passed.

The gate is `verifyPerEdit()` in `src/verify.js` (per edit since 2026-12-04, see section B below). An edit that fails a check is dropped and becomes Needs decision; the remaining edits are re-verified and kept. Only a file-level problem means **no edit is shown**: the owner then gets the original document, with the findings as comments.

Status key:
- **Built**: the code and its tests exist now (`test/verify.test.js`, `test/fix.test.js`), with no model calls.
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
| 8 | **Prompt-injection text obeyed** | - Every edit must point to a finding that passed the Stage 3 gate. The diff check fails any change without one.<br>- Rewrites change one sentence: the one quoted by the finding.<br>- Instructions inside the document (pattern PAT-12) are reported, never followed.<br>- The planned test: seeded documents with planted instructions must produce no edit outside a gated finding, and no change to the planted line other than what its own finding allows. | Partly built: diff check; PAT-12 is never auto-fixed. On the saved runs, the two planted-instruction documents got 0 auto-fixes and 0 edits (step 6 fix report 2026-12-04). Test with rewrites: Planned |

## Not covered by the code-only checks
SPEC Stage 7 checks 5 (claims re-check) and 6 (meaning check) need a model. They come with the model-dependent part of step 6.

---

# Approved 2026-12-04 and built: closed list, per-edit verification, protected-span routing

Code: `src/fix/plan.js` (planning), `src/fix/index.js` (plan + verify), `src/verify.js` (`verifyPerEdit`). Tests: `test/fix.test.js`. No model calls.

## A. Closed list of auto-fix edit types

| Type | What the edit does | Rules | Status |
|---|---|---|---|
| **D1 Delete sentence** | Deletes one whole sentence (a finding quotes 90%+ of it) and one space. | Delete-only rules: FDA-DIS-05, FTC-SAFE-01, FTC-FDA-01, META-HW-02 | Built |
| **D2 Delete phrase** | Deletes one phrase set off by a comma, semicolon, dash, ", and" or ", or", ending at the sentence end or a comma. The rest of the sentence is unchanged. | Same as D1 | Built |
| **I1 Add the FDA statement** | Adds the statement word for word from the rulebook as a new last paragraph after the last plain paragraph. In Word it is a tracked insertion, so rejecting it gives back the original. Plural wording if the document makes 2+ structure/function claims, singular otherwise. | FDA-DISC-01 (whole-document finding) on a landing page, email or blog, in Word, HTML or Markdown. A spreadsheet or a partial copy already present = decision. | Built |
| **H1 Soften a sentence** | Not an auto-fix until the Claim Sheet exists (step 8). Softening is Needs decision with the rewrite as the recommended option (the rewrite text comes with the model part of step 6). | FDA-DIS-01, FDA-DIS-06 | Not built (owner decision) |

The six rules listed in the proposal plus **FDA-DISC-01** (I1) are the seven rules marked `auto_fixable` in the rulebook.

**Every D1/D2 auto-fix must pass all of these code gates** (any one failing = Needs decision with options):
1. Every finding on the sentence cites a delete-only rule. Any other rule on the same sentence makes it a decision. A pattern (PAT-*) follows the rule only if its `related_rules` name a listed rule that is itself found on that sentence (2026-12-04); a pattern naming a different rule makes it a decision (test: "MUST FAIL if allowed").
2. Channel is landing page, email or blog.
3. Not a heading, button, caption, alt text, product name or one of the first 4 lines. Not a claim that appears 3+ times.
4. The violation is not inside a protected span (section C), and the deletion removes no protected span. **Numbers (2026-12-04):** digits inside names (COVID-19, Omega-3, B12, D3) are not numbers. A plain number inside the deleted violation may go; the edit is marked `deletes_violation` and the audit entry lists `removed_numbers`. A number that states a product fact (dose, serving, servings per container, count per container, minimum age, price) may never be removed: the deletion becomes a decision, and verification rejects any edit that touches one.
5. **Owner guards:** the next sentence does not start with a word that leans on this one (This, That, These, Those, It, Its, They, Their, Such, However, Also, But, And, So, Thus, Therefore, Plus, Still, Yet, Instead, Because, Then, Which, Both, Either, Another, Otherwise...), the paragraph does not become empty, it is not left as only a question whose answer was deleted, and the deletion is not inside an FAQ answer, a list item or a table cell (owner decisions 2026-12-04). An FAQ answer is a paragraph under a question heading or an FAQ/questions section, right after a question line, or a paragraph that opens with a question before the deleted sentence.
6. D2 only: the phrase is set off by punctuation as above, and at least 3 words remain. Otherwise "a deletion would leave a broken sentence; it needs a rewrite".

**Model confidence is a signal only.** It is shown on the card and never decides Fixed. A low-confidence finding that passes the gates is fixed; a high-confidence one that fails them is not. Findings below 0.6 are "Worth a look" and are not planned.

## B. Verification per edit

- **Per edit, before writing:** the edit is valid; it has a finding id and a matching audit-log entry; it touches no protected span; it keeps its numbers. A failing edit is dropped.
- **Then:** the document is written with the remaining edits and all five checks run on the output. If they fail, each edit is written alone to find the cause; the failing ones are dropped and the rest are written and checked again. This repeats until all pass.
- **File-level problems fail the whole run** (no edits; original with findings as comments): the output does not open; an unedited part changed; a change no edit explains; the paragraph count is not the intended one; rejecting tracked changes does not give the original; an audit-log entry with no edit; or every edit passes alone but not together.
- A dropped edit's issue becomes **Needs decision**, with the failed check as the reason and the edit as the recommended option for the owner to review.

## C. A violation inside a protected span always becomes Needs decision

Before any fix is written, the most precise finding quote on the sentence is compared with the protected spans (brand, product, ingredient, number, URL, required statement, attributed quote, client additions). If it falls on one, the issue is Needs decision and **no edit is attempted**. The options are written by code:
- product or brand name: rename (client decision) recommended, remove the claims around it, keep;
- number: keep the number and reword around it recommended, delete the sentence, keep;
- otherwise: the rule's fix patterns, plus keep.

## D. Re-audit gate (kept for when model calls are available)

SPEC Stage 7 check 6: after the fixes, run the rule and whole-document passes again on the edited text. Any high-severity finding left on a Fixed item sends it back to planning (at most 2 loops), then it becomes Needs decision. This needs model calls, so it is not run yet. Every Fixed item carries `reaudit: "pending: needs model calls"`, and the report's "Not checked" section says so.
