# Measurement and matching notes

> Historical reference · 22 December 2026. These extracts preserve earlier workshop discussions and proposed features. Use [the current workflow](../WORKFLOW.md) for software behaviour. Values below describe different methods. Do not combine them or load them as presets.

## Battery structure and domain language

For the Gen II / NHW20 Prius:
- 28 modules in series; each is six 1.2 V nominal NiMH cells, giving 7.2 V nominal and originally rated 6.5 Ah (6500 mAh).

- The battery ECU observes 14 blocks, each comprising two modules in series. It cannot identify the individual bad member from block voltage alone.
- Use **cell**, **module**, **block**, **pack** distinctly. Sellers often call a 7.2 V module a 'cell'.
- Do not sum the two Ah capacities in a series block. Its usable capacity is constrained by the weaker module. The whole pack is likewise constrained by the weakest participating module.
- Series voltage and series resistance add; voltage sag, capacity and self-discharge are distinct properties.
- The Gen II community source describes block numbering from the end opposite the battery ECU; confirm against the vehicle-specific repair manual and operator's physical orientation. Do not use an ambiguous left/right or driver/passenger side as the primary key; Australian vehicles are right-hand drive.

Support configurable pack templates for future compatible NiMH models: module count, cells/module, block grouping, orientation, numbering origin, OE part family, dimensions/terminal geometry and approved compatibility. Never infer Camry donor compatibility from 7.2 V alone. Do not mix NiMH and lithium workflows.

## What was learned from actual work

### Equipment and throughput

- Two HOTA F6s, four channels each: represent as F6-A/CH1–4 and F6-B/CH1–4, eight potential slots. This is scheduling capacity, **not** permission to operate all eight simultaneously.
- The D-500C has two independently rated outputs as reported by the operator: 12 V × 20 A = 240 W and 24 V × 10 A = 240 W; their stated '500 W' total corresponds to 480 W arithmetic. Do not treat this as a single 480 W rail.
- The operator considered one charger per output versus both on 24 V with a nominal 110 W input limit each. No final verified allocation is known. 24 V reduces input current for the same power relative to 12 V, but actual conversion losses and heat depend on hardware. Record the chosen supply/rail assignment, input budget and manual confirmation, not a universal wiring instruction.
- Current limiting, connector/cable ratings, channel isolation, common-ground topology, firmware power-limit semantics, cooling and input limits need verification before an allocation is marked approved. Never assume electrically isolated charger channels/rails or assume the PSU can absorb regenerative discharge energy.
- The observed discharge rate in this setup is **0.5 A**, not the 1.5 A historically planned in the workbook. Store both set and actual current. Actual throughput is discharge-limited.
- At a sustained 0.5 A, 5 Ah takes about 10 hours, 6.5 Ah about 13 hours, excluding charge, cooldown and handling. For 28 modules × 3 completed discharges, eight effective channels and an assumed 5 Ah each, ideal aggregate discharge-only time is 105 hours (840 channel-hours ÷ 8). This is a planning estimate, not a completion promise. Actual channel allocation, safe attended operation, capacities, charge and rest times will increase elapsed time.
- Timer limits, charge acceptance, thermal issues and premature termination need their own fields. A timer expiry is not a successful capacity test. Do not silently increase current or extend safety limits to improve throughput.

### Measurements are not interchangeable

- The initial discharge of a module taken from a car shows remaining charge at that point, **not necessarily its full available capacity**.
- Use actual discharge mAh after a documented full charge and standardised rest, with the same approved discharge profile, as the primary comparable capacity result. Charging input mAh includes inefficiency and must not be treated as discharge capacity.
- Use the most recent valid comparable discharge result (usually cycle 2 or 3) for selection; also show best and previous comparable results, rather than cherry-picking a peak. Flag unexpected results above nominal capacity, low endpoint voltages, inconsistent readings and missing metadata for review, not automatic deletion.
- The PDF reports that early cycles may improve capacity, with diminishing returns after about three. Repeated cycling is not guaranteed to recover a deteriorated battery. Voltage alone cannot determine health or precise state of charge on a flat NiMH discharge curve.
- Use both resistance or controlled load response and capacity, plus retention/self-discharge and insulation. A large capacity reading can coexist with high IR, severe voltage sag or poor retention.

### Insulation leakage / chassis isolation is a separate quality axis

Data model: target (terminal, isolated module, assembled pack or other exact point), reference ground/fixture, side/polarity if known, test voltage, reading MΩ (or over-range/under-range, with instrument limit), duration, instrument, temperature/humidity if recorded, test configuration, isolation state, approved method/source revision, date/operator. Capture before/after approved surface inspection/remediation and repeat under comparable conditions. Show both terminal values and minimum for comparison; never average away the lower reading. Pack-level isolation is a separate required record for the approved release procedure; not the average of individual results. Distinguish insulation resistance (MΩ) from internal resistance (mΩ).

## Versioned refurbishment protocol

Make profiles data-driven, separately approved and frozen for each logged run. The goal is comparability and reproducibility, not a hardcoded electrical recipe.

Historic workbook suggested these settings (reference/import only, NOT approved operating defaults):

| Field | Historical setting | MVP handling |
|---|---|---|
| Chemistry | NiMH, six cells, 7.2 V nominal | Pack template and explicit confirmation |
| Charge current | 3.0 A | Proposed setting; actual and completion reason recorded |
| Discharge current | 1.5 A if available | Actual observed 0.5 A; compare only equivalent methods |
| Total discharge endpoint | 6.0 V | Historical workbook value; requires approval for specific module/test method; don't interpret CSV V as this |
| Maximum input charge | 8500–9000 mAh | Historical and not demonstrated safe; leave disabled/unapproved |
| Charge safety timer | 240 minutes | Historical; verify equipment phase-specific behavior |
| Trickle | Off | Record actual |
| Rest after charge | 30–60 minutes | Historical controlled rest; configurable protocol |
| Number of cycles | Three planned | Review progress and safety before each additional cycle |
| Post-discharge readings | 1h, 24h, optional 72h | Label rebound/retention separately; standardise SOC and timing |

The PDF also discusses lower absolute current and other termination/capacity settings, but does not establish a single validated recipe. The CSV uses differing delta-V and current settings; do not merge them as if all results came from the same method. Store limit units, delta-V basis, mode, temperature limit, actual termination reason (normal endpoint, peak, time limit, capacity limit, thermal protection, operator stop, fault, unknown), actual charge/discharge current, duration, measured temperature and sampling conditions. Do not invent missing waveform data.

An approved profile should define starting state, allowed phases, rest and measurement windows, capacity test method, final load/IR method, retention test method and review criteria, supported equipment/compatibility and safety requirements. There is no approved operational seed profile in this handover. Allow historical import and test workflow simulation without approval, but block generation of live electrical operating instructions until a profile is approved.

## Application screens and usability

### A. Workshop dashboard (default)

Answer 'what do I do now?' at a glance:
- Counts for modules received, awaiting test, active, checks due, held/rejected, eligible, required for current pack, and capacity shortfall.
- Priority action queue: safety holds/interrupted state, due measurements, results awaiting entry, resource-ready queued jobs, planning review. Each action shows module label, location, next step, due time, why, required inputs and blocking prerequisite.
- Two charger cards, four large slots per charger. Each slot shows module, phase, cycle/attempt, set vs reported current, start/expected end, manual status and action (enter results, mark interruption, confirm next phase). Label estimates clearly; prevent false telemetry appearance.
- A clamp/pack grid showing position + module ID + status, independent of block layout. Accessible colour plus text/icons, not colour alone. Click into module detail.
- Alerts remain visible until resolved. No alarm implies safety. Use tablet-friendly controls, no gratuitous charts.

### B. Module inventory / module detail

Search/filter by label, source, batch, location, status, capacity band and missing tests. Module detail shows raw chronological test history, compared capacity points and current status/reason, current and original location, notes, safety holds and 'next action'. Make the most common data entry a compact form with unit labels and large fields. Use keyboard-friendly order and 'save and next' for repetitive manual entry; preserve values only where intentionally reused from an approved profile. Highlight any changed module/channel.

Capacity chart: X = actual test cycle/date; Y = discharged Ah; gaps for missing/unusable values, separate charge mAh and different methods, show initial remaining charge distinctly. IR and retention charts only when measurements comparable. List raw values under charts. No inferred percentage health from one metric.

### C. Pack builder

Draft candidates, sortable quality metrics, visual physical layout numbered by confirmed orientation, block 1–14 grouping, rejected/not-selected reasons, spare shortfall, warnings on duplicate module, orientation mismatch, unresolved hold or missing measurements. Drag/drop or simple swap/select; keyboard alternatives. Recalculate metrics immediately. Save draft/approved/as-built snapshots separately. Drafting can use historical values marked provisional; approval cannot.

### D. Protocols, equipment & imports

Manage protocol versions and approvals, equipment/instrument metadata and configurations, test methods, source references, import previews, export/backup and restore. Protect approved versions from silent edits. Show old versus new settings; a profile update does not rewrite history or automatically apply to an active run.

## Selection, matching and calculations

Historical workbook triage targets (not Toyota limits or approved pass criteria): preferred measured discharge ≥5.0 Ah; 4–5 Ah marginal; below 4 Ah weak; IR ≤10 mΩ preferred, 10–12 mΩ watch, >12 mΩ concern. The community PDF mentions approximately 0.2 Ah capacity matching, 0.05 V terminal spread, similar resistance (~10% spread), and low retention loss. The PDF also cites working lower-capacity matched packs and different resistance ranges; do not pretend all these are universally commensurate. Implement thresholds as versioned, method-specific **review criteria**; mark missing values unknown, not pass. Final installation acceptance depends on the model-specific validated criteria and actual measurements; allow documented non-safety judgement while preventing waived mandatory safety gates.

- Capacity Ah = discharge mAh / 1000. For constant actual current I, estimated hours = remaining Ah / I; no ETA if current unknown/zero or initial remaining capacity unknown.
- Compare capacity changes only after matching conditions/protocol, starting state and termination validity. Label incomparable results; no fake precision. Compare latest valid against previous valid and retain best separate.
- For approved controlled load methods, voltage drop = pre-load V − V under specified load at specified time. Estimated DC resistance (mΩ) = 1000 × ΔV / ΔI; when using zero-to-load current, ΔI is the applied current. Record current, timing, SOC, temperature and method. An AC-IR meter value is not directly interchangeable with DC sag or ECU block resistance.
- Retention: track elapsed hours and voltage difference using readings after comparable stabilisation from a controlled SOC. Voltage drop is a screening signal; a standardised retained discharge capacity test is stronger evidence. Never turn voltage drop directly into lost Ah.
- Block metrics: limiting capacity = min(A,B), capacity mismatch = abs(A−B), total IR = IR(A)+IR(B) when methods are comparable, total load sag = sag(A)+sag(B) at equivalent test condition. Pack usable capacity proxy = minimum eligible module capacity, not total.
- Plan strategy: filter out holds, incompatible or unverified modules first; find a narrow capacity band with sufficient count and good retention/IR/load behavior. Avoid hiding bad modules behind high-capacity partners. Optimise remaining pairing for small variation in block total IR and measured sag along with capacity compatibility, then let operator review placement/thermal conditions. Report capacity ranges, spread of block totals, weakest candidate, exclusions and trade-offs. Do not claim exact global optimum in MVP; deterministic heuristic with stable tie-breaker and manual swap is enough.
- Never auto-fill a 28-module requirement with lower-quality units just to complete a pack. If only 26 pass the approved criteria, show two short and list suitable spares needing review.
- Avoid using open-circuit voltage as a precise SOC conversion. Final SOC matching is a record of the approved preparation method, not a guessed voltage-to-percent formula.

## Data design

Recommended relational model (UUID internal IDs, branded external module labels, UTC timestamps stored; local Sydney display):

| Entity | Minimum fields |
|---|---|
| Pack/Job | ID, name, vehicle/model/year, serial/part, chemistry/template, source, reported symptoms/DTCs, workflow status |
| Module | ID, human label, source pack/lot, serial/claimed date, nominal type, source condition, identity notes, physical condition, disposition |
| LocationAssignment | module ID, clamp/pack/storage position, orientation, start/end, job, reason |
| Equipment / Channel / Rail | IDs, instrument type, charger firmware/revision, four slot IDs, PSU ratings/confirmed setup, calibration notes |
| ProtocolVersion | template, named phases, limits/methods/units, required results, source, status (draft/reviewed/retired), approver/date |
| TestRun | module ID, job, approved protocol version snapshot (or historical/unverified import), cycle number, phase, attempt, charger/channel, planned & actual start/end, actual status/termination |
| Measurement | test/run ID, module or pack ID, metric type, numeric value+unit or qualified textual/overrange reading, timestamp, method, conditions, quality, provenance |
| Hold / review | scope, cause, severity, operator/date, investigation, disposition, resolved date, authority/reference |
| Task | module/job/phase, readiness, prerequisites, due time, manual completion evidence, blocked reason |
| PackLayout / LayoutSlot | draft/revision/as-built, ordered slot, block, module ID, orientation, approval, metrics snapshot |
| Import / audit | source file, batch/date, raw row/cell, parser version, warnings, field corrections, actor/time/action |

Use numeric units consistently (V, A, mAh, mΩ, MΩ, °C, seconds); store original textual values/qualifiers separately. Null is distinct from 0 and from instrument overrange. Validate nonnegative capacity/current magnitude/resistance, timestamp order, integer cell/slot counts and permitted enums; unusual values can be imported with review flag rather than destroyed. Resolve case variants n5/N5 and s2/S2 by explicit identity mapping scoped to donor lot/job. Do not combine two physically unrelated modules just because both are labelled '1'. Unique active channel and active module constraints must be enforced in the DB/transaction as well as UI. Corrections supersede records with reason/audit, not silent deletion. Derived flags recompute from raw data and specific criterion version.
