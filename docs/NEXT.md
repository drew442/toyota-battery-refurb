# Current work

**Start with a bench rehearsal on your phone.** The global inventory and main workflows are implemented. Preserve an existing deployment. Use synthetic data for tests.

## Bench references

Open **References** from the header to keep the workshop open in its original tab. The local page covers NHW20 busbar torque, nominal ratings, F6 limits, a historical cycle example and screening decisions. Source links require internet access. The community figures remain examples because the sources provide no universal grading bands for used modules. Check the applicable vehicle manual, charger firmware and workshop method before applying settings.

Verified with 24 Node 24 tests, Chromium at 360 and 1366 CSS pixels and isolated Compose restart and restore. Physical phone and instrument checks remain open.

## Current scope

- The shelf supports independent single or batch intake, fast and full paths, screens, comparisons, decisions, two F6 units and due observations. No pack, job or qualification declaration is required for shelf testing.
- Each module has one ID, serial if available, friendly name, readings and event history. Each job links its modules. The old module.job field remains for compatibility with the original identity index. Use members(), linked() and the global pack slots for current relationships.
- A pack has 20, 21, 28, 30, 32, 34, 38 or 40 positions. The paired display does not establish a vehicle profile. A 21-slot pack shows one unpaired slot. Confirm the real ECU map before adding other grouping rules.
- One module or pack may have many jobs. Deletion is reversible. Moves, corrections and new faults invalidate dependent decisions. Old maps are historical. A move records a physical change. A link records job membership.
- The instrument guide and [workshop library](reference/README.md) keep measured behaviour, equipment specifications and proposed methods distinct. A test can cite PriusChat, a workshop test, a manual or combined sources. Active settings stay with each run.
- Jobs on older databases keep their IDs and records. The inventory projection runs on read and is written with the next submitted event. See [operations](RUN.md) for backups and rollback.

## Next milestone for the CLI

1. Review the current checkout and run the isolated checks. Use [the walkthrough](WORKFLOW.md). Preserve operator data. Leave the running workshop alone if it is in use.
2. Rehearse the short route from an empty shelf. Register stock by QR and by paste. Test one module and review its finding, evidence and next action. Check the same ID from a slot and a second job. Check deletion, restoration and the previous database format.
3. Rehearse an existing repair and a build with a non-default slot count. Review actual positions, replacement history, the changed blocks and the report. Check the two F6 units, storage recovery and stale submissions. Fix concrete failures in scope.
4. Test a physical phone over the private HTTPS route when available. The automated browser uses a generated QR and a simulated video stream. Record actual hardware or operator testing separately. Keep the camera opt-in. Observe where an operator hesitates and reduce repeat entry.
5. Update these notes with what was tested and any unresolved findings. Do not create a second stack or replace a working deployment to demonstrate a test.

## Known limits

- The app records operator observations. It does not control equipment, verify a procedure, calculate a universal grade or authorise installation.
- Fast explicitly permits omitted tests. Full requires comparable evidence. The app tracks phase attempts and method snapshots. It does not execute a cycle sequence. Use Refresh to recalculate reminders.
- A saved event persists in SQLite. Draft recovery is tab-local for dialogs. The new-job page has no draft recovery. The unit tests use synthetic records. Physical phone scanning, the exact F6 firmware and vehicle-specific procedures need local verification.
- The service is for one operator. The full workshop snapshot is loaded and committed as one transaction. Split very large paste submissions if they exceed the 2 MB request limit.
- Support for phone and desktop screens, real Chromium, isolated Docker, storage recovery and the latest test scope is in [the runbook](RUN.md).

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

Implement structured bench protocols with frozen settings, review windows, validated event order, repeat attempts and per-channel history. Then add opt-in matching suggestions, qualified alternative measurement methods, vehicle-specific block maps and richer audit exports. Treat the separate pulse tester as an independent project. Keep this app manual even when that device becomes available.
