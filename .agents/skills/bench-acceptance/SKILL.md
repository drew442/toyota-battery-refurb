---
name: bench-acceptance
description: Verify a Module Bench change across phone and desktop, restart, concurrency, backup and Docker. Use for end-to-end checks, persistence changes or a release rehearsal with synthetic records.
---

Read `docs/RUN.md` and the milestone in `docs/NEXT.md`. Use disposable synthetic data and a new temporary directory or unique test volume. Do not interact with real jobs.

1. Run `bash scripts/check.sh`. Check that no testing command inherits an operator data path. If Node 24 is missing but Docker works, use the container test command in the runbook.
2. Run `python3 tests/browser.py` where Playwright is available. Use a clean browser profile. Test an independent shelf module, a single job and a pack at 360 px and desktop width. Check QR cancellation and manual entry when changing identification. If changing a form, verify keypad, field labels, error recovery, keyboard navigation, input focus, duplicate submissions, no horizontal overflow and an unambiguous current module.
3. Exercise the changed branch from the acceptance cases in `docs/NEXT.md`. Confirm an old tab gets a conflict without losing a committed event. Confirm a hold survives reload for the affected item. Check that moving a module invalidates the affected layout and deleting a job leaves its modules intact. A finished timer is never proof of completion.
4. For deployment, run `bash scripts/compose-smoke.sh`. Verify restart and restoration against a new destination. Never clean an existing workshop volume or use production data in a screenshot.
5. Summarise the exact behaviour observed and anything still unverified. Correct failures in scope. Keep test-only artifacts out of Git.
