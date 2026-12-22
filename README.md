# Module Bench

A manual workshop log for Toyota NiMH traction battery work. The first supported target is the **Gen 2 Prius NHW20** with 28 modules in 14 monitored blocks. Start with an empty database. One operator can move between desktop and phone and resume a saved job.

**High voltage can kill.** Only suitably qualified people should carry out physical work under the applicable Toyota service information and equipment procedures. The app cannot isolate a battery, control equipment, observe a fault, confirm that a process stopped, or authorise installation. Stop work and follow the applicable emergency procedure for damage, leakage, swelling, abnormal heat, venting or an uncertain state.

## Run in WSL

With Docker Desktop's WSL integration enabled or a working Docker Engine and Compose v2, run in the Linux filesystem.

```bash
mkdir -p ~/src
cd ~/src
git clone https://github.com/drew442/toyota-battery-refurb.git
cd toyota-battery-refurb
docker compose up -d --build --wait
docker compose ps
```

Open [Module Bench](http://localhost:8787). If already cloned, run the last two commands from the project root. The server binds to loopback by default. See [phone access, persistence and restore](docs/RUN.md) before sharing access.

## Pick your starting point

| What you have | First action | What can wait |
| --- | --- | --- |
| Faulty pack and replacement modules | Preserve the fault, detail codes, block data and context. Confirm the right diagnostic path. | Selecting replacements until the cause and numbering are understood |
| Loose modules of unknown quality | Register each source lot, mark a friendly label, record location and check condition. | Charging until the bench method and hardware have been reviewed |
| Already assembled pack | Reconcile the existing build sheet and record independent checks. | Individual cycling unless a qualified diagnosis calls for further work |

**Fast screen** records an inspection, identity and compatibility, rested voltage and RC3563 comparison. Review each candidate and explicitly record gaps. A pulse tester is optional. Capacity, retention and behaviour under load remain unknown when omitted. A successful screen is a planning result.

**Full characterisation** requires controlled discharge evidence, a charged-rest retention observation and measured load response for loose candidates. Allow multiple sessions. The assembled-pack route records prior characterisation and inspection separately. It never assumes individual bench tests were performed.

Start with [the operator walkthrough](docs/WORKFLOW.md). Read [equipment, sources and limits](docs/EVIDENCE.md) before defining a procedure.

## Continue with Codex CLI

From the cloned repository in WSL, inspect the project before marking it trusted. Launch an interactive session with the first milestone.

```bash
codex "$(cat docs/START.md)"
```

Use **GPT-6.3 Astra at medium reasoning** as coordinator. If unavailable, use GPT-6.2 Sol at medium. See the [CLI commands and agent roles](.codex/agent-guide.md).

[AGENTS.md](AGENTS.md) describes project rules. [Current work](docs/NEXT.md) distinguishes working features, outstanding checks and the next implementation tasks. The project has local skills for procedure review and workshop acceptance. The operator app runs without Codex.

## What is in this seed

- Single Node 24 service with built-in SQLite, browser UI and no runtime package downloads or external APIs.
- Durable jobs, global module IDs and serial lookups, per-job friendly names, atomic submissions, cross-job channel occupancy, recorded holds and corrections, due readings, candidate comparisons, separate plan and as-built records, printable report, CSV and JSON extracts, SQLite backup and clean restore.
- Manual settings and result capture for two HOTA F6 units, RC3563 readings and insulation records. No verified live charging or insulation preset is bundled. The custom load tester is independent.
- Synthetic regression tests and a Docker rehearsal. No inherited pack history, serials, sample jobs or default selection decisions.

For native development with Node 24 LTS, run `bash scripts/check.sh` then `node app/server.mjs`. Native and Docker data directories are separate. Never delete the Docker results volume to update the application.
