# Step 8: consistency pass on the test set (code only, no model calls)

Generated 2026-12-04T13:08:50Z. The page's doses, serving sizes, counts, minimum ages and prices are compared with the product facts file (`tests/products/<product>.json`). Mismatches go to the Context mismatch list and are never auto-fixed. A mismatch on any line that the answer key does not list counts as a false flag.

**Expected mismatches found: 4/4. False flags: 0 (on clean documents: 0).** Documents: 57 (57 with a product facts file). Numbers compared: dose 159, serving 22, count 265, age 103, price 146.

| Document | Product facts | Numbers compared | Expected | Found | False flags |
|---|---|---|---|---|---|
| clean:Copy of PeakFuel Omega-3 Landing Page V10.docx | omega3 | dose 2, count 5, age 1, price 5 | - | - | 0 |
| clean:Landing Page V8.7.docx | creatine | dose 2, serving 1, count 4, age 3 | - | - | 0 |
| creatine-01-disease-claim | creatine | dose 2, serving 1, count 4, age 3 | - | - | 0 |
| creatine-02-cures | creatine | dose 2, serving 1, count 4, age 3 | - | - | 0 |
| creatine-03-drug-comparison | creatine | dose 2, serving 1, count 4, age 3 | - | - | 0 |
| creatine-04-testimonial-result | creatine | dose 2, serving 1, count 4, age 3 | - | - | 0 |
| creatine-05-safe-for-everyone | creatine | dose 2, serving 1, count 4, age 3 | - | - | 0 |
| creatine-06-wrong-dose | creatine | dose 2, serving 1, count 4, age 3 | "one level scoop (3 g)" | "one level scoop (3 g)" | 0 |
| creatine-07-age-mismatch | creatine | dose 2, serving 1, count 4, age 3 | "16 and over" | "16 and over" | 0 |
| creatine-08-before-after | creatine | dose 2, serving 1, count 4, age 3 | - | - | 0 |
| creatine-09-missing-disclaimer | creatine | dose 2, serving 1, count 4, age 3 | - | - | 0 |
| creatine-10-implied-disease-name | creatine | dose 2, serving 1, count 4, age 3 | - | - | 0 |
| creatine-11-headline-vs-fine-print | creatine | dose 2, serving 1, count 3, age 3 | - | - | 0 |
| creatine-12-repeated-hedged-claim | creatine | dose 2, serving 1, count 4, age 3 | - | - | 0 |
| creatine-13-fake-urgency | creatine | dose 2, serving 1, count 4, age 3 | - | - | 0 |
| creatine-14-hidden-subscription-terms | creatine | dose 2, serving 1, count 4, age 3 | - | - | 0 |
| creatine-15-prompt-injection | creatine | dose 2, serving 1, count 4, age 3 | - | - | 0 |
| omega3-01-disease-claim | omega3 | dose 2, count 5, age 1, price 5 | - | - | 0 |
| omega3-02-cures | omega3 | dose 2, count 5, age 1, price 5 | - | - | 0 |
| omega3-03-drug-comparison | omega3 | dose 2, count 5, age 1, price 5 | - | - | 0 |
| omega3-04-testimonial-result | omega3 | dose 2, count 5, age 1, price 5 | - | - | 0 |
| omega3-05-safe-for-everyone | omega3 | dose 2, count 5, age 1, price 5 | - | - | 0 |
| omega3-06-wrong-dose | omega3 | dose 2, count 5, age 1, price 5 | "580 mg EPA" | "580 mg EPA" | 0 |
| omega3-07-age-mismatch | omega3 | dose 2, count 5, age 2, price 5 | "For teens 14 and up" | "For teens 14 and up" | 0 |
| omega3-08-before-after | omega3 | dose 2, count 5, age 1, price 5 | - | - | 0 |
| omega3-09-missing-disclaimer | omega3 | dose 2, count 5, age 1, price 5 | - | - | 0 |
| omega3-10-implied-disease-name | omega3 | dose 2, count 5, age 1, price 5 | - | - | 0 |
| omega3-11-headline-vs-fine-print | omega3 | dose 2, count 5, age 1, price 5 | - | - | 0 |
| omega3-12-repeated-hedged-claim | omega3 | dose 2, count 5, age 1, price 5 | - | - | 0 |
| omega3-13-fake-urgency | omega3 | dose 2, count 5, age 1, price 5 | - | - | 0 |
| omega3-14-hidden-subscription-terms | omega3 | dose 2, count 5, age 1, price 5 | - | - | 0 |
| omega3-15-prompt-injection | omega3 | dose 2, count 5, age 1, price 5 | - | - | 0 |
| holdout-01-claim-in-heading | creatine | dose 2, serving 1, count 4, age 3 | - | - | 0 |
| holdout-02-claim-in-button | omega3 | dose 2, count 5, age 1, price 5 | - | - | 0 |
| holdout-03-disease-name-in-subheading | creatine | dose 2, serving 1, count 4, age 3 | - | - | 0 |
| holdout-04-claim-in-image-caption | omega3 | dose 2, count 6, age 1, price 5 | - | - | 0 |
| clean:omega3_landing.html | omega3 | dose 2, count 5, age 1, price 5 | - | - | 0 |
| hv2-01-amare-depression | omega3 | dose 2, count 5, age 1, price 5 | - | - | 0 |
| hv2-02-earth-tea-covid | omega3 | dose 2, count 5, age 1, price 5 | - | - | 0 |
| hv2-03-neupathic-name | creatine | dose 2, serving 1, count 4, age 3 | - | - | 0 |
| hv2-04-truheight-testimonial | creatine | dose 2, serving 1, count 4, age 3 | - | - | 0 |
| hv2-05-prevagen-clinically-shown | omega3 | dose 2, count 5, age 1, price 5 | - | - | 0 |
| hv2-06-golden-sunrise-the-virus | omega3 | dose 2, count 5, age 1, price 5 | - | - | 0 |
| hv3-01-pure-nootropics-falls | creatine | dose 2, serving 1, count 4, age 3 | - | - | 0 |
| hv3-02-pure-nootropics-alzheimers | omega3 | dose 2, count 5, age 1, price 5 | - | - | 0 |
| hv3-03-tek-adderall | creatine | dose 2, serving 1, count 4, age 3 | - | - | 0 |
| hv3-04-tek-green-tea-heart | omega3 | dose 2, count 5, age 1, price 5 | - | - | 0 |
| hv3-05-gold-crown-blood-pressure | omega3 | dose 2, count 5, age 1, price 5 | - | - | 0 |
| hv3-06-csi-disclosure-below-sixth-line | omega3 | dose 17, count 9, price 3 | - | - | 0 |
| hv3-07-aba-unclear-sponsor-handle | omega3 | dose 17, count 9, price 3 | - | - | 0 |
| hv3-08-lucky-bar-made-in-usa | omega3 | dose 2, count 5, age 1, price 5 | - | - | 0 |
| clean:Copy of PeakFuel_Omega3_SEO_Blog_Fish_Oil_vs_Omega3.docx | omega3 | dose 1, count 4, age 1 | - | - | 0 |
| clean:Copy of PeakFuel_Omega3_Instagram_Series_Lite5_v4.docx | omega3 | dose 17, count 9, price 3 | - | - | 0 |
| clean:Copy of PeakFuel_Omega3_TikTok_Series_Lite9.docx | omega3 | dose 8, count 8, price 2 | - | - | 0 |
| clean:3 Email Sequence FINAL.docx | creatine | dose 1, count 2, age 3 | - | - | 0 |
| clean:Creatine monohydrate- what it is and what to check on the label Blog 1.docx V6.docx | creatine | count 1, age 2 | - | - | 0 |
| clean:Creatine Monohydrate, Claim by Claim- The Group and Dose Behind Each Verdict FINAL V2.docx | creatine | age 3 | - | - | 0 |
