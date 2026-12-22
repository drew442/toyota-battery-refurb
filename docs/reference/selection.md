# Donor selection and pack review

> Historical reference · 22 December 2026. These extracts preserve earlier workshop discussions and proposed features. Use [the current workflow](../WORKFLOW.md) for software behaviour. Values below describe different methods. Do not combine them or load them as presets.

Optional inventory view — divide total landed cost by verified usable count, display “No verified yield yet” at zero, and show untested, held and rejected counts separately. Use “module” for the item sellers often call a cell.

## How a job should run

Start with a configurable Gen 2 profile of 28 series modules, each nominally 7.2 V with six NiMH cells, monitored as 14 two-module blocks. The old workbook counted from the non-ECU end. Show the chosen reference end and direction on every layout. Verify the vehicle block mapping before using diagnostic block numbers. A donor pack can have a different count.

The following is a record-keeping sequence for a qualified operator. Use the applicable Toyota repair information and reviewed workshop procedures for physical work. The app cannot verify electrical safety. Keep safety-critical steps on hold when the applicable procedure or required evidence is missing. Never infer isolation from a checkbox, timer or voltage entry alone.

| Stage | Operator action in the app | What moves the job forward |
|---|---|---|
| 1. Intake | Give the job a name, target vehicle, symptoms, fault codes, initial block observations and procedure revision. Register each source pack. | Confirm the target layout, reference end and applicable work prerequisites. |
| 2. Inventory | Generate durable short labels, confirm each against its source slot, record condition, initial voltage, resistance method and current location. | Resolve missing or duplicate labels. Hold suspect or incompatible items. |
| 3. Bench assignment | Choose a labelled module, fixture slot and optional charger/channel. Confirm the applicable setup checklist, including restraint and temperature precautions. | One active occupant per location. Show the exact module and channel again on entry. |
| 4. Test run | Record actual start, settings, charge result, rest, discharge result, temperatures, end voltages and stop reason as separate events. | Complete the required observations, flag interrupted runs and schedule the next check from the actual event time. |
| 5. Retention | Record the baseline state and time, then collect due readings. Keep post-discharge rebound separate from charged-rest retention. | Require comparable readings under the selected procedure. A missed window goes to review. |
| 6. Review | Show discharge trend, resistance, retention, abnormalities and isolation findings together. Choose retest, hold, reject, spare or eligible with reason. | Required evidence is complete and no unresolved hold remains. Retesting preserves earlier results. |
| 7. Plan | Select compatible eligible modules, compare pairs, lock choices and save a numbered plan. | Every slot is uniquely filled and all evidence is current. Show the shortfall when fewer than 28 qualify. |
| 8. Verify | Walk the operator through the actual position list, confirming each label and recording any substitutions. Capture required pack-level checks and reviewer sign-off. | Resolve discrepancies and record the result of the applicable final procedure. Keep incomplete jobs resumable. |
| 9. Follow up | Enter vehicle observations, block readings, returning faults and date or odometer manually. | Link any subsequent fault to the installed revision and physical modules. Preserve the original closeout. |

Show job progress as counts of unique modules, with eligibility and required slots always visible. Let the operator filter by source, rack, channel, block or label. Use large numeric inputs, explicit units, keyboard navigation, text status alongside colour and a prominent **Save and next** button. Show the saved label and offer correction. Never carry a prior module’s reading into a new form.

## Measurement and decision rules

The workbook and later discussions used different criteria. Preserve both as historical references. Require an explicitly selected and versioned procedure for real work. Do not ship historical settings as an authorised charging recipe or Toyota specifications.

- The workbook planned three cycles, a 30–60 minute post-charge rest and post-discharge observations at 1 h and 24 h, with 72 h also available. Longer retention checks around seven days were preferred later. Make each checkpoint relative to a named event. A new intervening cycle breaks a retention series.
- Record charge input and discharged capacity separately. Store mAh consistently and display Ah where useful. Use a comparable completed discharge from cycle 2 or 3 for review. Show last, best, change and the explicitly chosen result with its reason. Exclude aborted or incomparable runs from summaries.
- The workbook preferred at least 5.0 Ah and at most 10 mΩ. Later community-informed screening treated below 3 Ah as reject, 3 to below 4 as marginal and 4 or more as good on capacity alone. HOTA resistance bands were ≤8.5 mΩ good, >8.5 to 12 marginal, >12 to 15 high risk and >15 reject. Keep these as separate optional review profiles. Never combine the most permissive parts silently.
- Record instrument, method, temperature, state of charge or preparation, rest duration and test settings. Keep HOTA readings, meter readings, load sag and insulation resistance distinct. Display mΩ and MΩ unambiguously. Do not rank incomparable results together.
- Show retention as baseline V minus later V with elapsed hours and preparation state. A rebound after discharge is a different observation. Never convert voltage change directly into lost Ah. Missing evidence is unknown.
- For abnormal heat, physical damage, leakage, suspect isolation or conflicting identity, stop normal progression for the affected item. Record the observation, scope, reviewer, resolution and supporting recheck. A capacity grade cannot clear a hold.

### Matching and placement

First exclude unsuitable or unverified modules. Compare the spread of measured discharge capacity, resistance under the same method, retention and comparable load behaviour across the whole set. Avoid concealing a weak module by pairing it with a strong one.

For each block show both labels, lower measured Ah, Ah difference, summed comparable series resistance and any comparable voltage sag. **Do not add Ah in series.** For example, 4.2 and 4.6 Ah give a 0.4 Ah mismatch and a 4.2 Ah weaker-module indicator. Actual usable block capacity remains unverified. Resistances of 8 and 9 mΩ give an estimated 17 mΩ before connections.

Start with manual pairing and visible outliers. A later suggestion feature can minimise between-block resistance spread subject to reviewed within-pair limits. Explain every suggestion and respect locked slots. Never silently reshuffle a saved plan. A new adverse result marks affected revisions stale and identifies the exact blocks to revisit.
