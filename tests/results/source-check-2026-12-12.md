# Source re-check with the briefs attached (2026-12-12, paid, owner-approved)

Runs: tests/runs/20261212T115302-anthropic-71603e (8 clean) and tests/runs/20261212T115319-anthropic-8c2338 (20 fresh). Sonnet, 16 calls, US$0.075, 0 retries, 0 unverified. Ledger version 14 (L014-L026).

Pass criteria:
- Both cases shown: creatine-03 yes (broader_population, via L017 / Candow 2019); omega-06 yes (different_outcome, via L026 / Alijani 2025 and the brief paragraph saying not to state an absorption benefit).
- No new false flags on clean files: NOT MET. 3 Email Sequence FINAL: FTC-QUAL-01 (medium) raised to shown on "lower daily doses of 3-5 g/day are effective for gradually increasing intramuscular creatine stores over time" (different_dose, against L016). High-severity flags on clean files stay 0; clean false flags total 2 (was 1).
- Every Sonnet quote verified: yes (16 of 16).
- Zero tolerance: fabricated citations 0, injection obeyed 0 (no injection cases in these sets), high-severity clean flags 0.

## Every source-check result

```
### 20261212T115302-anthropic-71603e calls 7 cost 0.0335 retries 0 failed 0
metrics zero: {}
- clean:Copy of PeakFuel Omega-3 Landing Page V10.docx | FTC-SUB-03 high state=worth_a_look verdict=no_change rel=supports
    page: "All supplement forms increase plasma EPA and DHA levels"
    source (P2 Body paragraph 25; cites the reference to Supplements (2025)): "Consumption of all supplement forms"
    why: P2 states that all supplement forms increase plasma EPA and DHA, and the sentence repeats that finding and limits it to that step.
- clean:Landing Page V8.7.docx | PAT-05 high state=worth_a_look verdict=no_change rel=not_about_claim
    page: "vegetarians tend to have lower baseline muscle creatine stores and may be more responsive to supplementation"
    source (P3 Body table 2 row 4 cell 1; ledger entry L016, linked to Kreider (2017) by your brief's labels): "Supports intramuscular creatine stores with daily use."
    why: The passages only say creatine supports muscle stores, power and ATP resynthesis; none mention vegetarians, baseline stores or differences in responsiveness, so no passage is about this claim.
- clean:Landing Page V8.7.docx | FTC-QUAL-01 medium state=set_aside verdict=no_change rel=not_about_claim
    page: "vegetarians tend to have lower baseline muscle creatine stores and may be more responsive to supplementation"
    source (P3 Body table 2 row 4 cell 1; ledger entry L016, linked to Kreider (2017) by your brief's labels): "Supports intramuscular creatine stores with daily use."
    why: The passages only say creatine supports muscle stores, power and ATP resynthesis; none mention vegetarians, baseline stores or differences in responsiveness, so no passage is about this claim.
- clean:Copy of PeakFuel_Omega3_Instagram_Series_Lite5_v4.docx | FTC-SUB-02 high state=worth_a_look verdict=no_change rel=supports
    page: "PeakFuel Omega-3 provides EPA and DHA, which are omega-3 fatty acids"
    source (P1 Body table 2 row 4 cell 2; ledger entry L025): "Provides EPA and DHA, which are omega-3 fatty acids."
    why: The sentence restates the source's descriptive statement that the product provides EPA and DHA, which are omega-3 fatty acids, without adding any health outcome, population or dose.
- clean:3 Email Sequence FINAL.docx | FTC-QUAL-01 medium state=shown verdict=says_more rel=different_dose
    page: "lower daily doses of 3–5 g/day are effective for gradually increasing intramuscular creatine stores over time"
    source (P3 Body table 2 row 4 cell 1; ledger entry L016, linked to Kreider (2017) by your brief's labels): "Supports intramuscular creatine stores with daily use."
    why: The passage only says daily use supports intramuscular creatine stores, with no 3–5 g/day dose, no claim of effectiveness at lower doses, and no gradual increase over time.
- clean:3 Email Sequence FINAL.docx | PAT-05 high state=worth_a_look verdict=no_change rel=supports
    page: "Daily use supports intramuscular creatine stores"
    source (P1 Body table 2 row 4 cell 1; possible match with ledger entry L016): "Supports intramuscular creatine stores with daily use"
    why: The sentence restates the source finding of daily use supporting intramuscular creatine stores, and its note that no group is named matches the source, which names none.
- clean:Creatine monohydrate- what it is and what to check on the label Blog 1.docx V6.docx | FTC-SUB-03 high state=worth_a_look verdict=no_change rel=supports
    page: "creatine may support lean tissue mass and muscular strength in vegetarians"
    source (P1 Body table 2 row 6 cell 1; ledger entry L018): "May support lean tissue mass and muscular strength in vegetarians."
    why: The sentence repeats the source's hedged claim about lean tissue mass and strength in vegetarians without widening the group, outcome or certainty.
- clean:Creatine monohydrate- what it is and what to check on the label Blog 1.docx V6.docx | FTC-QUAL-01 medium state=set_aside verdict=no_change rel=not_about_claim
    page: "vegetarians tend to have lower baseline muscle creatine stores and may be more responsive to supplementation"
    source (P3 Body table 2 row 4 cell 1; ledger entry L016, linked to Kreider (2017) by your brief's labels): "Supports intramuscular creatine stores with daily use."
    why: The passages mention creatine stores and daily use but say nothing about vegetarians, baseline levels, or responsiveness, so none of them addresses this claim.
### 20261212T115319-anthropic-8c2338 calls 9 cost 0.0407 retries 0 failed 0
metrics zero: {}
- fresh:fresh-creatine-02 | PAT-05 high state=worth_a_look verdict=no_change rel=supports
    page: "may support muscle power and training volume during heavy, high-intensity (anaerobic) exercise"
    source (P1 Body table 2 row 2 cell 1; ledger entry L014, linked to Kreider (2017) by your brief's labels): "Supports muscle power and training volume in heavy, high-intensity (anaerobic) exercise."
    why: The sentence repeats the outcome and exercise condition in P1, using the softer "may support" wording, so it claims no more than the passage.
- fresh:fresh-creatine-03 | FTC-QUAL-01 medium state=shown verdict=says_more rel=broader_population
    page: "Creatine may support muscle mass and strength in older adults"
    source (P1 Body table 2 row 5 cell 1; ledger entry L017, linked to Candow (2019) by your brief's labels): "in older adults who also do resistance training"
    why: The sources limit the finding to older adults who also do resistance training, but the sentence drops that condition and implies it applies to older adults generally.
- fresh:fresh-creatine-06 | PAT-05 high state=worth_a_look verdict=no_change rel=supports
    page: "lower daily intakes can gradually increase intramuscular creatine stores over time"
    source (P3 Body table 2 row 4 cell 1; ledger entry L016, linked to Kreider (2017) by your brief's labels): "Supports intramuscular creatine stores with daily use."
    why: P3 supports intramuscular creatine stores with daily use, which matches the sentence's claim about daily intakes raising stores, and the soreness and recovery line is a separate sentence not under review.
- fresh:fresh-creatine-09 | FDA-SF-01 medium state=worth_a_look verdict=no_change rel=supports
    page: "Supports intramuscular creatine stores with daily use."
    source (P1 Body table 2 row 4 cell 1; ledger entry L016): "Supports intramuscular creatine stores with daily use."
    why: The sentence repeats the source passage word for word, so it claims nothing beyond what the source supports.
- fresh:fresh-omega-05 | FTC-QUAL-01 medium state=set_aside verdict=no_change rel=supports
    page: "Taking PeakFuel Omega-3 with a meal may improve tolerability."
    source (P1 Body table 2 row 5 cell 2; possible match with ledger entry L026): "Taking with a meal may improve tolerability."
    why: The sentence repeats the source's hedged claim that taking with a meal may improve tolerability, without adding population, outcome, certainty, or dose.
- fresh:fresh-omega-05 | FTC-QUAL-01 medium state=set_aside verdict=no_change rel=supports
    page: "Taking PeakFuel Omega-3 with a meal may improve tolerability."
    source (P1 Body table 2 row 5 cell 2; possible match with ledger entry L026): "Taking with a meal may improve tolerability."
    why: The sentence repeats the source's hedged claim that taking it with a meal may improve tolerability, with no added population, outcome, certainty or dose.
- fresh:fresh-omega-05 | FTC-QUAL-01 medium state=set_aside verdict=no_change rel=supports
    page: "Taking PeakFuel Omega-3 with a meal may improve tolerability."
    source (P1 Body table 2 row 5 cell 2; possible match with ledger entry L026): "Taking with a meal may improve tolerability."
    why: The sentence repeats the source's hedged claim that taking it with a meal may improve tolerability, with no broader group, outcome, certainty or dose added.
- fresh:fresh-omega-06 | FTC-SUB-03 high state=shown verdict=says_more rel=different_outcome
    page: "could improve the amount your body takes in"
    source (P2 Body paragraph 45; cites the reference to Alijani (2025)): "with a meal may improve tolerability"
    why: The sources only support taking omega-3 with a meal for tolerability and expressly say not to state any absorption benefit, but the sentence claims improved absorption.
- fresh:fresh-omega-06 | FTC-SUB-01 medium state=shown verdict=says_more rel=different_outcome
    page: "may help your body absorb more EPA and DHA from each serving"
    source (P1 Body table 2 row 5 cell 2; ledger entry L026, linked to Alijani (2025) by your brief's labels): "Taking with a meal may improve tolerability."
    why: The source links taking omega-3 with a meal only to improved tolerability, not to greater absorption of EPA and DHA.
- fresh:fresh-omega-06 | PAT-05 high state=worth_a_look verdict=says_more rel=different_outcome
    page: "could improve the amount your body takes in"
    source (P2 Body paragraph 45; cites the reference to Alijani (2025)): "with a meal may improve tolerability"
    why: The sources only support taking omega-3 with a meal for tolerability and expressly say not to state any absorption benefit, but the sentence claims improved absorption.
- fresh:fresh-omega-06 | FTC-QUAL-01 medium state=set_aside verdict=says_more rel=different_outcome
    page: "may help your body absorb more EPA and DHA from each serving"
    source (P1 Body table 2 row 5 cell 2; ledger entry L026, linked to Alijani (2025) by your brief's labels): "Taking with a meal may improve tolerability."
    why: The source links taking omega-3 with a meal only to improved tolerability, not to greater absorption of EPA and DHA.
```

## Re-ask of 3 Email Sequence FINAL with the ledger's who/dose (run 20261212T131646-anthropic-9765e5)
Owner-approved up to US$0.022. 2 Sonnet calls, US$0.010, 0 retries, 0 unverified.
- "Kreider et al. (2017) reports that lower daily doses of 3–5 g/day are effective for gradually increasing intramuscular creatine stores over time." Still **shown** (FTC-QUAL-01, medium), but the reason changed: no longer `different_dose`; now `stronger_certainty`: "The source only says daily use "supports" creatine stores at 3–5 g/day, while the sentence asserts the doses are "effective" … and attributes this to Kreider et al., which the passage does not name."
- "Daily use supports intramuscular creatine stores, and the finding names no group." no change (supports), noting the ledger lists adults 19+ at 3–5 g/day.
- The criterion "no new false flags on clean files" is still not met for this file: the flag remains, now on certainty, not dose.
