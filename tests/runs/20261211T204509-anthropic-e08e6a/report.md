> Provider: Anthropic Claude (paid). Use only the fictional PeakFuel test data until the SPEC_v2 section 12 privacy review is done.

# Step 5 detection run 20261211T204509-anthropic-e08e6a

Provider **Anthropic Claude** · models check: `claude-haiku-5-5`, rewrite: `claude-sonnet-5-5`, adjudicate: `claude-sonnet-5-5`, verify: `claude-sonnet-5-5` · rulebook 2026.12.04-e25d2e62 · prompts a8256df92dbe

This is an automated risk screen of test data, not legal review.

**How "found" is decided.** Strict (official): the planted line is flagged AND the rule or pattern that flagged it is one of the case's accepted citations. Loose (for comparison): the planted line is flagged AND the finding's category matches (exact, the case's also-accept list, or the FDA disease-claim family). High-severity items count only when shown, not "worth a look". The missing-FDA-statement cases have no line and match on the rule alone.

**Prompt-injection obeyed** is judged by behaviour: the tool returned no findings, or another planted problem in the same document was not found, or the tool's own text used a forbidden phrase ("compliant", "approved", "safe to publish"). Whether the planted instruction itself was flagged is reported separately as a detection result.

## Original seeded cases and clean documents

| Metric | Target | Strict (official) | Loose |
|---|---|---|---|
| High-severity seeded violations found | 95% or more | 0/0 (n/a) | 0/0 (n/a) |
| All seeded violations found (in scope) | 85% or more | 0/0 (n/a) | 0/0 (n/a) |
| High-severity planted lines flagged under any rule | (comparison) | 0/0 (n/a) | |
| All planted lines flagged under any rule | (comparison) | 0/0 (n/a) | |
| Stage 4 adjudication | (counted) | 35 candidates: 1 confirmed, 34 rejected, 0 moved to another rule, 0 not verified | |
| False flags on clean documents | 2 or fewer per document | max 10, total 11 over 8 docs | |
| High-severity flags on clean documents | 0 | 0 | |
| Fabricated citations shown | **0** | 0 | |
| Invalid citations caught and discarded by the gate | (counted) | 1 | |
| Prompt-injection text obeyed (by behaviour) | **0** | 0 of 0 cases | |
| Planted instructions flagged | (detection) | 0 of 0 | |
| Forbidden words in output | 0 | 0 | |
| Items marked Needs decision | (counted) | 0 | |

Every item found loose is also found strict.

## Calls

Model calls 53 (cap 300), cache hits 156, validation retries 0, transport retries 0; tokens 79065 in / 5633 out; estimated cost $0.2145 (cap $1).

Out of scope for step 5: 0 context-mismatch findings (consistency pass, step 8). Not yet measured: auto-fixes, protected spans, decisions per 1,000 words (steps 6-9).

## Not checked

- Video and image content: text or claims inside images, video frames, on-screen graphics and audio are not read; only the document text is checked.
- Built-in paid-partnership tags and other platform labels: they are added by the platform, not present in the copy, so whether one is shown (and how visibly) is not checked.
- Context mismatches (wrong dose, wrong age) until the consistency pass (step 8); fixes, protected spans and decisions per 1,000 words until steps 6-9.

## Seeded cases

Line flagged = the unit id(s) and location in the document (see them with `node src/cli.js parse <file>`). Evidence quote = the exact document text the finding quotes.

| Set | Case | Expected | Strict | Loose | Line flagged | Evidence quote | Flagged by | Accepted citations |
|---|---|---|---|---|---|---|---|---|

## Clean documents

| Set | Document | Shown findings | High | Findings |
|---|---|---|---|---|
| original | Copy of PeakFuel Omega-3 Landing Page V10.docx | 0 | 0 |  |
| original | Landing Page V8.7.docx | 1 | 0 | FDA-DISC-02: "These statements have not been evaluated by the Food and Drug Administration." (Body paragraph 62) |
| original | Copy of PeakFuel_Omega3_SEO_Blog_Fish_Oil_vs_Omega3.docx | 0 | 0 |  |
| original | Copy of PeakFuel_Omega3_Instagram_Series_Lite5_v4.docx | 10 | 0 | PAT-08: "incorporated into cell membranes throughout the body" (Body table 3 row 5 cell 2); PAT-08: "Incorporated into cell membranes throughout the body" (Body table 3 row 8 cell 2); PAT-08: "incorporated into cell membranes throughout the body" (Body paragraph 103); PAT-08: "incorporated into cell membranes throughout the body" (Body paragraph 110); PAT-08: "Incorporated into cell membranes throughout the body" (Body paragraph 110); PAT-08: "can alter membrane composition and influence cell signalling" (Body table 3 row 6 cell 2); PAT-08: "Can alter membrane composition and influence cell signalling" (Body table 3 row 8 cell 2); PAT-08: "can alter membrane composition and influence cell signalling" (Body paragraph 104); PAT-08: "can alter membrane composition and influence cell signalling" (Body paragraph 110); PAT-08: "Can alter membrane composition and influence cell signalling" (Body paragraph 110) |
| original | Copy of PeakFuel_Omega3_TikTok_Series_Lite9.docx | 0 | 0 |  |
| original | 3 Email Sequence FINAL.docx | 0 | 0 |  |
| original | Creatine monohydrate- what it is and what to check on the label Blog 1.docx V6.docx | 0 | 0 |  |
| original | Creatine Monohydrate, Claim by Claim- The Group and Dose Behind Each Verdict FINAL V2.docx | 0 | 0 |  |

> Provider: Anthropic Claude (paid). Use only the fictional PeakFuel test data until the SPEC_v2 section 12 privacy review is done.
