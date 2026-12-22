import test from 'node:test'
import assert from 'node:assert/strict'
import { openStore, csv } from '../app/store.mjs'
import { blockCount, members, packSizes, selected } from '../app/domain.mjs'

const time = '2026-10-12T05:00:00.000Z'
const rows = (n) =>
  Array.from({ length: n }, (_, i) => ({
    label: 'Test-' + i,
    serial: '000S' + i,
    location: 'Rack 2',
    source: 'Synthetic',
  }))
const screen = {
  action: 'screen',
  job: 'shelf',
  id: 'm1',
  at: time,
  condition: 'clear',
  v: 7.7,
  ir: 8,
  temp: 20,
  group: 'fictional',
  location: 'Rack 2',
}
const stock = { action: 'job', start: 'stock', name: 'Trial', path: 'fast' }
const move = (packId, slot, id = 'm1') => ({ action: 'place', id, packId, slot, location: 'Bin B' })
function open(t) {
  const db = openStore(':memory:')
  t.after(() => db.close())
  const save = (command) =>
    db.save({ command, version: db.state().version, token: crypto.randomUUID() }, time).state
  return { save, state: db.state, db }
}
test('loose stock has no job, vehicle, review or pack size prerequisite', (t) => {
  const { save, state } = open(t)
  save({ action: 'add', job: 'shelf', rows: rows(105) })
  save(screen)
  const s = save({
    action: 'decision',
    job: 'shelf',
    id: 'm1',
    grade: 'candidate',
    reason: 'Fictional comparison',
  })
  assert.deepEqual(s.packs, [])
  assert.deepEqual(s.jobs, [])
  assert.equal(members(s, s.shelf).length, 105)
  assert.equal(selected(s, s.shelf).length, 1)
  assert.throws(
    () => save({ action: 'add', job: 'shelf', rows: [{ ...rows(1)[0], label: 'Different' }] }),
    /Serial/,
  )
  assert.equal(state().modules.length, 105)
  save({ action: 'path', job: 'shelf', path: 'full' })
  assert.equal(selected(state(), state().shelf).length, 0)
  assert.equal(state().modules[0].screen.ir, 8)
})
test('job links are independent, reusable and reversible without losing a module', (t) => {
  const { save, state } = open(t)
  save({ action: 'add', job: 'shelf', rows: rows(2) })
  save(screen)
  save({ ...stock, start: 'single', moduleId: 'm1' })
  save({ ...stock, name: 'Another' })
  save({ action: 'link', job: 'j2', id: 'm1' })
  assert.throws(() => save({ action: 'link', job: 'j1', id: 'm2' }))
  assert.throws(() => save({ action: 'add', job: 'j1', rows: rows(1) }))
  assert.deepEqual(
    state().jobs.map((j) => j.moduleIds),
    [['m1'], ['m1']],
  )
  save({ action: 'deleteJob', job: 'j1' })
  assert.equal(state().jobs.length, 1)
  assert.throws(() => save({ action: 'note', job: 'j1', note: 'stale' }))
  save({ ...stock, name: 'Third' })
  const s = save({ action: 'restoreJob', job: 'j1' })
  assert.deepEqual(
    s.jobs.map((j) => j.id),
    ['j2', 'j3', 'j1'],
  )
  assert.equal(s.modules[0].serial, '000S0')
  assert.equal(s.modules[0].screen.ir, 8)
  assert.match(csv(s), /deleteJob/)
})
test('all slot counts, paired readings and an unpaired slot without an invented block', (t) => {
  const { save, state } = open(t)
  assert.deepEqual(packSizes, [20, 21, 28, 30, 32, 34, 38, 40])
  assert.throws(() => save({ action: 'pack', size: 23, name: 'Unsupported' }))
  for (const size of packSizes) {
    const pack = save({ action: 'pack', name: 'Sample ' + size, size }).packs.at(-1)
    assert.equal(pack.slots.length, size)
    const job = save({ ...stock, name: 'Build ' + size, packId: pack.id, start: 'built' }).jobs.at(-1)
    const n = Math.floor(size / 2)
    assert.equal(blockCount(job), n)
    const p = {
      action: 'diagnostic',
      job: job.id,
      source: pack.name,
      codes: 'Mock',
      context: 'Trial',
      block: n,
      volts: Array(n).fill(15),
    }
    save(p)
    assert.throws(() => save({ ...p, block: n + 1 }))
    assert.throws(() => save({ ...p, volts: Array(n + 1).fill(15) }))
    assert.equal(state().jobs.at(-1).diagnostic.volts.length, n)
  }
})
test('moves are atomic, reject occupied slots and never clone a fitted ID', (t) => {
  const { save, state } = open(t)
  save({ action: 'add', job: 'shelf', rows: rows(2) })
  save(screen)
  for (const name of ['Left', 'Right']) save({ action: 'pack', name, size: 21 })
  save(move('p1', 21))
  save(move('p2', 1, 'm2'))
  const before = state()
  for (const cmd of [move('p2', 0), move('p2', 1), move('p2', 22), move('missing', 2), screen])
    assert.throws(() => save(cmd))
  assert.deepEqual(state(), before)
  save({ ...stock, start: 'single', moduleId: 'm1' })
  assert.throws(() => save({ ...screen, job: 'j1' }), /assembled/)
  const s = save(move('p2', 5))
  assert.equal(s.packs[0].slots[20], null)
  assert.equal(s.packs[1].slots[4], 'm1')
  assert.equal(s.packs.flatMap((p) => p.slots).filter((id) => id === 'm1').length, 1)
  save(move('shelf'))
  assert.equal(state().modules[0].location, 'Bin B')
  assert.equal(state().modules[0].screen.ir, 8)
  assert.match(csv(state()), /Bin B/)
})
test('shared pack, old job and saved layout survive deletion and a later slot change', (t) => {
  const { save, state } = open(t)
  save({ action: 'pack', name: 'Tray', size: 21 })
  save({ ...stock, start: 'built', packId: 'p1' })
  save({ action: 'add', job: 'j1', rows: rows(21) })
  save({ action: 'review', job: 'j1', direction: 'Simulation' })
  const ids = state().modules.map((m) => m.id)
  save({ action: 'actual', job: 'j1', source: 'Mock', ids, confirm: true })
  save({ ...stock, start: 'built', packId: 'p1', name: 'Second build' })
  assert.deepEqual(state().jobs[1].moduleIds, ids)
  save({ action: 'deleteJob', job: 'j1' })
  assert.deepEqual(state().packs[0].slots, ids)
  save(move('shelf'))
  const s = save({ action: 'restoreJob', job: 'j1' })
  assert.equal(s.packs[0].slots[0], null)
  assert.deepEqual(s.jobs[1].actual.ids, ids)
  assert.ok(s.jobs[1].actual.stale)
  assert.throws(() => save({ action: 'qa', job: 'j1' }), /current as-built/)
})
test('a shelf method can be copied and stays frozen while another job uses the module', (t) => {
  const { save, state } = open(t)
  save({ action: 'add', job: 'shelf', rows: rows(1) })
  save(screen)
  const method = {
    action: 'profile',
    job: 'shelf',
    provenance: 'community',
    ...Object.fromEntries(
      'ref firmware setup sequence charge discharge limits stops criteria'
        .split(' ')
        .map((key) => [key, 'Mock']),
    ),
  }
  save(method)
  save({ ...stock, start: 'single', moduleId: 'm1' })
  save({ action: 'reuseProfile', job: 'j1', sourceId: 'shelf' })
  save({
    action: 'start',
    id: 'm1',
    job: 'j1',
    channel: 'A1',
    phase: 'discharge',
    cycle: 1,
    at: time,
    setA: 1,
    observedA: 1,
    setup: 'Mock',
  })
  save({ ...method, ref: 'Different' })
  assert.equal(state().modules[0].run.profile.ref, 'Mock')
  assert.equal(state().modules[0].run.profile.provenance, 'community')
  assert.throws(() => save(move('shelf')), /active test/)
  assert.throws(() => save({ action: 'deleteJob', job: 'j1' }), /active tests/)
})
test('read a v1 workshop without changing it, then persist its links and slot map on the next save', (t) => {
  const { db, save, state } = open(t)
  save({ ...stock, start: 'built' })
  save({ action: 'add', job: 'j1', rows: rows(28) })
  const legacy = state()
  const ids = legacy.modules.map((m) => m.id)
  legacy.jobs[0].actual = { rev: 1, ids }
  for (const key of ['shelf', 'packs', 'deletedJobs']) delete legacy[key]
  for (const key of ['packId', 'size', 'moduleIds']) delete legacy.jobs[0][key]
  const raw = JSON.stringify(legacy)
  db.db.prepare('UPDATE workshop SET body=?').run(raw)
  assert.deepEqual(state().packs[0].slots, ids)
  assert.equal(db.db.prepare('SELECT body FROM workshop').get().body, raw)
  save({ action: 'note', job: 'j1', note: 'Migrated' })
  assert.deepEqual(state().jobs[0].moduleIds, ids)
  assert.equal(state().packs.length, 1)
  assert.equal(state().version, legacy.version + 1)
  assert.deepEqual(state().modules, legacy.modules)
})
test('a fault job on the same pack invalidates older build evidence without changing slot history', (t) => {
  const { state, save } = open(t)
  save({ ...stock, start: 'built', size: 20 })
  save({ action: 'add', job: 'j1', rows: rows(20) })
  save({ action: 'review', job: 'j1', direction: 'Synthetic' })
  const ids = state().modules.map((x) => x.id)
  save({ action: 'actual', job: 'j1', source: 'Synthetic', ids, confirm: true })
  const s = save({ ...stock, start: 'fault', packId: 'p1', fault: 'Mock fault', name: 'Investigation' })
  assert.ok(s.jobs[0].actual.stale)
  assert.equal(s.jobs[0].qa, null)
  assert.deepEqual(s.packs[0].slots, ids)
})
