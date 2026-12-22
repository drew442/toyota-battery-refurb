import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openStore, verify, csv } from '../app/store.mjs'
import { snapshot, restore } from '../scripts/store.mjs'
import { service } from '../app/server.mjs'
import { pair, gaps, channels, dueAt, selected, reviewStatus } from '../app/domain.mjs'

const at = '2026-05-01T00:00:00.000Z'
const job = {
  action: 'job',
  name: 'Synthetic job',
  operator: 'Test',
  vehicle: '2006 training fixture',
  start: 'stock',
  path: 'fast',
}
const review = {
  action: 'review',
  ref: 'Mock service record v1',
  reviewer: 'Fixture',
  direction: 'Verified slot 1 to 28',
  outcome: 'Simulation only',
  confirm: true,
}
const profile = {
  action: 'profile',
  confirm: true,
  ...Object.fromEntries(
    'ref reviewer firmware setup sequence charge discharge limits stops criteria'
      .split(' ')
      .map((k) => [k, 'Test only']),
  ),
}
const start = {
  action: 'start',
  phase: 'discharge',
  channel: 'A1',
  cycle: 1,
  at,
  setA: 0.5,
  observedA: 0.5,
  setup: 'Fixture',
  confirm: true,
}
const end = {
  action: 'end',
  at: dueAt(at, 10),
  actualA: 0.5,
  mah: 5000,
  v: 6.9,
  temp: 25,
  stop: 'normal',
  message: 'synthetic endpoint',
  group: 'synthetic',
  comparable: true,
}
const screen = {
  action: 'screen',
  compatible: true,
  condition: 'clear',
  group: 'trial',
  location: 'R1',
  v: 7.7,
  ir: 7,
  temp: 22,
  at,
}
const candidate = { action: 'decision', grade: 'candidate', reason: 'Fictional record only', confirm: true }
const release = { action: 'release', location: 'R2', confirm: true }
const plan = { action: 'plan', reason: 'Synthetic exercise', confirm: true }
const actual = { action: 'actual', source: 'Synthetic verification', confirm: true }
const qa = {
  action: 'qa',
  reviewer: 'Test',
  ref: 'Simulation',
  insulation: 'External test record',
  results: 'simulation',
  identity: true,
  preparation: true,
  hardware: true,
  sense: true,
  cooling: true,
  isolation: true,
  enclosure: true,
}
const resolve = {
  action: 'resolve',
  reviewer: 'Test',
  ref: 'mock',
  resolution: 'simulated recheck',
  confirm: true,
}
const rows = (n) =>
  Array.from({ length: n }, (_, i) => ({
    label: String(i + 1),
    source: 'Fake pack',
    origin: String(i + 1),
    location: 'shelf',
    serial: 'QR00' + i,
  }))
const ids = (n) => rows(n).map((x) => 'm' + x.label)
function setup(t, n = 1, custom = {}, file = ':memory:') {
  const db = openStore(file)
  t.after(() => db.close())
  const save = (p, id, which = 'j1') =>
    db.save({ version: db.state().version, token: crypto.randomUUID(), command: { job: which, id, ...p } })
  save({ ...job, ...custom })
  if (n) save({ action: 'add', rows: rows(n) })
  if (!db.state().jobs[0].hold) save(review)
  return { db, save, first: () => db.state().modules[0] }
}
test('serial identity, job-scoped names, atomic batch, cross-job movement and casing', (t) => {
  const { db, save, first } = setup(t, 8)
  save({ action: 'add', rows: [{ label: 'n8', source: 'Donor', location: 'shelf' }] })
  assert.equal(db.state().modules.length, 9)
  assert.throws(
    () =>
      save({
        action: 'add',
        rows: [
          { label: 'd', source: 'batch', location: 'a' },
          { label: 'N8', source: 'batch', location: 'b' },
        ],
      }),
    /friendly name/,
  )
  assert.equal(db.state().modules.length, 9)
  save({ ...job, name: 'Second' })
  assert.throws(() => save({ action: 'add', rows: rows(1) }, null, 'j2'), /Serial/)
  save(screen, 'm1')
  save({ action: 'transfer', label: '01', location: 'shelf', reason: 'released' }, 'm1', 'j2')
  assert.equal(first().job, 'j2')
  assert.equal(first().serial, 'QR000')
  assert.equal(first().history[1].action, 'screen')
  assert.equal(first().screen, null)
})
test('stale edits, duplicate clicks, blanks and zeros', (t) => {
  const { db, first } = setup(t)
  const request = {
    version: db.state().version,
    token: 'test-request',
    command: { job: 'j1', id: 'm1', ...screen },
  }
  db.save(request)
  assert.equal(db.save(request).duplicate, true)
  assert.equal(first().history.length, 2)
  assert.throws(() => db.save({ ...request, token: 'new-token' }), /Another tab/)
  for (const ir of ['', 0, NaN, -1, null, '7mΩ'])
    assert.throws(() =>
      db.save({
        ...request,
        version: db.state().version,
        token: crypto.randomUUID(),
        command: { ...request.command, ir },
      }),
    )
  assert.equal(first().screen.ir, 7)
})
test('isolation code, holds, emergency notes and invalid sign-off', (t) => {
  const { db, save, first } = setup(t, 1, { start: 'fault', fault: 'P0AA6-612' })
  assert.throws(() => save(review))
  save({ action: 'diagnostic', codes: 'P0AA6-612', source: 'Fake pack', context: 'Simulation' })
  save({ action: 'note', note: 'test' })
  save(resolve)
  save(review)
  save(screen, 'm1')
  save(
    {
      action: 'isolation',
      testV: 50,
      sense: '2.1',
      fuse: '11.1',
      points: 'past',
      method: 'historical',
      at,
      concern: false,
    },
    'm1',
  )
  assert(first().hold)
  assert.throws(() => save(candidate, 'm1'))
  assert.throws(() => save(qa))
  save(resolve, 'm1')
  assert(!first().screen)
  assert.equal(db.state().jobs[0].review.ref, review.ref)
})
test('eight channels, manual completion, release, interruption and timer remain separate', (t) => {
  const { db, save, first } = setup(t, 9)
  for (const id of ids(9)) save(screen, id)
  assert.throws(() => save(start, 'm1'))
  save(profile)
  channels.forEach((channel, i) => save({ ...start, channel }, ids(8)[i]))
  assert.throws(() => save(start, 'm9'))
  assert.throws(() => save({ ...start, channel: 'B4' }, 'm1'))
  assert.throws(() => save({ ...start, channel: 'A5' }, 'm9'))
  save({ ...end, hours: 1 }, 'm1')
  assert.equal(first().wait.due, dueAt(at, 11))
  assert.throws(() => save(start, 'm9'))
  save(release, 'm1')
  save({ ...start, setA: 1.5 }, 'm9')
  save({ ...end, stop: 'timeout', mah: 2000 }, 'm9')
  assert(db.state().modules[8].hold)
  assert.equal(db.state().modules[8].capacity, null)
  assert.equal(db.state().modules[8].run.finished, true)
  assert.throws(() => save(resolve, 'm9'))
  assert.equal(first().location, 'R2')
  assert.throws(() => save(candidate, 'm1'))
  save({ action: 'recheck', at: dueAt(at, 11.2), v: 7.2, temp: 21, confirm: true }, 'm1')
  assert.equal(first().retention, null)
  assert.equal(first().capacity.mah, 5000)
})
test('input and as-found discharge never populate capacity, anomalous stop cannot be graded', (t) => {
  const { save, first } = setup(t)
  save(review)
  save(profile)
  save(screen, 'm1')
  save({ ...start, phase: 'charge' }, 'm1')
  save({ ...end, mah: 3 }, 'm1')
  assert.equal(first().capacity, null)
  save(release, 'm1')
  save(start, 'm1')
  save({ ...end, comparable: false }, 'm1')
  save(release, 'm1')
  assert.equal(first().capacity, null)
  save(start, 'm1')
  save({ ...end, mah: 7100 }, 'm1')
  save(release, 'm1')
  assert(first().hold)
  assert.equal(first().capacity, null)
})
test('full evidence: measured current, retention, deadline and invalidation', (t) => {
  const { db, save, first } = setup(t, 1, { path: 'full' })
  save(screen, 'm1')
  assert.throws(() => save(candidate, 'm1'))
  save(profile)
  save(start, 'm1')
  save(end, 'm1')
  save(release, 'm1')
  save({ action: 'retention', at: dueAt(at, 12), v: 7.8, hours: 24, temp: 22, group: 'R' }, 'm1')
  assert.throws(() => save(start, 'm1'))
  save({ action: 'recheck', at: dueAt(at, 36), v: 7.74, temp: 22, confirm: true }, 'm1')
  assert.equal(first().retention.drop, 60)
  const load = {
    action: 'load',
    group: 'L',
    at: dueAt(at, 37),
    before: 7.8,
    under: 7.55,
    seconds: 2,
    temp: 22,
    confirm: true,
  }
  assert.throws(() => save(load, 'm1'))
  save({ ...load, amps: 2 }, 'm1')
  assert.equal(first().load.sag, 250)
  assert.deepEqual(gaps(first(), db.state().jobs[0]), [])
  save(candidate, 'm1')
  save({ ...start, cycle: 2, at: dueAt(at, 40) }, 'm1')
  assert.equal(first().retention, null)
  assert.equal(first().capacity, null)
})
test('series arithmetic and incompatible methods', () => {
  const a = { screen: { group: 'x', ir: 8, v: 7.75 }, capacity: { group: 'p', mah: 5000 } }
  const b = { screen: { group: 'x', ir: 9, v: 7.7 }, capacity: { group: 'p', mah: 5200 } }
  assert.deepEqual(pair(a, b), { ir: 17, spread: 50, weak: 5000, gap: 200, sag: null })
  a.screen.group = 'z'
  b.capacity.group = 'y'
  assert.equal(pair(a, b).ir, null)
  assert.equal(pair(a, b).weak, null)
})
test('27 is short, 28 unique, unknown load stays explicit, actual independent, late correction reopens', (t) => {
  const { db, save } = setup(t, 29)
  for (const id of ids(27)) {
    save(screen, id)
    save(candidate, id)
  }
  assert.equal(selected(db.state(), db.state().jobs[0]).length, 27)
  assert.throws(() => save({ ...plan, ids: ids(28) }))
  save(screen, 'm28')
  save(candidate, 'm28')
  assert.throws(() => save({ ...plan, ids: [...ids(27), 'm1'] }))
  save({ ...plan, ids: ids(28), lockedSlots: '1, 28' })
  assert.throws(() => save({ ...plan, ids: ids(28).reverse() }), /previously locked/)
  assert.throws(() => save({ ...plan, ids: ids(28), lockedSlots: '' }), /previously locked/)
  assert.deepEqual(db.state().jobs[0].plan.lockedSlots, [1, 28])
  assert.throws(() => save({ ...actual, ids: ids(28).reverse() }))
  save({ ...actual, ids: ids(28) })
  save(qa)
  save({ action: 'vehicle', confirm: true, conditions: 'simulation', volts: Array(14).fill(15) })
  assert(db.state().jobs[0].followup)
  save({ action: 'correct', index: 2, reason: 'typo', note: '7.1 V' }, 'm3')
  const j = db.state().jobs[0]
  assert(j.actual.stale && j.plan.stale && !j.qa && !j.followup)
  assert.throws(() => save(qa))
  assert.equal(j.versions.length, 2)
})
test('already assembled route has distinct QA and blocks bench actions', (t) => {
  const { save, db } = setup(t, 29, { start: 'built' })
  save({ ...actual, ids: ids(28) })
  assert.throws(() => save(qa))
  assert.throws(() => save({ ...qa, build: 'test', cooling: false }))
  save({ ...qa, build: 'test' })
  assert.throws(() => save(start, 'm2'))
  const original = db.state().jobs[0].actual
  const changed = { ...actual, ids: [...ids(27), 'm29'] }
  assert.throws(() => save(changed), /Confirmed location/)
  save({ ...changed, removedLocation: 'Training shelf' })
  const fitted = db.state().jobs[0]
  assert.deepEqual(fitted.versions[0].ids, original.ids)
  assert.deepEqual(fitted.actual.changedBlocks, [14])
  assert.equal(db.state().modules[27].location, 'Training shelf')
  assert.equal(fitted.qa, null)
  save({ action: 'vehicle', conditions: 'record', fault: 'P0AA6' })
  assert.equal(db.state().jobs[0].events.at(-1).layout, fitted.actual.rev)
  assert(db.state().jobs[0].hold)
  assert(!db.state().jobs[0].qa)
})
test('Sydney DST elapsed hours remain absolute', () => {
  assert.equal(dueAt('2026-10-04T01:30:00+10:00', 1), '2026-10-03T16:30:00.000Z')
})
test('restart, live SQLite backup, new restore and overwrite refusal', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'toyota-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, 'initial.sqlite'),
    copy = join(dir, 'copy.sqlite'),
    restored = join(dir, 'restored.sqlite')
  const { db, save } = setup(t, 3, {}, file)
  save(profile)
  save(screen, 'm1')
  save(start, 'm1')
  save(screen, 'm2')
  save({ action: 'retention', at, v: 7.8, hours: 24, temp: 21, group: 'test' }, 'm2')
  save({ action: 'hold', reason: 'uncertain' }, 'm3')
  save({ ...job, name: 'Synthetic restore build', start: 'built' })
  save({ action: 'add', rows: rows(28).map((row) => ({ ...row, source: 'Synthetic restore source', serial: 'RESTORE-' + row.serial })) }, undefined, 'j2')
  save(review, undefined, 'j2')
  save({ ...actual, ids: Array.from({ length: 28 }, (_, i) => 'm' + (i + 4)) }, undefined, 'j2')
  save({ ...qa, build: 'Synthetic restore build evidence' }, undefined, 'j2')
  const expected = db.state()
  assert.equal((await snapshot(file, copy)).occupied, 1)
  assert.equal(verify(file).digest, restore(copy, restored).digest)
  assert.throws(() => restore(copy, restored))
  for (const path of [file, restored]) {
    const reopened = openStore(path)
    assert.deepEqual(reopened.state(), expected)
    assert.match(csv(reopened.state()), /uncertain/)
    reopened.close()
  }
})
test('HTTP assets, input checks, state, cross-origin refusal and SQLite download', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'http-'))
  const server = service(join(dir, 'db.sqlite'))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => {
    server.close()
    rmSync(dir, { recursive: true, force: true })
  })
  const url = 'http://127.0.0.1:' + server.address().port
  for (const path of ['/', '/ui.mjs', '/domain.mjs', '/theme.css', '/health'])
    assert.equal((await fetch(url + path)).status, 200)
  assert.equal((await fetch(url + '/private/history.json')).status, 404)
  const req = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Workshop': '1' },
    body: JSON.stringify({ token: crypto.randomUUID(), version: 0, command: job }),
  }
  assert.equal(
    (
      await fetch(url + '/api/action', {
        ...req,
        headers: { ...req.headers, origin: 'https://wrong.invalid' },
      })
    ).status,
    403,
  )
  assert.equal((await fetch(url + '/api/action', req)).status, 200)
  assert.equal((await (await fetch(url + '/api/state')).json()).state.version, 1)
  let revision = 1
  const post = async (command, status = 200) => {
    const response = await fetch(url + '/api/action', {
      ...req,
      body: JSON.stringify({ version: revision, token: crypto.randomUUID(), command: { job: 'j1', ...command } }),
    })
    assert.equal(response.status, status)
    const result = await response.json()
    if (response.ok) revision = result.state.version
    return result
  }
  await post({ action: 'add', rows: [{ label: 'Training A', source: 'Synthetic lot', location: 'Shelf' }] })
  const pending = await post({ ...review, direction: '' })
  assert.equal(pending.state.jobs[0].review.direction, '')
  await post(plan, 400)
  const external = {
    ...screen, id: 'm1', action: 'externalScreen', source: 'Synthetic report A',
    method: 'Fixture comparison method', instrument: 'Synthetic instrument',
    uncertainty: 'Training example', status: 'observation',
  }
  assert.equal((await post(external)).state.modules[0].screen, null)
  await post({ ...external, status: 'comparable', source: '' }, 400)
  const recorded = await post({ ...external, status: 'comparable' })
  assert.equal(recorded.state.modules[0].screen.external.source, external.source)
  assert.equal(recorded.state.modules[0].grade, 'pending')
  const log = await (await fetch(url + '/api/audit')).json()
  assert.equal(log.revision, revision)
  assert.deepEqual(log.events.map((e) => e.revision), Array.from({ length: revision }, (_, i) => i + 1))
  assert.equal(log.events.at(-1).command.source, external.source)
  assert.equal(log.events.at(-1).command.status, 'comparable')
  const backup = await fetch(url + '/api/backup')
  assert.equal(
    Buffer.from(await backup.arrayBuffer())
      .subarray(0, 15)
      .toString(),
    'SQLite format 3',
  )
})

test('fault route saves block evidence, validates 14 readings and keeps isolation independent', (t) => {
  const { db, save } = setup(t, 2, { start: 'fault', fault: 'P0AA6-612' })
  const record = {
    action: 'diagnostic',
    block: 1,
    source: 'Fake pack',
    codes: 'P0AA6-612',
    context: 'simulation',
  }
  assert.throws(() => save({ ...record, volts: [16, 16] }))
  save({ ...record, volts: [15, ...Array(13).fill(15.25)] })
  assert.equal(db.state().jobs[0].diagnostic.spread, '250 mV')
  assert.throws(() => save(review))
  save(resolve)
  save(review)
  assert.equal(db.state().jobs[0].diagnostic.block, 1)
  assert.equal(db.state().modules[0].grade, 'pending')
})
test('current discharge survives later conditioning charge, interrupted work never substitutes mAh', (t) => {
  const { save, first } = setup(t, 1, { path: 'full' })
  save(profile)
  save(screen, 'm1')
  save(start, 'm1')
  save(end, 'm1')
  save(release, 'm1')
  save({ ...start, phase: 'charge', at: dueAt(at, 11) }, 'm1')
  save({ ...end, at: dueAt(at, 15), mah: 5900, comparable: false }, 'm1')
  assert.equal(first().capacity.mah, 5000)
  assert.equal(first().history.at(-1).details.mah, 5900)
})
test('unreviewed insulation and damage hold even with large readings', (t) => {
  const { save, first } = setup(t)
  save(
    {
      action: 'isolation',
      testV: 100,
      sense: '500',
      fuse: '490',
      points: 'mock',
      method: 'training only',
      at,
      concern: false,
    },
    'm1',
  )
  assert.ok(first().hold)
  save(resolve, 'm1')
  save({ action: 'screen', condition: 'concern', at, notes: 'physical damage' }, 'm1')
  assert.ok(first().hold)
  assert.throws(() => save(screen, 'm1'))
})
test('a method revision cannot rewrite an occupied slot or turn a time estimate into completion', (t) => {
  const { save, first } = setup(t)
  save(screen, 'm1')
  save(profile)
  save(start, 'm1')
  save({ ...profile, ref: 'Changed for next session' })
  assert.equal(first().run.profile.ref, profile.ref)
  assert.equal(first().run.finished, false)
  save({ action: 'hold', reason: 'interrupted' }, 'm1')
  assert.equal(first().run.channel, 'A1')
  assert.throws(() => save(resolve, 'm1'))
  save(release, 'm1')
  assert.ok(first().hold)
})

test('a released shelf reading stays due across Sydney clock change, channel reuse and restart', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'bench-clock-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, 'workshop.sqlite')
  const db = openStore(file)
  const post = (command) =>
    db.save({
      version: db.state().version,
      token: crypto.randomUUID(),
      command: { job: 'shelf', ...command },
    })
  const phase = { ...start, at: '2025-04-05T16:15:00+11:00' }
  const endpoint = '2025-04-06T02:15:00+11:00'
  const due = '2025-04-06T02:15:00+10:00'
  try {
    post({ action: 'add', rows: rows(9) })
    post(profile)
    for (const id of ids(9)) post({ ...screen, id, at: '2025-04-05T15:15:00+11:00' })
    channels.forEach((channel, i) => post({ ...phase, channel, id: 'm' + (i + 1) }))
    assert.throws(() => post({ ...phase, id: 'm9' }), /occupied/)
    assert.throws(() => post({ ...phase, id: 'm1', channel: 'B4' }), /Reconcile/)
    post({ ...end, id: 'm1', at: endpoint, hours: 1 })
    const replacement = { ...phase, id: 'm9', at: '2025-04-06T02:16:00+11:00' }
    assert.throws(() => post(replacement), /occupied/)
    post({ ...release, id: 'm1' })
    post(replacement)
  } finally {
    db.close()
  }
  const server = service(file)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const url = 'http://127.0.0.1:' + server.address().port + '/api/'
  const { state } = await (await fetch(url + 'state')).json()
  const original = state.modules[0]
  assert.equal(original.location, 'R2')
  assert.equal(original.run, null)
  assert.equal(original.wait.due, new Date(due).toISOString())
  assert.equal(reviewStatus(original.wait, Date.parse(endpoint)), 'Scheduled')
  assert.equal(reviewStatus(original.wait), 'Due now')
  assert.equal(state.modules.filter((item) => item.run).length, 8)
  assert.equal(state.modules[8].run.channel, 'A1')
  const record = async (time) =>
    fetch(url + 'action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Workshop': '1' },
      body: JSON.stringify({
        version: state.version,
        token: crypto.randomUUID(),
        command: { action: 'recheck', job: 'shelf', id: 'm1', at: time, v: 7.2, temp: 21, confirm: true },
      }),
    })
  assert.equal((await record('2025-04-06T02:15:00')).status, 400)
  const response = await record(due)
  assert.equal(response.status, 200)
  const saved = (await response.json()).state.modules
  assert(!saved[0].wait && !saved[0].hold)
  assert.deepEqual(saved[8].run, state.modules[8].run)
})
