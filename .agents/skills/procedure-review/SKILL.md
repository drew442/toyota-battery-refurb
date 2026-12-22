---
name: procedure-review
description: Review NiMH bench procedures, evidence, calculations and safety gates for Module Bench. Use when changing instrument settings, thresholds, grading, matching, diagnostic guidance or a workshop method.
---

Use the relevant entry in `docs/reference/README.md`. Consult `docs/EVIDENCE.md` and `docs/WORKFLOW.md`. First specify the physical object, vehicle family, chemistry, device and firmware, method, units, operator outcome and consequence of a wrong assumption.

1. Trace the claim to the applicable Toyota service document, device manual or reviewed workshop method. Record revision and page or section. Separate manufacturer capabilities, workshop choices, prior observations and community heuristics. A dated workshop test or specific forum post can be a method source. Keep it distinct from a manufacturer limit. Preserve the source and revision per run. Do not promote a historical example to a live preset or ask the operator to repeat a qualification check.
2. Where a reference is missing or contradictory, preserve data entry, name what is missing and block only the affected operational guidance. Never choose an HV test voltage from a nominal pack voltage or a meter range. Never alter a protection to finish a run.
3. For a rule change, define missing, zero, overrange, interrupted, out-of-order, contradicted and corrected values. Specify method comparability, stop reasons, freshness and how a previously saved decision becomes stale.
4. Add synthetic examples and boundary tests in `tests/`. Enforce the rule in the shared domain and on submission. Review the precise operator wording in context. Explain the uncertainty without giving installation clearance.
5. Run `bash scripts/check.sh`. Record source, scope, residual uncertainties and the smallest next check. Never include private workshop files or personal logs.
