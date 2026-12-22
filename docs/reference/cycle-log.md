# Cycle order and recording notes

> Historical reference · 22 December 2026. These extracts preserve earlier workshop discussions and proposed features. Use [the current workflow](../WORKFLOW.md) for software behaviour. Values below describe different methods. Do not combine them or load them as presets.

## What we learned at the bench

- The Gen 2 Prius has 28 nominal 7.2 V NiMH modules, each containing six cells. The vehicle monitors 14 two-module blocks. A module is the physical item we label and track. Nominal 6.5 Ah is a rating. A used or purchased module needs a measured result. Other Toyota packs need their own confirmed layout, chemistry and procedure.
- We have two HOTA F6 chargers with four channels each. Name them A1–A4 and B1–B4. Eight tracking slots are available. Confirm permitted simultaneous use, electrical isolation, restraint, cooling and supply limits separately. A free slot alone cannot establish suitability.
- The owner reports a D-500C with independent 12 V × 20 A and 24 V × 10 A outputs. Each is 240 W, totalling 480 W by rating. Both chargers sharing 24 V at 110 W input each was discussed. That would total 220 W before any other loads. It was never confirmed as the chosen arrangement. At equal input power, 12 V draws twice the current of 24 V. Charger temperature cannot be inferred from that alone. Record the actual setup in bench notes.
- **Observed discharge was only 0.5 A.** Cause unresolved. Record requested and observed current separately, including whether it changed, mode, channel, voltage, elapsed time and termination message. Never silently substitute the requested rate. At a steady 0.5 A, removing 5 Ah takes about 10 hours and 6.5 Ah about 13 hours. These are planning estimates only. A four-hour limit applied to this discharge would allow roughly 2 Ah. Check which phase a timer applies to before interpreting a low result.
- A very small charge entry such as 3 mAh may reflect a top-up or early termination. Review starting state, contacts, settings and termination evidence. Neither that reading nor a plausible open-circuit voltage establishes usable capacity.
- The useful comparison is **discharged mAh after equivalent preparation and rest, at comparable current and the same endpoint**. Preserve charged mAh separately. Strong voltage, good capacity, low resistance and low self-discharge answer different questions.

The sources disagree. Keep these historical examples visible in reference notes only. Do not combine them or ship them as active presets.

| Topic | PriusChat Part 1 examples | Earlier HOTA workbook |
|---|---|---|
| Sequence | Some contributors used discharge then charge, repeated three times | Charge, cool/rest, discharge and record rebound, three planned cycles |
| Charge and discharge | Examples include 2 A charge, 1 A discharge, 6.0 V module endpoint | 3 A charge, 1.5 A discharge if achievable, 6.0 V module endpoint |
| Limits and timing | Examples include 7,000 or 7,250 mAh charge limits and short interstage pauses | 8,500–9,000 mAh limit, 240 min timer, trickle off, 30–60 min post-charge rest |
| Selection | Contributors differ on capacity, resistance and pair matching | Preferred at least 5 Ah and at most 10 mΩ, with low self-discharge and a tight group |

## Operator workflow

| Stage | What the operator sees and records | What unlocks next |
|---|---|---|
| 1. Register pack | Job ID, vehicle, chemistry, layout, numbering reference end, block mapping and procedure revision | Confirm layout and label convention |
| 2. Identify and screen | Permanent module ID, source pack and position, serial if available, physical location, condition, initial V, IR in mΩ, method, temperature and historical capacity basis | Select for testing, hold or exclude with reason |
| 3. Baseline | If required, record a standardised load test with preparation, load, measured current, duration, before/loaded/recovery V and temperature | Confirm test validity or repeat |
| 4. Assign | Show free channels and selected module. Confirm physical label, location, setup checks and displayed settings | Manually confirm actual phase start |
| 5. Log each phase | Show only fields for the current phase. Capture actual start/end, requested and observed A, mAh by direction, end V, temperature, termination reason and notes | Validate evidence and follow the selected sequence |
| 6. Rest and recheck | Show due time, actual elapsed time and voltage. Workbook follow-ups were 1 h, 24 h and optional 72 h after discharge | Resolve required readings before any step that would invalidate them |
| 7. Review module | Compare cycle trend, last valid capacity, IR, load sag, rebound, retention and anomalies | Operator chooses candidate, retest, hold or reject with rationale |
| 8. Plan pack | Select eligible modules, compare pairs and display a numbered physical layout | Review substitutions, final measured state and all unresolved exceptions |
| 9. Close job | Record actual installed positions, service checklist reference, operator sign-off, vehicle checks, block readings under comparable conditions, fault codes and follow-up | Save dated as-built report and backup. Allow reopening with history |

A post-discharge rebound reading and a separate self-discharge test are different observations. For retention, record a defined initial state, stabilised baseline, elapsed storage time, temperature and later reading under consistent conditions. If a module is charged again, invalidate pending observations tied to its previous state with an explanation. Never estimate lost Ah from voltage drift alone.

### The main screen

1. **Needs attention** lists holds, unexpected endings, readings due and overdue checks, with the earliest actionable item first within each priority.
2. **Bench** shows two rows of four cards. Each shows label, channel, current phase, cycle, elapsed time, next action and one primary button. Always show Hold. Distinguish “last reported running” from a confirmed completion.
3. **Off the charger** lists resting modules by physical location and next due time. A released channel can accept another module while reminders remain attached to the original module.
4. **Pack progress** counts unique modules per status, candidates available versus required, and remaining valid cycles. Three cycles across 28 modules means 84 planned cycle records. Retries never inflate completion.

Example card using fictitious timing and readings

> **B2 · N3 · Cycle 2 of 3 · Discharge reported running**
> Started 08:10 · Requested 1.5 A · Observed 0.5 A
> **Review current difference** — Check the displayed mode and record the actual rate.
> When the phase ends, enter discharged mAh, end voltage, temperature and termination reason.

On a recorded discharge end at 18:10, a one-hour check is due at 19:10 and a 24-hour check at 18:10 the next day on an ordinary day. Anchor each reminder to the actual event. An overdue timer prompts a reading. It never fills a value or advances a phase.

## Review and matching logic

- Keep all attempts. A first discharge from an unknown state is baseline evidence only. Prefer the latest valid comparable discharge from cycle 2 or 3 for the workbook workflow. Show last, best, change and the chosen result with its reason. Never cherry-pick the largest value.
- Flag timer stops, interrupted runs, thermal stops, current deviations, different endpoints and missing preparation. A partial result stays visible outside the ranking. A slower run can belong to a separate comparison group. Missing data means unknown.
- Voltage sag = pre-load V minus loaded V. For a defined current step, apparent resistance in mΩ = 1000 × voltage drop in V / current change in A. Require a measured nonzero step and known sampling times. Keep prolonged load sag separate from instantaneous resistance and instrument IR. The PDF describes a roughly 120 W, two-minute comparison. Its useful lesson is identical conditions and timing.
- For each proposed series pair show both IDs, weaker measured Ah, absolute Ah difference, sum of comparable IR values, voltage difference and any flags. Example with 5.2 and 5.0 Ah, 8 and 9 mΩ gives a 5.0 Ah limiting estimate, 0.2 Ah gap and 17 mΩ sum. These estimates cannot certify a block.
- Screen individual modules first. Then minimise outliers within pairs and across blocks. Never conceal a weak module behind a strong partner. Show the effect of a swap, explain warnings and let the operator lock positions. Begin with manual pairing. Automatic optimisation can wait.
- Keep proposed and installed maps separate. Require 28 unique eligible IDs in 14 complete blocks for this profile. If only 27 qualify, show “1 more tested module required”. Record final state-of-charge preparation and verification against the approved procedure. Similar voltages alone cannot prove equal state of charge.
