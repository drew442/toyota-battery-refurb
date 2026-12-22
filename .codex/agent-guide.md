# Run Codex in Module Bench

Use **GPT-6.3 Astra at medium reasoning** to coordinate a feature across the UI, domain and persistence. The project configuration sets this default. Run the CLI in the trusted project root. Inspect the repository before trusting it.

```bash
codex -m gpt-6.3-astra -c 'model_reasoning_effort="medium"' "$(cat docs/START.md)"
```

Use `/model` to check availability and effort. If Astra is unavailable, start with the same command and `-m gpt-6.2-sol`. For a small isolated fix, Sol at low effort is enough. Use high for a specific hard decision. Return to medium once the choice is made. Leave Fast mode, larger context windows and higher effort off by default.

## Delegate when it saves time

The coordinator owns scope, interfaces, integration, publication and the final check. Work directly on short or sequential tasks. Use one helper when there is an independent task. Use a second only if both can work while the coordinator makes progress. Two open helpers is the configured limit. Use `/subagents` to inspect threads. Subagents inherit the parent permissions. A request to avoid edits is a work rule, not a sandbox.

| Role | Model and reasoning | Use |
| --- | --- | --- |
| project_lookup | Luna high | Narrow cross-file lookup after a direct search leaves a question |
| project_researcher | Sol medium | Trace a workshop method or disputed claim |
| project_implementer | Sol medium | Implement a bounded slice with exclusive file ownership |
| project_integration | Sol low | Run a known reproduction or isolated rehearsal |
| feature_verifier | Sol medium | Try to break one changed operator path |
| high_consequence_reviewer | Sol high | Challenge a difficult data loss, identity or procedure decision |

Sol means GPT-6.2 Sol. Luna means GPT-6 Luna. Profiles pin their own model and effort. A coordinator override does not change these pins. If a model is unavailable, do the work in the coordinator or choose an available helper. Do not retry unavailable models. Avoid a second review of unchanged evidence.

Give each worker the outcome, file ownership or read scope, interface, acceptance check and stop condition. Ask for short evidence. For example, while the coordinator changes inventory rules, have project_implementer own only the agreed UI files and project_researcher trace one disputed source. Integrate once. Do not duplicate a worker's investigation. Check relevant failures and run the integrated suite once. Close finished threads.

Review the [model guide](https://learn.chatgpt.com/docs/models?surface=cli) and [Codex subagent reference](https://learn.chatgpt.com/docs/agent-configuration/subagents?surface=cli) when updating profiles. In a trusted checkout, `codex app-server --print-startup-config` checks startup configuration. No API credentials belong in this repository.
