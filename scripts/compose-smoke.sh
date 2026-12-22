#!/usr/bin/env bash
# Exercise only a newly allocated Compose project with synthetic records.
set -euo pipefail
cd "$(dirname "$0")/.."
id="refurbcheck-$(date +%s)-$RANDOM"
export BENCH_VOLUME="$id-data" BENCH_PORT="${CHECK_PORT:-18787}" BENCH_KEY="" BENCH_HOST=""
if docker volume inspect "$BENCH_VOLUME" >/dev/null 2>&1; then
    echo "Refusing to use a pre-existing volume." >&2
    exit 1
fi
stack() { docker compose -f compose.yaml -p "$id" "$@"; }
cleanup() {
    stack down
    # Check ownership before removing only this run's temporary test volume.
    if [ "$(docker volume inspect -f '{{ index .Labels "com.docker.compose.project" }}' "$BENCH_VOLUME" 2>/dev/null || true)" = "$id" ]; then
        docker volume rm "$BENCH_VOLUME"
    fi
}
stack config --quiet
trap cleanup EXIT
stack up -d --build --wait --wait-timeout 90
stack exec -T bench node --input-type=module <<'NODE'
import assert from 'node:assert/strict'
const api = 'http://127.0.0.1:8080/api/'
const initial = await (await fetch(api+'state')).json()
assert.equal(initial.state.version,0)
const result = await fetch(api+'action',{method:'POST',headers:{'Content-Type':'application/json','X-Workshop':'1'},
  body:JSON.stringify({token:crypto.randomUUID(),version:0,command:{
    action:'job',name:'Persistence check',vehicle:'Synthetic NHW20',operator:'Synthetic',start:'stock',path:'fast'}})})
assert.equal(result.status,200)
const shelf = await fetch(api+'action',{method:'POST',headers:{'Content-Type':'application/json','X-Workshop':'1'},
  body:JSON.stringify({token:crypto.randomUUID(),version:1,command:{
    action:'add',job:'shelf',rows:[{label:'Synthetic spare',serial:'000TEST',source:'Training',location:'Bin A'}]}})})
assert.equal(shelf.status,200)
const training = 'http://127.0.0.1:8080/practice/api/'
const headers = {'X-Workshop':'practice','Content-Type':'application/json'}
const session = await (await fetch(training+'state',{headers})).json()
assert.equal(session.state.version,0)
const resultPractice = await fetch(training+'action',{method:'POST',headers,
  body:JSON.stringify({practice:session.practice,token:crypto.randomUUID(),version:0,command:{
    action:'add',job:'shelf',rows:[{label:'Practice spare',serial:'000TEST',source:'Training',location:'Bin B'}]}})})
assert.equal(resultPractice.status,200)
assert.equal((await resultPractice.json()).state.modules[0].label,'Practice spare')
assert.deepEqual((await (await fetch(api+'state')).json()).state,(await shelf.json()).state)
NODE
stack up -d --force-recreate --wait --wait-timeout 90
stack exec -T bench node --input-type=module <<'NODE'
import assert from 'node:assert/strict'
const data=await (await fetch('http://127.0.0.1:8080/api/state')).json()
assert.equal(data.state.jobs[0].name,'Persistence check')
assert.equal(data.state.version,2)
assert.equal(data.state.modules[0].serial,'000TEST')
assert.deepEqual(data.state.jobs[0].moduleIds,[])
assert.equal(data.state.packs.length,0)
const fresh = await (await fetch('http://127.0.0.1:8080/practice/api/state',{headers:{'X-Workshop':'practice'}})).json()
assert.equal(fresh.state.version,0)
assert.deepEqual(fresh.state.modules,[])
const training = 'http://127.0.0.1:8080/practice/api/'
const result = await fetch(training+'exercise',{method:'POST',
  headers:{'X-Workshop':'practice','Content-Type':'application/json'},
  body:JSON.stringify({practice:fresh.practice,version:0,exercise:'slots'})})
assert.equal(result.status,200)
assert.equal((await result.json()).state.modules.length,20)
assert.equal((await fetch('http://127.0.0.1:8080/practice/sheet')).status,200)
assert.deepEqual((await (await fetch('http://127.0.0.1:8080/api/state')).json()).state,data.state)
console.log('Practice cleared and loaded a new exercise independently of the persisted workshop.')
NODE
stack exec -T bench node scripts/store.mjs backup /tmp/sample.sqlite
# Round-trip through the host. Container /tmp is a tmpfs that Compose cp can miss.
stack exec -T bench cat /tmp/sample.sqlite |
  stack exec -T bench sh -c 'set -C; cat > /tmp/readback.sqlite'
stack exec -T bench node --input-type=module <<'NODE'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
assert.deepEqual(readFileSync('/tmp/sample.sqlite'), readFileSync('/tmp/readback.sqlite'))
NODE
stack exec -T -e DATA_DIR=/tmp/rehearsal bench node scripts/store.mjs restore /tmp/readback.sqlite
stack exec -T -e DATA_DIR=/tmp/rehearsal bench node scripts/store.mjs verify
echo 'Isolated Compose persistence and restore checks passed.'
