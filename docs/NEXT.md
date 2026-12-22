# Current work

## Baseline

This is a runnable seed. It deliberately starts empty. `app/domain.mjs` validates actions. `app/store.mjs` commits an event, the materialised workshop and uniqueness indexes in one SQLite transaction. `app/server.mjs` serves the JSON API and an explicit asset list. `app/ui.mjs` renders the operator workflow. `scripts/store.mjs` handles backups. The starter targets a single operator with occasional stale tabs, not concurrent technicians.

The first delivery priority is fast, repeatable **evidence capture and planning**. A complete refurbishment or successful return to service cannot be promised in hours. Run the short path while keeping unconfirmed steps visible. An assembled job can document an existing build and its limitations without re-entering all bench runs.

### What already works

- Three intake routes, operator-selected paths, fault details and 14-value block snapshots, holds, incident notes and service review.
- Single or batch registration, global serial collision checks, a local QR photo helper when supported, keyboard input, exact identity lookup, history, transfer of free modules, screen-and-next, group medians and individual decisions.
- Eight manually occupied channels across jobs, recorded profile revisions, conditional discharge credit, manual release, late checks, interruptions, retention and external load evidence.
- Manual order with a pair preview and 28-unique-ID rule, independent physical order, layout revisions, invalidation, assembly record, vehicle outcome, printable report, backup, restore and exports.

### Limitations to preserve visibly

- The UI records independently supplied procedures and operator judgement. Text fields cannot validate the electrical method, guard hardware, authenticate professional qualifications or guarantee comparable conditions.
- This version can record phase attempts. It does not execute an ordered multi-cycle protocol or calculate a universal health grade. It does not infer a discharged capacity from old records. A new discharge invalidates the previous active figure. Earlier attempts remain in history.
- Timers are recalculated when a view loads. Use Refresh after an interruption. There are no push notifications or autonomous safety actions. Only confirmed saves persist. Device-local inputs are displayed as Sydney time after saving.
- QR photos require a browser with native QR detection. Type, paste or use a keyboard scanner elsewhere. No direct camera stream, charger, serial, OBD, Bluetooth or relay integration.
- The supported target geometry is NHW20. Donor identity is unrestricted, compatibility is reviewed. Additional packs require their own confirmed profile. As-built slots are retained until a verified replacement map. A full physical teardown and release workflow is still needed.
- SQLite contains the full record. JSON is a readable snapshot. CSV is an event extract. They are not restore formats. The application has no multi-user access model.

## Local milestone status

- Loose stock can be registered before the service review. Screening still requires a qualified scope review. Planning and actual mapping require a confirmed physical direction. A fault starts with diagnostic evidence, and an assembled pack starts with its service reference and build sheet.
- Dialog drafts are recoverable in the same browser tab. On conflict, close, refresh, reopen the same record and restore the fields. Recheck the current record and re-enter confirmations before saving. Drafts are browser-local and do not create workshop events.
- Fast review shows the group range, median, individual deviations and exclusions alongside the individual disposition. Mark an outlier for retest to put it in the Today queue, then repeat from the module record. The external RC3563 form captures the report, actual observation time, instrument, method, status and uncertainty. Only explicitly reviewed comparable readings populate the current screen.
- Actual order can be entered by slot or pasted from a build sheet using labels or serials. The plan preserves locked positions unless the reviewer explicitly approves a change. The revised map retains prior revisions and identifies changed blocks. Substitution requires a confirmed location for the removed stock and fresh pack verification. The report includes the latest vehicle evidence and its fitted revision.
- Tested on WSL2 with Node 24, isolated Compose and real Chromium at 360 and 1366 CSS pixels. The browser rehearsal covers stock, stale submission recovery, a fault hold, actual order by serial, independent verification, a returning fault, report and backup download. The Node suite also verifies clean restore with an occupied channel, due reading, hold and fitted map. The existing loopback deployment at port 8787 was healthy and was left in place. There is no database migration.
- Still open for this milestone: an observed novice session and physical phone access. Forms on the job creation page do not have dialog draft recovery. Qualified equipment settings and actual pack checks still depend on the applicable procedures. No hardware or real workshop data was used for the rehearsal.

## First milestone for the local CLI

Work in this order. Do not wait on the custom load tester or a complete technical library to improve software.

1. **Prove the local environment.** Review the current tests. Use the isolated Docker rehearsal and an empty workshop, confirm persistence, local phone access if configured, and backup recovery. Do not write test data into the workshop volume.
2. **Reduce first-use friction.** Watch a novice move from all three starting points. Make the first unresolved prerequisite the primary action. Separate office intake from technical work. Allow unknown pack orientation during loose stock intake, require confirmed layout at planning. Explain terms inline. Make an interrupted form recoverable without creating a result. Support reconnect and conflict recovery without silently replaying a stale submission.
3. **Finish the fast review.** On a comparable set, expose the individual readings, signed deviations, missing observations, min/max and median, reasons for exclusions and retest actions. Add a guided second pass for outliers and a direct next decision. No silent auto-pass. Support existing traceable, comparable external data through a new explicit method and evidence screen. Keep the entered source, actual time, instrument, status and uncertainty.
4. **Verify the physical map.** Make slot-by-slot label or serial confirmation easy on a phone. Show the confirmed reference end, block number and two actual IDs. Support swaps, substitutions and a controlled return of removed modules to inventory. Preserve the prior installed revision. Flag affected blocks and require re-review. Compare pair gaps and sums only within matching groups. Preserve a technician's locks and require approval before changing a draft.
5. **Prove closeout.** A new safety concern must still be recordable when an ordinary step is blocked. Save the independent pack verification and post-work evidence. A returning fault reopens the job and identifies the actual fitted revision. Print evidence, omissions and follow-up. Run the tests, document limitations and leave the application ready to open.

Stop expanding the first milestone once the exercises below work with synthetic data and the local launch command succeeds, or a specific external dependency is documented. Keep long-term work separate.

## Rehearsal matrix

| Exercise | Expected result |
| --- | --- |
| Fresh start, 28 originals and five donors | No initial jobs. 33 identities, 28 target positions, 14 blocks. Original 08 is distinct from D08. Preserve QR leading zeros. Reject a duplicate globally. |
| Fault with no confirmed block | Record symptoms and diagnostic evidence. Do not select a replacement from the code alone. A safety concern blocks progression and leaves notes available. |
| Fast pass on phone | Enter readings for three labels with Save and screen next. No carried numeric result. Defect places item on hold. Skipped load, discharge or retention is visibly unknown on the review and report. |
| Full route | Discharge from unknown state stays baseline. Comparable completed discharges of 4850 and 5050 mAh show a 200 mAh gain when trend support is added. Charge input never wins. A timeout on the last attempt requires review. |
| Channel contention and restart | Eight occupied slots, reject the ninth and duplicate ID. Finish, release to shelf and reuse a slot. Old shelf reading remains due after restart, even across daylight saving. |
| Plan and substitution | 27 candidates leave one shortage. Select 28 with matching methods, inspect 14 pairs, save actual positions independently. Correct evidence for a deployed member. Preserve the old record and invalidate dependent reviews. |
| Already built | Enter the actual build from its sheet. No loose-module charging prompt. Record missing build evidence, isolation outcome and cooling checks. Log a recurring fault after review. |
| Data safety | Reject stale or partial writes. Repeat a submit safely. Backup a populated synthetic database, restore into an empty destination and compare identities, events, holds, runs and maps. |

## After the first milestone

Implement structured bench protocols with frozen settings, review windows, validated event order, repeat attempts and per-channel history. Then add opt-in matching suggestions, qualified alternative measurement methods, further verified Toyota NiMH geometries and richer audit exports. Treat the separate pulse tester as an independent project. Keep this app manual even when that device becomes available.
