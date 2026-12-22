# Current work

**Next check — first use on a physical phone.** Open **/practice** on a private HTTPS route. Use **Try a missed check** and **Try slot verification** with **/practice/sheet** on the desktop. Preserve the running workshop.

## Bench references

Open **References** from the header to keep the workshop open in its original tab. The local page covers NHW20 busbar torque, nominal ratings, F6 limits, a historical cycle example and screening decisions. Source links require internet access. The community figures remain examples because the sources provide no universal grading bands for used modules. Check the applicable vehicle manual, charger firmware and workshop method before applying settings.

The reference page opens in its own tab. Physical phone and instrument checks remain open.

## Current scope

- The shelf supports independent single or batch intake, fast and full paths, screens, comparisons, decisions, two F6 units and due observations. No pack, job or qualification declaration is required for shelf testing.
- Each module has one ID, serial if available, friendly name, readings and event history. Each job links its modules. The old module.job field remains for compatibility with the original identity index. Use members(), linked() and the global pack slots for current relationships.
- A pack has 20, 21, 28, 30, 32, 34, 38 or 40 positions. The paired display does not establish a vehicle profile. A 21-slot pack shows one unpaired slot. Confirm the real ECU map before adding other grouping rules.
- One module or pack may have many jobs. Deletion is reversible. Moves, corrections and new faults invalidate dependent decisions. Old maps are historical. A move records a physical change. A link records job membership.
- The instrument guide and [workshop library](reference/README.md) keep measured behaviour, equipment specifications and proposed methods distinct. A test can cite PriusChat, a workshop test, a manual or combined sources. Active settings stay with each run.
- Jobs on older databases keep their IDs and records. The inventory projection runs on read and is written with the next submitted event. See [operations](RUN.md) for backups and rollback.

## Rehearsal results

- Node 24 passed 38 tests. Coverage includes the previous snapshot format, 33 identities, duplicate rejection, method boundaries, interrupted attempts, locked slots, a custom block map, simultaneous channels, corrections, audit events and populated backup recovery.
- Chromium and WebKit each passed all five scripts at 360 and 1366 CSS pixels. The narrower run used mobile viewport handling, touch and a device scale factor of two. An empty workshop supports direct single intake, batch entry, a three-module Fast pass, a fourth module on hold, decision review and interrupted intake recovery. The camera test supplies synthetic frames until the app stops the stream. The Full run recorded two simulated cycles on B3, review windows, a 200 mAh gain, retention, load and an individual decision.
- At 360 × 640 and 1366 × 860 the Fast exercise used touch controls and keyboard navigation. Both save actions stayed in the viewport. Selecting a concern required notes and removed the next-module action. Today opened the correct label and included job holds in its total. The review form showed the new serial with a blank decision and reason. The phone check used Chromium touch emulation without a physical on-screen keyboard.
- Both widths kept three pasted batches from the same source separate. Direct registration opened the first new label. Only the explicit next-screen action carried the comparison group. Reload cleared it. A lost reply followed by another registration and a retry returned to stock with one copy of each label. Older registrations keep their original records and require manual label selection.
- Chromium resumed the active module after reload during a phase, after its end and during review. A second tab recorded the observation. The original tab kept the old draft out of the next phase. Both widths showed early, within-window and late timing against the entered observation time. The server preserved a held observation through a rejected attempt to resolve the hold.
- Chromium’s simulated clock crossed both review boundaries at 360 and 1366 pixels. The open form kept the observation time and voltage separate from the current reminder. A simulated return to Stock preserved filter text and focus. An observation one second late produced a hold that survived reload. A recorded recheck kept the historical timestamp and required a fresh screen.
- Chromium and WebKit blocked a skipped local time. The two Sydney 02:15 readings on 6 April 2025 were stored one hour apart. The first occurrence was early for the second observation. Choosing the second cleared the timing confirmation and matched the deadline. A separate SQLite restart test filled eight channels, rejected a ninth and a duplicate, released A1, reused it and reopened the service. The original shelf reading stayed due. The HTTP check rejected a timestamp without an offset and kept the replacement run intact.
- An existing 21-slot repair used linked donors, pair suggestions, an independent map, replacements in block 4 and the unpaired position, and a report. The initial map used synthetic API submissions. Two donor selections preserved the other 19 positions. The independent entry test caught a swap at slots 8 and 21, rejected an unknown serial and a duplicate, read one synthetic camera QR and resumed at slot 9 after reload. The remaining serials used keyboard input. A separate browser exercise covered a 28-slot build sheet, verification and a recurring fault.
- The assembled-pack rehearsal at both widths identified a held slot before verification. The HTTP test rejected checks against a held module while retaining a fault. The browser restored same-layout notes with all checks cleared. After swapping two positions and saving a new revision it offered neither prior verification text nor prior vehicle observations. Paste validation identified a duplicate by both positions and pointed to a blank slot.
- A fault job kept the original block 4 IDs through a substitution and showed the replacement separately. Chromium traced a returning block 14 fault on a 28-slot build at both widths. The HTTP tests covered reversed block order, a stale layout and an unplaced build sheet entry across job linking, deletion and a physical move.
- The pack count uses the largest comparable candidate group. The 28-slot HTTP exercise showed 27 matching screens and a single different AC frequency. Chromium showed 20 matching candidates for 21 slots, linked one matching donor and saved an explicitly selected group without moving live slots. A separate 23-candidate exercise used Select all and removed two.
- New decision events keep the path, readings, omissions and same-group comparison at the time of the decision. Chromium showed the saved three-module comparison after the live group shrank to two. Switching to Full flagged the missing evidence. Older decisions keep their original history without reconstructed medians.
- The touch-browser practice exercise recorded a module decision and a pack fault, reset the practice database and recovered the separate workshop draft. HTTP tests rejected stale practice sessions and cross-workspace writes. The same private host, origin and access key checks applied to both workspaces.
- The two optional exercises start only in empty Practice. Both touch widths resumed the fictional phase, logged a missed check and recorded a recheck. Chromium decoded all 20 Trial A QR codes and entered the first via QR photo. A wrong order identified slots 3 and 18. Correcting the order left separate verification open. The sheet printed to a one-page A4 PDF in Chromium. Physical print and camera use remain untested.
- Isolated Compose in WSL passed recreation and clean restore. The same fictional serial existed independently in both spaces. Recreation cleared practice and kept the workshop snapshot. The normal service was already healthy. No operator volume was used for the rehearsal. These additions use the existing SQLite schema.
- Existing repair jobs lack a snapshot of the opening slots. A source label match is only a lead. Build sheet registrations without a recorded placement or move are listed separately from loose stock, including old records.
- A physical phone and a first-time operator remain untested. The running service had no configured private hostname during this check. Observe intake, the return from a saved phase, actual slot confirmation and recovery from a missed check before claiming physical acceptance.

## Known limits

- The app records operator observations. It does not control equipment, verify a procedure, calculate a universal grade or authorise installation.
- Fast explicitly permits omitted tests. Full requires comparable evidence. An optional sequence checks manual observations against a frozen method. Equipment operation stays manual. Open views update local reminders at window boundaries and on return to the tab. Use Refresh for another device’s changes. Background notifications and equipment supervision are outside the app.
- A saved event persists in SQLite. Dialog and new-job drafts stay in the tab. Restore them explicitly and check the current record. The unit tests use synthetic records. Physical phone scanning, the exact F6 firmware and vehicle-specific procedures need local verification.
- The service is for one operator. The full workshop snapshot is loaded and committed as one transaction. Split very large paste submissions if they exceed the 2 MB request limit.
- Support for phone and desktop screens, Chromium and WebKit, isolated Docker, storage recovery and the latest test scope is in [the runbook](RUN.md).

## Rehearsal matrix

| Exercise | Expected result |
| --- | --- |
| Fresh start, 28 originals and five donors | No initial jobs. 33 identities, 28 target positions, 14 blocks. Original 08 is distinct from D08. Preserve QR leading zeros. Reject a duplicate globally. |
| Fault with no confirmed block | Record symptoms and diagnostic evidence. Do not select a replacement from the code alone. A safety concern blocks progression and leaves notes available. |
| Fast pass on phone | Enter readings for three labels with Save and screen next. No carried numeric result. Defect places item on hold. Skipped load, discharge or retention is visibly unknown on the review and report. |
| Full route | Discharge from unknown state stays baseline. Comparable completed discharges of 4850 and 5050 mAh show a 200 mAh gain for the same method. Charge input never wins. A timeout on the last attempt requires review. |
| Channel contention and restart | Eight occupied slots, reject the ninth and duplicate ID. Finish, release to shelf and reuse a slot. Old shelf reading remains due after restart, even across daylight saving. |
| Plan and substitution | 27 candidates leave one shortage. Select 28 with matching methods, inspect 14 pairs, save actual positions independently. Correct evidence for a deployed member. Preserve the old record and invalidate dependent reviews. |
| Already built | Enter the actual build from its sheet. No loose-module charging prompt. Record missing build evidence, isolation outcome and cooling checks. Log a recurring fault after review. |
| Data safety | Reject stale or partial writes. Repeat a submit safely. Backup a populated synthetic database, restore into an empty destination and compare identities, events, holds, runs and maps. |

## Scope of the additional tools

- A method can specify phase order, repeat count and one review window after each phase. The first discharge of a discharge-first pair is a baseline. Interrupted or suspect work needs review. Channel history shows starts, ends and releases.
- Pair suggestions use only the operator selection. They preserve locks and any unpaired slot. Fast orders by rested voltage, Full by comparable discharge capacity. Review gaps, AC resistance and sag before approving the draft.
- External four-wire AC results require their own method, reference, frequency and instrument when using the alternative meter option. The operator supplies any custom vehicle block diagram. No new factory profile is assumed from a slot count.
- Records exports include an ordered JSON log of the submitted events. SQLite remains the recovery format. The separate pulse tester remains independent.
