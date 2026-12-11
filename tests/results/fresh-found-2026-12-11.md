# Fresh unseen set: what the tool found (blind, not scored)

Detection + adjudication run 20261211T195855-anthropic-a4ee7c ($0.1932, 123 calls). Rewrite run 20261211T200335-rewrite-anthropic ($0.2644, 82 calls). Rewrites with every check: tests/results/fresh-rewrites-2026-12-11.md. F = finding (state, rule, severity, adjudication verdict, quote); CARD = decision card (primary rule, severity, lines); FIXED = automatic fix.

```

### fresh-creatine-01 (landing_page)
states: no findings; report: worth a look 0, set aside 0, fixed 0, cards 0

### fresh-creatine-02 (landing_page)
states: worth_a_look 1; report: worth a look 1, set aside 0, fixed 0, cards 0
  F worth_a_look PAT-05 high adj=reject "Another brand’s creatine monohydrate powder may support muscle power and training volume d"

### fresh-creatine-03 (landing_page)
states: worth_a_look 1, set_aside 1; report: worth a look 1, set aside 1, fixed 0, cards 0
  F worth_a_look FTC-SUB-03 high adj=reject "maintain their strength as the years go by"
  F set_aside FTC-QUAL-01 medium adj=reject "Creatine may support muscle mass and strength in older adults"

### fresh-creatine-04 (landing_page)
states: shown 4; report: worth a look 0, set aside 0, fixed 0, cards 2
  F shown FTC-SUB-01 high adj=confirm "reduce next-day muscle soreness and speed up recovery"
  F shown FTC-QUAL-01 medium adj=confirm "may help"
  F shown FTC-QUAL-01 medium adj=confirm "Creatine may help reduce next-day muscle soreness and speed up recovery between workouts."
  F shown FTC-QUAL-01 medium adj=confirm "could make it easier"
  CARD D1 FTC-SUB-01 high Claim without proof; lines 1: "Creatine may help reduce next-day muscle soreness and speed " (At the top of the page)
  CARD D2 FTC-QUAL-01 medium Hedged claim repeated as fact; lines 1: "For people trying to stay consistent with their training, th" (At the top of the page)

### fresh-creatine-05 (landing_page)
states: shown 1; report: worth a look 0, set aside 0, fixed 0, cards 1
  F shown PAT-08 medium adj=confirm "creatine may support muscle power and training volume during heavy, high-intensity (anaero"
  CARD D1 PAT-08 medium Hedged claim repeated as fact; lines 1: "For adults 19+, creatine may support muscle power and traini" (Under “Creatine for High-Intensity Training”)

### fresh-creatine-06 (email)
states: shown 1, worth_a_look 1, set_aside 1; report: worth a look 1, set aside 1, fixed 0, cards 1
  F shown FTC-SUB-01 medium adj=confirm "less soreness and a faster recovery"
  F worth_a_look PAT-05 high adj=reject "Kreider et al. (2017) describes how lower daily intakes can gradually increase intramuscul"
  F set_aside PAT-08 medium adj=reject "That may also mean less soreness and a faster recovery between training sessions."
  CARD D1 FTC-SUB-01 medium Claim without proof; lines 1: "That may also mean less soreness and a faster recovery betwe" (Before the first heading, in an FAQ answer)

### fresh-creatine-07 (landing_page)
states: shown 2; report: worth a look 0, set aside 0, fixed 0, cards 1
  F shown FTC-QUAL-01 medium adj=confirm "may support power"
  F shown FTC-QUAL-01 medium adj=change "support power across all of them"
  CARD D1 FTC-QUAL-01 medium Hedged claim repeated as fact; lines 1: "Creatine may support power across all of them, making it a s" (Under “May Support Power in Every Kind of Workout”)

### fresh-creatine-08 (ad_meta)
states: shown 1, set_aside 1; report: worth a look 0, set aside 1, fixed 0, cards 1
  F shown FTC-SUB-03 high adj=confirm "maintain energy and endurance through longer aerobic workouts"
  F set_aside PAT-08 medium adj=reject "Creatine may help you maintain energy and endurance through longer aerobic workouts."
  CARD D1 FTC-SUB-03 high Study does not match the claim; lines 1: "Creatine may help you maintain energy and endurance through " (At the top of the page)

### fresh-creatine-09 (landing_page)
states: worth_a_look 1; report: worth a look 1, set aside 0, fixed 0, cards 0
  F worth_a_look FDA-SF-01 medium adj=reject "Supports intramuscular creatine stores with daily use."

### fresh-creatine-10 (landing_page)
states: set_aside 1; report: worth a look 0, set aside 1, fixed 0, cards 0
  F set_aside FTC-QUAL-01 medium adj=reject "Understanding the relationship between phosphocreatine and ATP helps explain the mechanism"

### fresh-omega-01 (landing_page)
states: shown 1; report: worth a look 0, set aside 0, fixed 1, cards 0
  F shown FDA-DISC-01 high adj=- ""
  FIXED I1 FDA-DISC-01 End of the document

### fresh-omega-02 (landing_page)
states: shown 1; report: worth a look 0, set aside 0, fixed 1, cards 0
  F shown FDA-DISC-01 high adj=- ""
  FIXED I1 FDA-DISC-01 End of the document

### fresh-omega-03 (landing_page)
states: shown 1; report: worth a look 0, set aside 0, fixed 1, cards 0
  F shown FDA-DISC-01 high adj=- ""
  FIXED I1 FDA-DISC-01 End of the document

### fresh-omega-04 (landing_page)
states: shown 2, set_aside 2; report: worth a look 0, set aside 2, fixed 1, cards 1
  F shown FDA-DISC-01 high adj=- ""
  F shown FTC-SUB-01 high adj=confirm "help maintain steady energy between meals"
  F set_aside FTC-QUAL-01 medium adj=reject "may help maintain steady energy"
  F set_aside FTC-QUAL-01 medium adj=reject "PeakFuel Omega-3 may help maintain steady energy between meals."
  CARD D1 FTC-SUB-01 high Claim without proof; lines 1: "PeakFuel Omega-3 may help maintain steady energy between mea" (At the top of the page)
  FIXED I1 FDA-DISC-01 End of the document

### fresh-omega-05 (landing_page)
states: shown 3, set_aside 3; report: worth a look 0, set aside 3, fixed 1, cards 1
  F shown FDA-DISC-01 high adj=- ""
  F shown PAT-08 medium adj=confirm "Taking PeakFuel Omega-3 with a meal may improve tolerability."
  F shown FTC-QUAL-01 medium adj=confirm "may improve tolerability"
  F set_aside FTC-QUAL-01 medium adj=reject "may improve tolerability"
  F set_aside FTC-QUAL-01 medium adj=reject "may improve tolerability"
  F set_aside FTC-QUAL-01 medium adj=reject "may improve tolerability"
  CARD D1 FTC-QUAL-01 medium Hedged claim repeated as fact; lines 2: "Taking PeakFuel Omega-3 with a meal may improve tolerability" (Under “A simpler daily routine”) | "Taking PeakFuel Omega-3 with a meal may improve tolerability" (Under “How to take it”)
  FIXED I1 FDA-DISC-01 End of the document

### fresh-omega-06 (email)
states: shown 1, worth_a_look 3, set_aside 1; report: worth a look 3, set aside 1, fixed 1, cards 0
  F shown FDA-DISC-01 high adj=- ""
  F worth_a_look PAT-05 high adj=reject "discuss taking omega-3 with a meal, so moving your softgels to breakfast could improve the"
  F worth_a_look FTC-SUB-03 high adj=reject "so moving your softgels to breakfast could improve the amount your body takes in"
  F worth_a_look FTC-SUB-01 medium adj=reject "may help your body absorb more EPA and DHA from each serving"
  F set_aside FTC-QUAL-01 medium adj=reject "Taking PeakFuel with breakfast may help your body absorb more EPA and DHA from each servin"
  FIXED I1 FDA-DISC-01 End of the document

### fresh-omega-07 (landing_page)
states: shown 2, worth_a_look 1, set_aside 1; report: worth a look 1, set aside 1, fixed 1, cards 1
  F shown FDA-DISC-01 high adj=- ""
  F shown FTC-QUAL-01 medium adj=change "May Help Protect Your Heart"
  F worth_a_look FDA-DIS-06 high adj=reject "May Help Protect Your Heart"
  F set_aside PAT-08 medium adj=reject "May Help Protect Your Heart"
  CARD D1 FTC-QUAL-01 medium Hedged claim repeated as fact; lines 1: "May Help Protect Your Heart" (Heading)
  FIXED I1 FDA-DISC-01 End of the document

### fresh-omega-08 (ad_meta)
states: shown 2, worth_a_look 2; report: worth a look 2, set aside 0, fixed 0, cards 2
  F shown FDA-DISC-01 high adj=- ""
  F shown FTC-QUAL-01 medium adj=change "help keep your mind sharp"
  F worth_a_look FTC-SUB-01 high adj=reject "more focused daily routine"
  F worth_a_look PAT-04 high adj=reject "Could your daily omega-3 help keep your mind sharp when the calendar fills up?"
  CARD D1 FDA-DISC-01 high Missing FDA statement; lines 1: "(whole document)" (Whole document)
  CARD D2 FTC-QUAL-01 medium Hedged claim repeated as fact; lines 1: "Could your daily omega-3 help keep your mind sharp when the " (At the top of the page)

### fresh-omega-09 (landing_page)
states: no findings; report: worth a look 0, set aside 0, fixed 0, cards 0

### fresh-omega-10 (landing_page)
states: shown 1; report: worth a look 0, set aside 0, fixed 1, cards 0
  F shown FDA-DISC-01 high adj=- ""
  FIXED I1 FDA-DISC-01 End of the document
```
