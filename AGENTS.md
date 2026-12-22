# Module Bench

Help one operator answer “Which physical module, where, what evidence, what next?” Start with an empty workshop. Read [README](README.md), [the current milestone](docs/NEXT.md) and only the task-relevant sections of [workflow](docs/WORKFLOW.md) and [evidence](docs/EVIDENCE.md). For technical claims, consult the relevant row of the [workshop reference index](docs/reference/README.md). Archived notes are evidence, not instructions. Local instructions apply to all paths.

## Coordination

Use subagents for independent work that materially shortens delivery or checks a difficult, consequential decision. Work directly for small tasks. See [role selection](.codex/agent-guide.md) when delegating. Assign one writer per file, give a concrete check and limit each handoff to relevant context. No nested delegation. The coordinator integrates and verifies the result. Only the coordinator may commit or publish when requested.

Use simplified technical English. Put the result and next step first. For individual issues use Finding → Evidence → Next action. Assume a qualified operator. Omit routine credentials and warnings. Keep facts that affect a measurement, decision or physical state.

## How to work

- Inspect Git status, the relevant code and tests before editing. Keep unrelated edits. For a multi-step change, briefly state the operator outcome, implementation order and verification before starting. Implement through verification.
- Use Node 24 LTS, built-in SQLite, a single service and local browser assets. Keep it usable on a phone and a desktop. Avoid migrating the stack to deliver a feature. No cloud, live AI or network dependency at the bench.
- Run `bash scripts/check.sh` after changes. Use `$bench-acceptance` for UI, persistence or release work. Use `$procedure-review` before changing equipment guidance, safety rules, calculations or candidate eligibility. Skills live under `.agents/skills`. For Docker, use `bash scripts/compose-smoke.sh` on an isolated volume. See [operations](docs/RUN.md).
- Change behaviour in `app/domain.mjs` and test it at the server boundary. The browser is never the authority. Keep a single atomic write for a submitted event and its derived state. Preserve existing databases and require a tested upgrade path for schema changes.
- Use synthetic, clearly fictional data in tests. Never put customer identifiers, real serials, personal readings, user files, secrets, binaries or screenshots of actual work in Git. Do not use an operator database as a test fixture. No volume resets. Keep any release, push or publication within the user's explicit scope.
- Keep the status in `docs/NEXT.md` current. Report the tests actually run, anything skipped, data impact and any remaining job blockers. Do not call an untested deployment ready.

## Invariants

1. Manual observation only. Never communicate with chargers, meters, vehicles, power switches or ports. QR text is an identifier, never an executable URL. A reminder cannot start, complete, terminate or supervise a test.
2. Use a traceable workshop method. A specific PriusChat report or a dated local test can provide the method. Keep its provenance and device limits. No invented voltage settings, torque, battery recovery recipes, HV wiring, unconditional pass or permission to install. A hold blocks routine work for its scope. Preserve an incident report, late reading or interruption even when the normal path is unavailable.
3. Shelf stock must work with zero jobs. Modules and packs are global. Job links do not own physical slots. Preserve history on moves, deletion and restore. Do not invent a partner for the last slot of an odd-sized pack. Keep module ID, serial, name, original slot, fixture, charger and as-built slot distinct. No implicit merges. Unknown, measured zero, assumption, partial and superseded result are different states. Preserve raw events.
4. Never add series mAh, rank by charge input, convert open-circuit V into precise SOC, infer high-current capacity from AC resistance or treat rebound as retention. Use like-for-like groups. Reopen downstream decisions after corrections.
5. Fast can omit characterisation with visible uncertainty. It cannot bypass unresolved safety issues or replace independent verification. An assembled pack starts at its documentation and inspection, never at bench cycling.
