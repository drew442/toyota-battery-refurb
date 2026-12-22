# Operator walkthrough

**Choose Add one or scan QR for one module, Paste labels for a batch, or New job for a pack.** One module can appear in many jobs. Save each measurement against the same module.

## Practise before recording real work

Choose **Practise with fictional records** from Jobs. Check for the amber Practice strip. No equipment is needed.

- **Try one module**. Save a made-up identity. Choose **Record screen** and type the fictional observations shown in the form. Choose **Record decision** and explain what still needs checking. Find the result and omissions in **Records → Print report**.
- **Try a pack fault**. Create the fictional job, record the scan context and a confirmed block. Open **Record review** and describe the fictional numbering. Without a slot record the two identities stay unknown.
- **Jobs → Start over** clears the shared practice session. **Exit practice** returns to the workshop. The two spaces have separate drafts.

## 1. Start where you are

**Loose stock.** Check the proposed label against the physical module and edit it if needed. Select **Shelf → Single module or QR** or **Paste labels**. Add as many modules as needed. You do not need a job, a pack or a review form. Select **Screen** and record the readings. Use **Next** to see tests and readings due. Select **Change path** on the module to choose the scope. On the shelf this changes the scope for all loose stock. Start a single job for a different scope on one module.

**Batch intake.** Choose **Register and screen first** to open the first pasted label, or **Register modules** to return to stock. **Save and screen next** stays within that submission. Check the proposed group against the current conditions. Starting a screen separately leaves the group blank. Review shortcuts stay in the same batch and comparison group. For older records without a batch ID, open each label from stock.

**One module.** Open it from a slot, the shelf or **Find serial**. Select **Start single job**. This creates a job for that ID. It keeps earlier readings. For a fitted module you can inspect history or enter existing evidence. Record a move to the shelf after physical removal before you start an individual bench test.

**Pack register.** Select **Packs → Add pack**. Choose 20, 21, 28, 30, 32, 34, 38 or 40 slots. Select **Assign** for an empty slot or **Move** for a module. A move frees its previous slot and keeps its ID. Use the slot view for partial packs. Each pair has two positions. Slot 21 in a 21-slot pack has no partner. Verify the actual block map against the vehicle information.

**Fault.** Select the existing pack in a new repair job. Keep codes, details, scan conditions and any simultaneous block readings. A weak block identifies a pair to investigate. Check both modules and the sense circuit. Record the slot direction before planning. With a confirmed block, **Today** shows both positions using the reviewed map. The IDs come from the slot register at job opening. Later replacements appear separately. If the register was incomplete, check the source records before identifying a module. Use **Find serial → Link here** for one spare or **Modules → Link shelf stock** for several. Linking it leaves its location unchanged.

**Assembled pack.** Start a job for that pack. Record slot direction and reconcile each actual position with the build record. A new build sheet entry stays under **Jobs → Build sheet entries awaiting placement** until you record its position. If the module is physically removed, use **Move → Shelf** and enter its location. Linking another job leaves placement unchanged. On **Checks**, record pack verification and follow-up. Do not open a pack just to scan a label.

**Delete a job.** Use **Jobs → Delete**. A job with a recorded issue or its own unfinished test remains active until you reconcile it. Deletion keeps readings and locations. Open **Deleted jobs → Restore** to recover the job.

## 2. Choose how much evidence to collect

| Question | Fast screen | Full characterisation |
| --- | --- | --- |
| What is the immediate result? | A provisional candidate list and plan with omissions shown | A reviewed candidate list supported by comparable characterisation |
| What is recorded for a loose candidate? | Source, identity, physical checks, compatibility, current rested V and AC mΩ, group, temperature and reason | All fast evidence plus controlled discharge, a comparable charged-rest observation and load response at measured current |
| What do I assume? | If omitted, acceptable capacity, retention and response under load remain unproven. An operator may accept that uncertainty for planning. | Measured behaviour applies to the recorded method and conditions. It does not predict service life. |
| When should I change course? | A new adverse result, disagreement between methods, suspect isolation, low confidence or recurring fault calls for investigation. | Stop repeating cycles if criteria, limits or safety cannot be verified. Record the reason and route to review. |
| What stays mandatory? | Qualified work, unresolved-hazard controls, independent as-built and pack checks | The same checks |

A quick result is most useful with traceable, compatible stock and a correctly diagnosed fault. Unknown loose modules can be **triaged** quickly. Avoid relying on voltage alone, an advertised rating or a single resistance reading. Fast is an explicit uncertainty choice, never a way to clear a fault. Changing path rechecks the evidence requirements and flags the job layout for review.

## 3. Identify and screen

1. In **Modules**, choose **Single module or QR** or **Paste labels**. Use the module serial, distinct from a pack barcode. Use intact text, including leading zeros. A short name such as `D03` is useful at the bench. Keep each original slot with its own source. If the serial is unreadable, leave it blank, attach a durable temporary name and resolve any ambiguity before using the module.
2. For batch entry use `friendly name,serial,original slot` with one item per line. Only the first field is mandatory. Use single entry for serials containing commas. A pack job can fill numbered labels for the selected size. Check the verified orientation before saving. Search first when reusing stock. Use **Link here** to reuse an existing record.
3. Keep the module ID, QR serial, friendly name, source and current slot separate. A scanner fills the serial field. Check it before you save.
4. Check the condition of the module. Use **Hold** to record a specific problem. Record the actual finding and recheck on the same module.
5. For a reviewed RC3563 screen, use the same four-wire contact locations and range on comparable modules. Record stable DC V and AC resistance in **milliohms**. Record the actual temperature, measurement time and group. Define the group by meter, range, preparation, rest, temperature band and contact method. Retry an unstable contact only under the procedure. Preserve the first observation.
6. Open **Screen** from stock or **Record screen** from Today. Press Enter after voltage, resistance or temperature to move to the next field. Select a concern to record a hold with notes. **Save record** stays with this module. Use **Save and screen next** to walk the batch. Compare the group median and individual deviations. Recheck outliers and review individual evidence before **Record decision**. **Decide** opens the same review from the stock list. Use candidate, retest, spare or reject and explain why. A candidate is available for planning only. New decisions keep the comparison at that time. A later screen or change in group membership can change the live median. **At decision** shows the earlier comparison. A difference from the median does not establish a grade.

## 4. Work without the unfinished pulse fixture

- **Fast.** Leave load response blank. Use consistent RC3563 comparisons, known prior behaviour if available and existing vehicle evidence. The app cannot infer power capability or avoid the risk of a weak module under acceleration.
- **Additional evidence using equipment already available.** A supervised F6 internal discharge under a reviewed procedure gives delivered mAh and a low-rate observation. Compare only like-for-like preparation, observed current, temperature, time and endpoint. Do not equate this with a traction-current pulse. A small observed current may make this a multi-session choice.
- **Full.** Use a documented result from a competent test provider or a suitably rated, protected and validated constant-current load setup under its own procedure. Record load identity, preparation, rest, measured A, exact sampling duration, temperature, pre-load V and loaded V. If unavailable, leave the step pending or explicitly choose Fast. Never infer current from the wattage on a lamp. No DIY load circuit is needed for the app.

## 5. Record an F6 session

Use **F6 bench → Save bench method**. In **Guide repeated cycles**, select the phase order and count from the method. Enter both review times in minutes if a common review window applies after every phase. Leave the sequence manual for other methods. Record your workshop test, a specific community procedure or the relevant manual. Use **Reuse method** to copy that revision into a different job. See [instrument reference](EVIDENCE.md). The software can store the method and prompt for a record. It cannot validate its electrical safety.

1. Record the F6 units and firmware, channel permissions, supply and input limits, cell count and chemistry, phase order, charge and discharge settings, termination method and units, protective limits by phase, rest windows, restraint, cooling, supervision, stop rules and comparison criteria. Keep protections enabled. Do not make a live method from a historical example.
2. Confirm the ID and actual channel. Use **Log F6 start** only after the actual start is observed. Enter cycle number, set and observed A independently, displayed settings and time. A guided sequence keeps its initial revision until completion or cancellation. The next record proposes the expected phase and cycle. Check the display before copying any settings. Each method revision is frozen for the run. The eight cards are locations, not a claim that eight outputs are electrically independent.
3. Check the physical display. Enter actual end time, direction-specific mAh, V, current, temperature, display message and reason. Baseline remaining charge, charge input and a controlled discharge answer different questions. Mark comparable only after the reviewed preparation and valid endpoint. A partial, timeout, protection stop or unexplained discrepancy needs review. Keep every attempt.
4. Record cooling or rebound due time from the true end. Confirm the physical channel is vacant and enter the new location. Reloading the active module tab returns to the pending work. On **Next**, choose **Record reading** for a due shelf check. The reminder uses Sydney time. The form keeps the device time when you opened it. For a reading taken now, choose **Use current time**. For a past observation, enter the actual local time. Check the timing message before confirming. A late entry records a hold. Keep the reading and use **Record recheck** after reviewing the issue. A resolved module hold requires a fresh screen. Record or cancel a pending check before resolving a module hold. After an interruption, check the hardware and reconcile the last reported state before proceeding. Do not infer completion from the clock.
5. For charged-rest retention, use a stabilised baseline after a documented preparation. Record the later voltage, actual elapsed time, temperature and any disturbance. Do not use post-discharge rebound as retention. Cancel a compromised series with a reason. Never convert voltage drift into lost mAh.

## 6. Plan and verify

Open **Pack → Set slot direction**. For a vehicle with a different monitored order, enter the diagram reference and list each physical slot once under **Custom monitored block map**. Each successive pair represents one ECU block. Put any unpaired slot last. Select compatible, individually reviewed candidates. **Today** counts the largest group with matching methods. **Pack** shows what differs. Fast requires a matching AC method and group. Full also checks discharge, retention and load groups, measured load current and duration. Confirm the underlying conditions before grouping results. For an exact fit, choose **Use all**. With extra candidates, choose **Select all** and remove the surplus. The operator chooses which modules to keep. Use @ followed by the module ID if friendly names repeat, for example @m7. If short, identify what is missing or source more stock. Review the weakest member of each pair, gap in comparable discharge capacity, paired AC resistance, rested voltage difference and comparable sag. Do not pair an unacceptable module with a strong one to conceal it. Edit the initial order or use **Suggest pairs** on a complete selection. Fast pairs nearby rested voltages. Full pairs nearby delivered capacities. Review the proposed changes and the actual pair measurements. Enter the physical order separately.

For a repair, open **Review order → Replace modules in recorded slots**. Keep the unchanged candidates and select a linked donor for each replacement. Choose **Use these positions** and check the proposed order. The live slots stay unchanged until you save the actual build.

Use the confirmed slot direction and ECU map. Open **Record actual order → Scan serials in physical order**. Check the slot number, scan the module, verify the serial and choose **Add serial**. A keyboard scanner can send Enter. If interrupted, reopen the form in this tab and restore the draft. Check earlier entries under **Enter actual slots individually**. You can also paste a complete independent build sheet. Check each slot, label, ID and serial in the preview. Correct missing or duplicate positions against the physical record. **Compare pairs** identifies positions that differ from a repair or build plan. Verify them against the physical record and review any plan changes before saving. Log the final preparation method and actual verification readings. Equal open-circuit V or equal input mAh alone cannot prove matched state of charge.

At **Checks**, review the build revision and source. If **Review module** appears, open the affected slot and review its history before proceeding. Use **Use review reference** only if the same document applies. A restored draft keeps text for that layout. Recheck every box. Saving a revised layout opens a fresh verification form.

Record the actual procedure and reviewer, assembly and torque verification against the applicable reference, polarity, restraint, connections, sense harness, corrosion, battery ECU, sensors, venting, fan, ducts, interlocks, covers, pack-level insulation evidence and outstanding work. Do not derive pack isolation from individual readings. No release is implied by a completed form.

After qualified commissioning, record conditions, returning DTCs, any comparable block data, temperatures, cooling observations, odometer or follow-up date in the outcome. Reopen concerns. If the fault block is confirmed, enter it on the vehicle record. This opens a hold. Review both histories under **Checks**. The pair comes from the current build revision at the time of recording. A stale or missing build leaves the pair unknown. Save the printable report and an independent **SQLite backup**.
