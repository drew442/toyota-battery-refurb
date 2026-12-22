# Operator walkthrough

The aim of each screen is to identify one physical item, ask for the next useful observation and explain the consequence. Work from **Today**. Save after each real event. The log never controls the equipment or determines electrical safety.

## 1. Choose where you are

**A fault and replacement stock.** Preserve symptoms, all DTCs including information codes, scan conditions, freeze frame and any 14 simultaneous block readings before the evidence is lost. Record the vehicle and original pack identity. A code for a weak block identifies a pair for investigation. It does not identify a defective member. A voltage-sensing fault, corrosion, cooling fault or isolation issue needs its own diagnosis. Follow the relevant diagnostic tree. Record the verified block-numbering reference and the result of that investigation before choosing donors.

**Loose modules.** Create a job, then register the items in hand. A source lot may contain any number of candidates. If the pack mapping or approved procedure is unknown, record inventory and observations and keep the affected technical work pending. Use the same screen for new, supplied-as-good, used and refurbished modules.

**Already assembled.** Use the build record. Confirm the verified direction and reconcile all 28 actual labels in order. Do not open a pack for an identity scan. Record the source of the build evidence and its limitations. Use the pre-install checks and vehicle outcome. If any evidence is missing, record it in a note or place a hold. Do not attest to an unperformed check. The Full option cannot turn a build sheet without test data into full characterisation.

## 2. Choose how much evidence to collect

| Question | Fast screen | Full characterisation |
| --- | --- | --- |
| What is the immediate result? | A provisional candidate list and plan with omissions shown | A reviewed candidate list supported by comparable characterisation |
| What is recorded for a loose candidate? | Source, identity, physical checks, compatibility, current rested V and AC mΩ, group, temperature and reason | All fast evidence plus controlled discharge, a comparable charged-rest observation and load response at measured current |
| What do I assume? | If omitted, acceptable capacity, retention and response under load remain unproven. An operator may accept that uncertainty for planning. | Measured behaviour applies to the recorded method and conditions. It does not predict service life. |
| When should I change course? | A new adverse result, disagreement between methods, suspect isolation, low confidence or recurring fault calls for investigation. | Stop repeating cycles if criteria, limits or safety cannot be verified. Record the reason and route to review. |
| What stays mandatory? | Qualified work, unresolved-hazard controls, independent as-built and pack checks | The same checks |

A quick result is most useful with traceable, compatible stock and a correctly diagnosed fault. Unknown loose modules can be **triaged** quickly. Avoid relying on voltage alone, an advertised rating or a single resistance reading. Fast is an explicit uncertainty choice, never a way to clear a fault. Changing path resets decisions and requires renewed review.

## 3. Identify and screen

1. In **Modules**, choose **Single module or QR** or **Paste labels**. Use the module serial, distinct from a pack barcode. Use intact text, including leading zeros. A short name such as `D03` is useful at the bench. Keep each original slot with its own source. If the serial is unreadable, leave it blank, attach a durable temporary name and resolve any ambiguity before using the module.
2. For batch entry use `friendly name,serial,original slot` with one item per line. Only the first field is mandatory. Use single entry for serials containing commas. **Fill 01–28** creates editable names and original positions. Check the verified orientation before saving. Search first when reusing stock. Transfer an existing free record to retain its history.
3. Review the technical scope with the qualified operator. Confirm the applicable procedure and revision, appropriate isolation and verification, PPE, tools, stable fixture, restraint, cooling, ventilation, dry clean conditions and instrument suitability. Bench equipment must be used only on a separately isolated module under a reviewed procedure. No charger or handheld internal resistance meter is approved here for a live series string.
4. Check the physical label, source, terminal condition, enclosure, contamination, leakage, thermal damage, swelling and compatibility. Use **Hold** for a concern and follow the applicable safety or incident procedure. A hold never disconnects anything. Record the event, safe disposition, reviewer, recheck and reference separately.
5. For a reviewed RC3563 screen, use the same four-wire contact locations and range on comparable modules. Record stable DC V and AC resistance in **milliohms**. Record the actual temperature, measurement time and group. Define the group by meter, range, preparation, rest, temperature band and contact method. Retry an unstable contact only under the procedure. Preserve the first observation.
6. Use **Save and screen next** to walk the batch. Compare the group median and individual deviations. Recheck outliers and review individual evidence before **Disposition**. Use candidate, retest, spare or reject and explain why. A candidate is available for planning only.

## 4. Work without the unfinished pulse fixture

- **Fast.** Leave load response blank. Use consistent RC3563 comparisons, known prior behaviour if available and existing vehicle evidence. The app cannot infer power capability or avoid the risk of a weak module under acceleration.
- **Additional evidence using equipment already available.** A supervised F6 internal discharge under a reviewed procedure gives delivered mAh and a low-rate observation. Compare only like-for-like preparation, observed current, temperature, time and endpoint. Do not equate this with a traction-current pulse. A small observed current may make this a multi-session choice.
- **Full.** Use a documented result from a competent test provider or a suitably rated, protected and validated constant-current load setup under its own procedure. Record load identity, preparation, rest, measured A, exact sampling duration, temperature, pre-load V and loaded V. If unavailable, leave the step pending or explicitly choose Fast. Never infer current from the wattage on a lamp. No DIY load circuit is needed for the app.

## 5. Record an F6 session

The settings shown at the bench must come from a reviewed method for the actual hardware. See [instrument reference](EVIDENCE.md). The software can store the method and prompt for a record. It cannot validate its electrical safety.

1. Record the F6 units and firmware, channel permissions, supply and input limits, cell count and chemistry, phase order, charge and discharge settings, termination method and units, protective limits by phase, rest windows, restraint, cooling, supervision, stop rules and comparison criteria. Keep protections enabled. Do not make a live method from a historical example.
2. Confirm the ID and actual channel. Use **Log F6 start** only after the actual start is observed. Enter cycle number, set and observed A independently, displayed settings and time. Each method revision is frozen for the run. The eight cards are locations, not a claim that eight outputs are electrically independent.
3. Check the physical display. Enter actual end time, direction-specific mAh, V, current, temperature, display message and reason. Baseline remaining charge, charge input and a controlled discharge answer different questions. Mark comparable only after the reviewed preparation and valid endpoint. A partial, timeout, protection stop or unexplained discrepancy needs review. Keep every attempt.
4. Record cooling or rebound due time from the true end. Confirm the physical channel is vacant and enter the new location. A due task stays with the module. After an interruption, check the hardware and reconcile the last reported state before proceeding. Do not infer completion from the clock.
5. For charged-rest retention, use a stabilised baseline after a documented preparation. Record the later voltage, actual elapsed time, temperature and any disturbance. Do not use post-discharge rebound as retention. Cancel a compromised series with a reason. Never convert voltage drift into lost mAh.

## 6. Plan and verify

Select only compatible, individually reviewed candidates. If short, identify what is missing or source more stock. Review the weakest member of each pair, gap in comparable discharge capacity, paired AC resistance, rested voltage difference and comparable sag. Do not pair an unacceptable module with a strong one to conceal it. The initial selection order is editable inventory order. It carries no claim of optimal matching.

Use the confirmed block 1 end and consecutive pairs. Enter the **actual order** independently from the physical build record. Any discrepancy means review before saving. Log the final preparation method and actual verification readings. Equal open-circuit V or equal input mAh alone cannot prove matched state of charge.

At **Checks**, record the actual procedure and reviewer, assembly and torque verification against the applicable reference, polarity, restraint, connections, sense harness, corrosion, battery ECU, sensors, venting, fan, ducts, interlocks, covers, pack-level insulation evidence and outstanding work. Do not derive pack isolation from individual readings. No release is implied by a completed form.

After qualified commissioning, record conditions, returning DTCs, any comparable block data, temperatures, cooling observations, odometer or follow-up date in the outcome. Reopen concerns. Find the actual pair on **Pack** and inspect both histories. Save the printable report and an independent **SQLite backup**.
