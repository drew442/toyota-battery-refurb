# Module Bench

**Select Shelf to test one or more spare modules.** You can start without a pack or a job. Open **Packs** to record physical slots. Start a job when you need to track a repair, a build or work on one module.

Module Bench is a local log for a qualified Toyota NiMH operator. It starts empty and saves results in SQLite. It does not operate equipment or certify a pack. Use the applicable vehicle and instrument procedures for physical work.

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

## First visit

Open [Practice](http://localhost:8787/practice) for a fictional module, pack fault, missed observation or slot check. Use the [Trial A QR sheet](http://localhost:8787/practice/sheet) on paper or a second screen for the slot check. The amber strip marks the practice workspace. It uses a separate temporary database. Choose **Exit practice** before recording workshop observations.

## Pick your starting point

| What you have | First action | Evidence to keep |
| --- | --- | --- |
| Spare modules | **Shelf → Single module or QR** or **Paste labels** | Serial, name, location, screen and decision |
| One module anywhere | **Find serial → View → Start single job** | The same module history follows each move |
| An existing or new pack | **Packs → Open slots** or **Add pack** | Place each module in one slot. Record any move to another pack or the shelf |
| A pack with a fault | **New job → Repair a pack** | Select the pack and record fault details, conditions and block readings |
| An assembled pack | **New job → Check an assembled pack** | Reconcile actual slots and record pack checks and follow-up |

**Fast screen** compares rested voltage and AC resistance. It leaves skipped capacity, retention and load tests unknown. **Full characterisation** requires all three tests for a loose candidate. The unfinished load tester is optional. The fast path gives a planning decision.

Read the [operator walkthrough](docs/WORKFLOW.md), [workshop references](docs/reference/README.md) and [device limits](docs/EVIDENCE.md). To cache the seven public PDFs for local Codex sessions, run `bash scripts/references.sh`.

## Continue with Codex CLI

From the cloned repository in WSL, inspect the project before marking it trusted. Launch an interactive session with the current milestone.

```bash
codex "$(cat docs/START.md)"
```

Use **GPT-6.3 Astra at medium reasoning** as coordinator. If unavailable, use GPT-6.2 Sol at medium. See the [CLI commands and agent roles](.codex/agent-guide.md).

[AGENTS.md](AGENTS.md) describes project rules. [Current work](docs/NEXT.md) distinguishes working features, outstanding checks and the next implementation tasks. The project has local skills for procedure review and workshop acceptance. The operator app runs without Codex.

## Storage and scope

- The global register supports 20, 21, 28, 30, 32, 34, 38 and 40 slots. Each consecutive pair forms one displayed block. A 21-slot pack has ten pairs and an unpaired slot. Confirm the actual vehicle map. These are inventory sizes, not service profiles.
- A module or pack can have many jobs. Deleting a job moves it to **Deleted jobs**. Restore it from the workshop page. Physical locations and results stay in the database.
- Use **Records → SQLite backup** before updating. The app reads the existing v1 database and saves inventory links on the next write. Restore a pre-upgrade backup to roll back.
- The app uses Node 24, SQLite and local browser assets. The QR camera and photo reader use [jsQR 1.4.0](https://github.com/cozmo/jsQR) under [Apache 2.0](app/vendor/jsQR.LICENSE.txt). The phone needs HTTPS and camera permission. See [phone setup](docs/RUN.md).
- No old bench readings or default charge or insulation settings are included. A saved workshop method can refer to your own tests, a community source, a manual or a combination.

For native development with Node 24 LTS, run `bash scripts/check.sh` then `node app/server.mjs`. Native and Docker data directories are separate. Never delete the Docker results volume to update the application.
