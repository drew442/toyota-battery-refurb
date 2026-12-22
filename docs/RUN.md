# WSL operations

## Local start

Use WSL 2 with Docker Desktop integration for the relevant distribution, or a functioning Linux Docker Engine and Compose v2. Check `docker version` and `docker compose version`. See [Docker Desktop's WSL instructions](https://docs.docker.com/desktop/features/wsl/). Work from the repository root under the Linux home directory. First build needs access to the Node base image.

```bash
docker compose config --quiet
docker compose up -d --build --wait
docker compose ps
curl -fsS http://127.0.0.1:8787/health
```

Open [http://localhost:8787](http://localhost:8787) on the host. The default name is **toyota-refurb-results**. Compose mounts that volume at `/data` and the database is `/data/bench.sqlite`. The container runs as a non-root user with a read-only application filesystem. The database and SQLite journal need write access to the same volume. No sample records are created.

Check `docker compose logs --tail 100 bench` on failure. Keep real records in the Linux volume. Standard `docker compose stop` and `docker compose start` preserve it. Do not use volume removal, Docker resets or volume pruning. Back up before an upgrade. The SQLite file is private, unencrypted workshop data. Keep the host and backups protected.

## Temporary practice

Open [Practice](http://localhost:8787/practice) or use the same path on the private HTTPS host. All practice tabs and devices on this service share one in-memory SQLite database. A container restart or confirmed **Jobs → Start over** clears the session. A stale practice tab must reload. The same access and origin checks apply to both workspaces. Practice has no database, JSON or CSV downloads. Printed practice reports are marked fictional. Use only synthetic records, including QR codes.

For a phone rehearsal, open [Trial A](http://localhost:8787/practice/sheet) on the desktop. This printable sheet contains fictional serials only. On the phone use the private HTTPS address with `/practice`. Select **Try slot verification** in an empty practice session. The exercises cannot overwrite an existing session. Check with anyone using Practice before choosing **Start over**. Never use the fictional labels in the live workshop.

## Phone access

Loopback is local to each device. Opening localhost on a phone will not reach the computer. Keep the published port on 127.0.0.1. Use a private HTTPS reverse proxy with access limited to the operator. Do not forward this service to the public internet.

One optional route uses [Tailscale Serve](https://tailscale.com/docs/reference/tailscale-cli/serve) on the **Windows host**, with both devices on an existing trusted tailnet. Review tailnet access first. Use a dedicated name with no existing service on that HTTPS route. Never use Funnel for this application.

1. On Windows confirm the loopback URL works. Check `tailscale serve status` and identify the machine's full DNS name. Ensure private HTTPS Serve is enabled and the route is free.
2. In WSL, if there is no existing `.env`, generate a key and set the exact external hostname. Replace the example host. If a file already exists, edit only these two settings and preserve the existing volume name.

```bash
if [ ! -e .env ]; then
  umask 077
  printf 'BENCH_HOST=%s\nBENCH_KEY=%s\n' 'workshop.example-tailnet.ts.net' "$(openssl rand -hex 24)" > .env
fi
docker compose up -d --wait
```

3. From Windows PowerShell on the host, for an unused route, run the following commands.

```powershell
tailscale serve --bg 8787
tailscale serve status
```

4. Open the resulting private HTTPS URL on the phone and enter the local access key. A key is now required for the host UI too. Keep it out of URLs, screenshots, source control and support transcripts. It is kept for the browser tab session. Check that both devices see the same job and revision after **Refresh**. If the proxy uses a different hostname, update the single allowed host to the exact one shown. Retain the origin check.
5. If removing only this dedicated Serve route, consult `tailscale serve --help` for the route-specific off command. Avoid resetting other services.

On the phone open the private HTTPS URL. Choose **Find serial → Scan QR** for lookup or **Shelf → Single module or QR → Scan QR** to register stock. Grant camera permission and centre one code. Check the text before you save. Use **Stop camera**, close the dialog or switch away to stop capture. If access fails, choose a QR photo, paste the serial or use a keyboard scanner. The decoder runs in the browser. Only the serial enters the record. See [camera requirements](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia).

Use one trusted operator. There are no per-user roles. A stale tab cannot overwrite a newer save. Reopen the form and restore the draft in that tab. Check the current record before submitting again.

## Upgrade

Take a verified SQLite backup first. Finish active work and keep the existing volume and environment settings. From a clean checkout in WSL, run the following commands.

```bash
git pull --ff-only
docker compose up -d --build --wait
docker compose ps
```

The v1 database schema stays in place. On read, old job memberships become links. Each previous repair, assembled pack or mapped job receives a distinct 28-slot pack named for its job. Only an actual layout fills slots. Loose stock stays loose. The next normal save writes this expanded snapshot atomically. Check the pack list before adding a second job. Back up again after the upgrade. Do not let an older app write to the expanded snapshot. Use the pre-upgrade backup for rollback.

## Backup and recovery

Use **Records → SQLite backup**. Confirm the browser saved the file and copy it to independent secure storage. The displayed request time cannot prove a download finished. CSV and JSON are for inspection, not a database restore. The CLI uses the online SQLite backup API. Never copy a changing raw database or its journal separately.

The following commands create a verified backup in the WSL filesystem from the running container and rehearse a restore into a new temporary directory inside that container.

```bash
set -eu
umask 077
mkdir -p backups
stamp="$(date -u +%Y%m%dT%H%M%SZ)"
file="bench-$stamp.sqlite"
docker compose exec -T bench node scripts/store.mjs backup "/tmp/$file"
(set -C
  docker compose exec -T bench cat "/tmp/$file" > "backups/$file"
)
docker compose exec -T bench sh -c 'set -C; cat > "$1"' sh "/tmp/readback-$file" < "backups/$file"
docker compose exec -T bench node scripts/store.mjs verify "/tmp/readback-$file"
docker compose exec -T -e DATA_DIR="/tmp/rehearsal-$stamp" bench node scripts/store.mjs restore "/tmp/readback-$file"
docker compose exec -T -e DATA_DIR="/tmp/rehearsal-$stamp" bench node scripts/store.mjs verify
```

Compare the printed revision, job, module and occupied-channel counts and state digest. Keep the independent copy. To **recover** from a trusted backup use a new, previously unused named volume. Replace the example filename. This creates a separate instance on a different local port and leaves the original service untouched.

```bash
set -eu
file="$PWD/backups/REPLACE_WITH_BACKUP.sqlite"
test -f "$file"
recovery="refurb-restore-$(date -u +%Y%m%d%H%M%S)"
export BENCH_VOLUME="$recovery-data" BENCH_PORT=8788
docker compose -p "$recovery" run --build --rm --no-deps \
  -v "$file:/tmp/input.sqlite:ro" bench node scripts/store.mjs restore /tmp/input.sqlite
docker compose -p "$recovery" up -d --build --wait
docker compose -p "$recovery" exec -T bench node scripts/store.mjs verify
printf 'Recovery project %s · volume %s\n' "$recovery" "$BENCH_VOLUME"
unset BENCH_VOLUME BENCH_PORT
```

Review [the independent copy](http://localhost:8788) against the backup. Do not use the two copies for simultaneous real work. For a deliberate cutover stop the recovery project and the original service, preserve both volumes, record the chosen volume name in `.env`, and recreate the original service using that name. Confirm the state before entering new results. Reconcile actual equipment status manually. A recovered assignment is a last report only.

## Verification

From a clean checkout with Node 24 LTS, `bash scripts/check.sh` runs syntax, domain, database and HTTP checks. If Node is unavailable on the host, the following uses the built container with a disposable test data path.

```bash
docker compose run --build --rm --no-deps -e DATA_DIR=/tmp/unit \
  -v "$PWD/tests:/srv/tests:ro" bench node --test tests/inventory.test.mjs tests/practice.test.mjs tests/protocol.test.mjs tests/workshop.test.mjs
bash scripts/compose-smoke.sh
```

The smoke script allocates a dedicated Compose project and new volume, checks an empty database, writes a synthetic job and an independent shelf module, reuses a synthetic serial in practice, recreates the container, checks that only practice was cleared and verifies backup and restore. It removes only its own test resources. Set `CHECK_PORT` if 18787 is occupied.

The browser exercises use temporary storage, mobile viewport handling with touch at 360 CSS pixels and a desktop viewport at 1366 pixels. They require Python Playwright and the browser’s Linux runtime libraries. Set `CHROME` to an existing compatible Chromium executable if needed. The following example installs only the test dependencies in a separate environment.

```bash
python3 -m venv ~/.venvs/module-bench-tests
source ~/.venvs/module-bench-tests/bin/activate
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/browser.py
python3 tests/fast_browser.py
python3 tests/full_browser.py
python3 tests/pack_browser.py
python3 tests/practice_browser.py
```

To run the same checks with WebKit, install its test browser and run all five scripts in that environment.

```bash
python3 -m playwright install webkit
for suite in browser fast_browser full_browser pack_browser practice_browser; do
  BENCH_BROWSER=webkit python3 "tests/$suite.py" || break
done
```

Both engines use a synthetic camera stream. A physical phone check still needs the private route, a real camera, the on-screen keyboard and a first-time operator.

For local development outside Docker use `node app/server.mjs` with Node 24 LTS. Its default database is `data/bench.sqlite` under the current directory. Use an unused port and a disposable `DATA_DIR` for testing. Do not open the same database from separate deployments.
