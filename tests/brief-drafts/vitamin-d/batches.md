# Vitamin D Part B calls: size and where the key rows sat

Rebuilt with the batching code used for the run (1,800-word cap, sections packed). "Position" is how far into the call the paragraph sat, by words (0% = start, 100% = end).

## S001 Vitamin_D_Executive_Research_Brief_Final_Version.docx

Calls made: 7 (5 batches, 1 entry retry call(s), 1 provider re-ask(s) after invalid JSON).

| Batch | Paragraphs | Words | Under 1,800? | Entries kept | First / last paragraph |
|---|---|---|---|---|---|
| 1 | 27 | 156 | yes | 0 | Body paragraph 1 / Body paragraph 30 |
| 2 | 5 | 25 | yes | 0 | Body paragraph 32 / Body paragraph 36 |
| 3 | 226 | 1773 | yes | 11 | Body heading, paragraph 39 / Body table 17 row 13 cell 2 |
| 4 | 52 | 519 | yes | 3 | Body table 18 row 1 cell 1 / Body paragraph 337 |
| 5 | 83 | 960 | yes | 3 | Body heading, paragraph 358 / Body table 30 row 1 cell 1 |

| Key row | Result | Where in the brief | Batch | Position in the call |
|---|---|---|---|---|
| 21 | missed | 5. Regulatory & Compliant Claim Guidelines | batch 3 | Body paragraph 234: batch 3, paragraph 185 of 226, 89% |
| 22 | found | 5. Regulatory & Compliant Claim Guidelines | batch 3 | Body paragraph 235: batch 3, paragraph 186 of 226, 89%<br>Body table 17 row 5 cell 2: batch 3, paragraph 210 of 226, 95% |
| 23 | found | 5. Regulatory & Compliant Claim Guidelines | batch 3 | Body paragraph 236: batch 3, paragraph 187 of 226, 89% |
| 24 (judgment) | missed | 1. Executive Summary | batch 3 | Body paragraph 44: batch 3, paragraph 6 of 226, 7% |
| 25 | found | 2. Key Mechanisms & Proven Benefits; 5. Regulatory & Compliant Claim Guidelines | batch 3 | Body paragraph 77: batch 3, paragraph 38 of 226, 24%<br>Body paragraph 238: batch 3, paragraph 189 of 226, 90% |
| 26 | missed | 5. Regulatory & Compliant Claim Guidelines | batch 3 | Body paragraph 239: batch 3, paragraph 190 of 226, 90% |
| 27 | missed | 5. Regulatory & Compliant Claim Guidelines | batch 3 | Body paragraph 240: batch 3, paragraph 191 of 226, 91% |
| 28 | found | 5. Regulatory & Compliant Claim Guidelines; 10. Marketing Claim Guardrails Summary | batch 3, batch 5 | Body paragraph 241: batch 3, paragraph 192 of 226, 91%<br>Body table 17 row 4 cell 2: batch 3, paragraph 208 of 226, 95%<br>Body table 26 row 7 cell 1: batch 5, paragraph 30 of 83, 26% |
| 29 | missed | 2. Key Mechanisms & Proven Benefits; 5. Regulatory & Compliant Claim Guidelines | batch 3 | Body table 6 row 3 cell 1: batch 3, paragraph 48 of 226, 28%<br>Body paragraph 242: batch 3, paragraph 193 of 226, 91% |
| 30 | missed | 5. Regulatory & Compliant Claim Guidelines | batch 3 | Body table 17 row 2 cell 2: batch 3, paragraph 204 of 226, 94% |
| 31 | missed | 2. Key Mechanisms & Proven Benefits; 5. Regulatory & Compliant Claim Guidelines | batch 3 | Body table 6 row 8 cell 1: batch 3, paragraph 58 of 226, 30%<br>Body table 17 row 6 cell 2: batch 3, paragraph 212 of 226, 96% |
| 32 | missed | 5. Regulatory & Compliant Claim Guidelines | batch 3 | Body paragraph 234: batch 3, paragraph 185 of 226, 89% |
| 33 | found | 2. Key Mechanisms & Proven Benefits; 5. Regulatory & Compliant Claim Guidelines | batch 3 | Body paragraph 77: batch 3, paragraph 38 of 226, 24%<br>Body paragraph 238: batch 3, paragraph 189 of 226, 90% |
| 34 | missed | 5. Regulatory & Compliant Claim Guidelines | batch 3 | Body table 17 row 8 cell 2: batch 3, paragraph 216 of 226, 96% |
| 35 | missed | 2. Key Mechanisms & Proven Benefits | batch 3 | Body table 6 row 9 cell 1: batch 3, paragraph 60 of 226, 31% |
| 36 (judgment) | missed | 2. Key Mechanisms & Proven Benefits | batch 3 | Body table 4 row 6 cell 2: batch 3, paragraph 30 of 226, 20% |

## S002 VITAMIN_D_EXECUTIVE_RESEARCH_BRIEF_2.docx

Calls made: 5 (4 batches, 1 entry retry call(s), 0 provider re-ask(s) after invalid JSON).

| Batch | Paragraphs | Words | Under 1,800? | Entries kept | First / last paragraph |
|---|---|---|---|---|---|
| 1 | 305 | 1792 | yes | 9 | Body paragraph 1 / Body table 11 row 5 cell 1 |
| 2 | 19 | 147 | yes | 3 | Body table 11 row 5 cell 2 / Body paragraph 375 |
| 3 | 19 | 244 | yes | 0 | Body paragraph 382 / Body paragraph 402 |
| 4 | 43 | 310 | yes | 3 | Body paragraph 407 / Body paragraph 454 |

| Key row | Result | Where in the brief | Batch | Position in the call |
|---|---|---|---|---|
| 3 | missed | 5. Regulatory and Compliant Claim Guidelines | batch 1 | Body paragraph 268: batch 1, paragraph 235 of 305, 77% |
| 4 | missed | 5. Regulatory and Compliant Claim Guidelines | batch 1 | Body paragraph 269: batch 1, paragraph 236 of 305, 78% |
| 5 | missed | 5. Regulatory and Compliant Claim Guidelines | batch 1 | Body paragraph 270: batch 1, paragraph 237 of 305, 78% |
| 6 (judgment) | missed | 1. Executive Summary | batch 1 | Body paragraph 13: batch 1, paragraph 9 of 305, 9% |
| 7 | found | 4. Supports maternal health and normal fetal skeletal development; 5. Regulatory and Compliant Claim Guidelines | batch 1 | Body paragraph 52: batch 1, paragraph 41 of 305, 20%<br>Body paragraph 272: batch 1, paragraph 239 of 305, 78% |
| 8 | missed | 5. Regulatory and Compliant Claim Guidelines | batch 1 | Body paragraph 273: batch 1, paragraph 240 of 305, 79% |
| 9 | missed | 5. Regulatory and Compliant Claim Guidelines | batch 1 | Body paragraph 274: batch 1, paragraph 241 of 305, 79% |
| 10 | missed | 5. Regulatory and Compliant Claim Guidelines | batch 1 | Body paragraph 275: batch 1, paragraph 242 of 305, 79% |
| 11 | missed | 5. Supports normal cardiovascular function; 5. Regulatory and Compliant Claim Guidelines | batch 1 | Body paragraph 54: batch 1, paragraph 43 of 305, 21%<br>Body paragraph 276: batch 1, paragraph 243 of 305, 80% |
| 12 | missed | 5. Regulatory and Compliant Claim Guidelines | batch 1 | Body paragraph 287: batch 1, paragraph 251 of 305, 82% |
| 13 | missed | 5. Regulatory and Compliant Claim Guidelines | batch 1 | Body paragraph 289: batch 1, paragraph 253 of 305, 83% |
| 14 | missed | 5. Regulatory and Compliant Claim Guidelines | batch 1 | Body paragraph 290: batch 1, paragraph 254 of 305, 83% |
| 15 | missed | 7. Supports healthy aging and physical function in older adults; 5. Regulatory and Compliant Claim Guidelines | batch 1 | Body table 2 row 5 cell 1: batch 1, paragraph 58 of 305, 23%<br>Body paragraph 291: batch 1, paragraph 255 of 305, 84% |
| 16 | missed | 5. Regulatory and Compliant Claim Guidelines | batch 1 | Body paragraph 268: batch 1, paragraph 235 of 305, 77% |
| 17 | found | 4. Supports maternal health and normal fetal skeletal development; 5. Regulatory and Compliant Claim Guidelines | batch 1 | Body paragraph 52: batch 1, paragraph 41 of 305, 20%<br>Body paragraph 272: batch 1, paragraph 239 of 305, 78% |
| 18 | missed | 7. Supports healthy aging and physical function in older adults | batch 1 | Body table 2 row 6 cell 1: batch 1, paragraph 60 of 305, 24% |
| 19 | missed | 5. Regulatory and Compliant Claim Guidelines | batch 1 | Body paragraph 295: batch 1, paragraph 259 of 305, 85% |
| 20 (judgment) | missed | 2. Key Mechanisms & Proven Benefits | batch 1 | Body table 1 row 5 cell 2: batch 1, paragraph 29 of 305, 17% |

