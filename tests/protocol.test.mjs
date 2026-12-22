import test from 'node:test'
import assert from 'node:assert/strict'
import { service } from '../app/server.mjs'
import {
  members,
  selected,
  comparisonGroups,
  checkComparison,
  faultPositions,
  reviewStatus,
  dischargeTrend,
  protocolStep,
  suggestOrder,
} from '../app/domain.mjs'

// Synthetic phases only. Times are relative to the observed start.
const at = (minute) => new Date(Date.UTC(2025, 1, 1, 0, minute)).toISOString()
const method = {
  action: 'profile',
  ref: 'Fictional trial',
  firmware: 'Synthetic',
  setup: 'Training fixture',
  sequence: 'Simulation',
  charge: 'Simulated input',
  discharge: 'Simulated output',
  limits: 'Training limits',
  stops: 'Fixture endpoint',
  criteria: 'Synthetic comparison',
  order: 'CD',
  cycles: 2,
}
const start = (phase, cycle, time) => ({
  action: 'start',
  id: 'm1',
  phase,
  cycle,
  at: at(time),
  channel: 'B3',
  setA: 1,
  observedA: 1,
  setup: 'Training fixture',
})
const end = (time, mah) => ({
  action: 'end',
  id: 'm1',
  at: at(time),
  stop: 'normal',
  message: 'Fixture stop',
  v: 7,
  temp: 22,
  actualA: 1,
  mah,
  comparable: true,
  group: 'Synthetic',
})
const release = { action: 'release', id: 'm1', confirm: true, location: 'Test rack' }
const recheck = (time) => ({ action: 'recheck', id: 'm1', at: at(time), v: 7, temp: 22, confirm: true })

async function workshop(t) {
  const server = service(':memory:')
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  let version = 0
  const post = async (command, status = 200, error) => {
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Workshop': '1' },
      body: JSON.stringify({ token: crypto.randomUUID(), version, command: { job: 'shelf', ...command } }),
    })
    const result = await response.json()
    assert.equal(response.status, status, result.error || command.action)
    if (error) assert.match(result.error, error)
    if (response.ok) version = result.state.version
    return result.state
  }
  await post({ action: 'add', rows: [{ label: 'A', location: 'Rack', source: 'Trial' }] })
  await post({
    action: 'screen',
    id: 'm1',
    compatible: true,
    condition: 'clear',
    group: 'Training',
    at: at(0),
    v: 7.5,
    ir: 7,
    temp: 22,
    location: 'Rack',
  })
  return post
}

test('registration batches stay distinct even with identical source and supplied batch IDs', async (t) => {
  const post = await workshop(t)
  const row = (label) => ({ label, location: 'Rack', source: 'Trial', batchId: 'm1' })
  await post({ action: 'add', rows: [row('B'), row('C')] })
  const state = await post({ action: 'add', rows: [row('D'), row('E')] })
  assert.deepEqual(
    state.modules.map((m) => m.batchId),
    ['m1', 'm2', 'm2', 'm4', 'm4'],
  )
})

test('structured F6 order and frozen method survive edits, compare delivered output only', async (t) => {
  const post = await workshop(t)
  await post(method)
  await post(start('discharge', 1, 0), 400)
  await post(start('charge', 1, 0))
  await post({ ...method, ref: 'Replacement revision' })
  await post(end(360, 6000))
  const first = await post(release)
  assert.equal(first.modules[0].capacity, null)
  const next = protocolStep(first.modules[0], first.shelf)
  assert.equal(next.profile.ref, method.ref)
  assert.equal(next.phase, 'discharge')
  await post(start('discharge', 1, 200), 400)
  await post(start('discharge', 2, 361), 400)
  await post({ action: 'decision', id: 'm1', grade: 'candidate', reason: 'Test' }, 400)
  await post({ action: 'pack', name: 'Training', size: 21 })
  await post({ action: 'place', id: 'm1', packId: 'p1', slot: 1 }, 400)
  await post(start('discharge', 1, 361))
  await post(end(652, 4850))
  await post(release)
  await post(start('charge', 2, 660))
  await post(end(1020, 6000))
  await post(release)
  await post(start('discharge', 2, 1021))
  await post(end(1324, 5050))
  const final = await post(release)
  assert.equal(dischargeTrend(final.modules[0]).gain, 200)
  assert.equal(protocolStep(final.modules[0], final.shelf).complete, true)
  await post(start('charge', 1, 1330), 400)
  const repeat = await post({ ...start('charge', 1, 1330), restart: true })
  assert.equal(repeat.modules[0].run.profile.ref, 'Replacement revision')
  const stopped = await post({ action: 'end', id: 'm1', at: at(1340), stop: 'timeout' })
  assert.equal(dischargeTrend(stopped.modules[0]), null)
  assert(stopped.modules[0].hold)
})

test('as-found discharge and late review persist without comparison credit', async (t) => {
  const post = await workshop(t)
  await post({ ...method, order: 'DD' }, 400)
  await post({ ...method, reviewMin: 30, reviewMax: 30 }, 400)
  await post({ ...method, order: 'DC', reviewMin: 30, reviewMax: 60 })
  await post(start('discharge', 1, 0))
  await post({ ...end(300, 5000), hours: 10 })
  const first = await post(release)
  assert.equal(first.modules[0].capacity, null)
  assert.equal(first.modules[0].wait.due, at(330))
  assert.equal(first.modules[0].wait.until, at(360))
  await post(start('charge', 1, 360), 400)
  await post(recheck(360))
  await post(start('charge', 1, 330), 400)
  await post(start('charge', 1, 360))
  await post(end(720, 6000))
  await post(release)
  const late = await post(recheck(781))
  assert(late.modules[0].hold)
  assert.equal(late.modules[0].history.at(-1).details.at, at(781))
  await post(start('discharge', 2, 790), 400)
})

test('a held phase keeps its pending observation until explicitly reconciled', async (t) => {
  const post = await workshop(t)
  await post({ ...method, reviewMin: 30, reviewMax: 60 })
  await post(start('charge', 1, 0))
  await post(end(300, 5000))
  await post(release)
  const held = await post({ action: 'hold', id: 'm1', reason: 'Synthetic incident' })
  const w = held.modules[0].wait
  assert.equal(reviewStatus(w, Date.parse(at(329))), 'Scheduled')
  assert.equal(reviewStatus(w, Date.parse(at(330))), 'Due now')
  assert.equal(reviewStatus(w, Date.parse(at(360))), 'Due now')
  assert.equal(reviewStatus(w, Date.parse(at(361))), 'Window missed')
  const resolve = { action: 'resolve', id: 'm1', resolution: 'Synthetic review' }
  await post(resolve, 400)
  const early = await post(recheck(329))
  assert.match(early.modules[0].hold.reason, /Synthetic incident.*early/)
  assert.equal(early.modules[0].wait, null)
  const resolved = await post(resolve)
  assert.equal(resolved.modules[0].history.at(-2).details.at, at(329))
  assert.equal(resolved.modules[0].screen, null)
})

test('abandoning a sequence retains phase history and removes its provisional capacity', async (t) => {
  const post = await workshop(t)
  await post({ ...method, order: 'D' })
  await post(start('discharge', 1, 0))
  await post(end(300, 5000))
  const cancel = { action: 'cancelProtocol', id: 'm1', reason: 'Changed trial' }
  await post(cancel, 400)
  await post(release)
  const result = await post(cancel)
  assert.equal(result.modules[0].capacity, null)
  assert.equal(result.modules[0].protocol, null)
  assert.equal(result.modules[0].history.find((e) => e.action === 'end').details.mah, 5000)
})

test('a recorded build can document a held module but cannot verify it', async (t) => {
  const post = await workshop(t)
  const job = 'j1'
  await post({ action: 'job', name: 'Training pack', start: 'built', size: 20, path: 'fast' })
  await post({
    action: 'add',
    job,
    rows: Array.from({ length: 20 }, (_, i) => ({
      label: 'Training ' + (i + 1),
      location: 'Training sheet',
      source: 'Fixture',
      concern: i === 6 ? 'Test hold' : '',
    })),
  })
  await post({ action: 'review', job, direction: 'Training' })
  const ids = Array.from({ length: 20 }, (_, i) => 'm' + (i + 2))
  await post({ action: 'actual', job, ids, source: 'Synthetic sheet', confirm: true })
  await post({ action: 'qa', job }, 400, /Slot 7 · Training 7 · m8 · Test hold/)
  const result = await post({ action: 'vehicle', job, fault: 'Training fault', conditions: 'Simulation' })
  assert.equal(result.jobs[0].qa, null)
  assert.equal(result.jobs[0].hold.reason, 'Training fault')
})

test('first 21-slot build review preserves prior physical positions and unpaired change', async (t) => {
  const post = await workshop(t)
  await post({ action: 'pack', name: 'Fixture', size: 21 })
  await post({ action: 'place', packId: 'p1', id: 'm1', slot: 21 })
  await post({ action: 'job', name: 'Training build', start: 'built', packId: 'p1', path: 'fast' })
  await post({
    action: 'add',
    job: 'j1',
    rows: Array.from({ length: 21 }, (_, i) => ({ label: 'T' + i, location: 'Rack', source: 'Test' })),
  })
  await post({ action: 'review', job: 'j1', direction: 'Training', confirm: true })
  const result = await post({
    action: 'actual',
    job: 'j1',
    confirm: true,
    source: 'Training sheet',
    ids: Array.from({ length: 21 }, (_, i) => 'm' + (i + 2)),
    removedLocation: 'Fixture shelf',
  })
  assert.equal(result.jobs[0].actual.changedUnpaired, true)
  assert.equal(result.jobs[0].actual.changedBlocks.length, 10)
  assert.deepEqual(result.modules[0].history.at(-1).details, {
    packId: 'p1',
    slot: 21,
    layout: null,
    location: 'Fixture shelf',
  })
})

test('batch link, reviewed vehicle map and suggestions preserve identity, locks and AC methods', async (t) => {
  const post = await workshop(t)
  const originals = Array.from({ length: 28 }, (_, i) => ({
    label: String(i + 1).padStart(2, '0'),
    serial: '000TRAIN' + i,
    location: 'Rack',
    source: 'Training originals',
    origin: String(i + 1),
  }))
  const donors = ['D08', 'D09', 'D10', 'D11'].map((label) => ({
    label,
    serial: '000' + label,
    location: 'Bin',
    source: 'Training donors',
  }))
  const shelf = await post({ action: 'add', rows: [...originals, ...donors] })
  assert.equal(shelf.modules.length, 33)
  assert.equal(shelf.modules[8].label, '08')
  assert.equal(shelf.modules[29].serial, '000D08')
  await post({ action: 'add', rows: [{ ...donors[0], label: 'duplicate' }] }, 400)
  await post({ action: 'job', name: 'Training', start: 'stock', size: 28, path: 'fast' })
  const ids = shelf.modules.slice(1, 29).map((m) => m.id)
  const job = 'j1'
  await post({ action: 'linkStock', job, ids: [...ids, ids[0]] }, 400)
  const linked = await post({ action: 'linkStock', job, ids })
  assert.deepEqual(linked.jobs[0].moduleIds, ids)
  const map = ids.map((_, i) => 28 - i)
  const review = {
    action: 'review',
    job,
    direction: 'Test end',
    blockMap: map.join(','),
    ref: 'Training diagram',
  }
  await post({ ...review, ref: '' }, 400)
  await post({ ...review, blockMap: '1,2,2' }, 400)
  await post(review)
  const external = {
    action: 'externalScreen',
    job,
    source: 'Training',
    method: 'Training AC',
    instrument: 'Fictional',
    uncertainty: 'Synthetic',
    status: 'comparable',
    condition: 'clear',
    alternative: true,
    qualification: 'Test method A',
    frequencyHz: 1000,
    at: at(0),
    group: 'Test',
    location: 'Rack',
    ir: 7,
    temp: 22,
  }
  const grade = { action: 'decision', job, grade: 'candidate', reason: 'Synthetic review' }
  await post({ ...external, id: ids[0], v: 7, qualification: '' }, 400)
  let mixed
  for (const [i, id] of ids.entries()) {
    await post({ ...external, id, v: 7 + i / 100, frequencyHz: i === 0 ? 500 : 1000 })
    mixed = await post({ ...grade, id })
  }
  const packJob = mixed.jobs[0]
  const summary = comparisonGroups(selected(mixed, packJob), packJob)
  assert.equal(summary.largest, 27)
  assert.deepEqual(summary.differences, ['AC method'])
  assert.equal(summary.groups[1].items[0].id, ids[0])
  const evidence = mixed.modules[28].history.at(-1).details.basis
  assert.equal(evidence.path, 'fast')
  assert.equal(evidence.comparison.count, 27)
  assert.equal(evidence.comparison.deltaMv, 130)
  assert.deepEqual(evidence.unknown, ['usable capacity', 'storage retention', 'response under load'])
  const plan = { action: 'plan', job, ids, lockedSlots: '28', reason: 'Training', confirm: true }
  await post(plan, 400)
  await post({ ...external, id: ids[0], v: 7 })
  await post({ ...grade, id: ids[0] })
  const state = await post(plan)
  assert.deepEqual(state.modules[28].history.at(-1).details.basis, evidence)
  assert.equal(comparisonGroups(selected(state, state.jobs[0]), state.jobs[0]).largest, 28)
  const order = suggestOrder(state, state.jobs[0], ids)
  assert.equal(order[27], ids[27])
  assert.equal(order[26], ids[26])
  assert.equal(order[25], ids[0])
  assert.deepEqual(new Set(order), new Set(ids))
  assert.deepEqual(state.jobs[0].plan.ids, ids)
  await post({ ...plan, ids: order })
  const swapped = [...order]
  ;[swapped[0], swapped[27]] = [swapped[27], swapped[0]]
  await post({ action: 'actual', job, ids: swapped, source: 'Simulation', confirm: true }, 400)
  const actual = await post({ action: 'actual', job, ids: order, source: 'Simulation', confirm: true })
  assert.deepEqual(actual.packs[0].blockMap, map)
  assert.deepEqual(actual.jobs[0].actual.blockMap, map)
})

test('fault evidence keeps the opening IDs and the verified vehicle revision distinct', async (t) => {
  const post = await workshop(t)
  const job = 'j1'
  await post({ action: 'job', start: 'built', name: 'Mock build', size: 21, path: 'fast' })
  await post({
    action: 'add',
    job,
    rows: Array.from({ length: 22 }, (_, i) => ({
      label: 'S' + i,
      source: 'Synthetic lot',
      location: 'Test',
    })),
  })
  const map = Array.from({ length: 21 }, (_, i) => 21 - i)
  const review = {
    action: 'review',
    job,
    direction: 'Synthetic end',
    ref: 'Training map',
    blockMap: map.join(','),
  }
  const initial = await post(review)
  const ids = initial.jobs[0].moduleIds.slice(0, 21)
  const actual = { action: 'actual', job, ids, confirm: true, source: 'Test' }
  await post(actual)
  await post({
    action: 'job',
    start: 'fault',
    packId: 'p1',
    name: 'Training repair',
    fault: 'Synthetic symptom',
    path: 'fast',
  })
  const diagnostic = {
    action: 'diagnostic',
    job: 'j2',
    source: 'Other pack text',
    codes: 'Training',
    context: 'Simulated',
    block: 1,
  }
  await post({ ...diagnostic, block: 0 }, 400)
  const before = await post(diagnostic)
  assert.deepEqual(faultPositions(before.jobs[1], 1), [])
  await post({ ...review, job: 'j2' })
  const replaced = ids.with(20, initial.jobs[0].moduleIds[21])
  await post({ ...actual, ids: replaced, removedLocation: 'Training shelf' })
  const vehicle = { action: 'vehicle', job, conditions: 'Synthetic', block: 1 }
  await post({ ...vehicle, block: 11 }, 400)
  const result = await post(vehicle)
  const [build, repair] = result.jobs
  assert(build.hold && !build.followup)
  assert.deepEqual(faultPositions(repair, 1), [
    { slot: 21, id: ids[20] },
    { slot: 20, id: ids[19] },
  ])
  const event = build.events.at(-1)
  assert.equal(event.layout, 2)
  assert.deepEqual(faultPositions(build, 1, event), [
    { slot: 21, id: replaced[20] },
    { slot: 20, id: ids[19] },
  ])
  const repeated = await post({ ...vehicle, layout: 1 })
  const stale = repeated.jobs[0].events.at(-1)
  assert.equal(stale.layout, null)
  assert.deepEqual(faultPositions(repeated.jobs[0], 1, stale), [])
})

test('an unplaced build-sheet entry stays off the shelf across links and deletion until a move', async (t) => {
  const post = await workshop(t)
  await post({ action: 'job', start: 'built', path: 'fast', name: 'Training pack', size: 21 })
  const id = 'm2'
  const registered = await post({
    action: 'add',
    job: 'j1',
    rows: [{ label: 'Sheet entry', location: 'Synthetic build', source: 'Test' }],
  })
  assert.deepEqual(
    members(registered, registered.shelf).map((m) => m.id),
    ['m1'],
  )
  const screen = {
    action: 'screen',
    id,
    at: at(0),
    condition: 'clear',
    v: 7.5,
    ir: 9,
    temp: 20,
    location: 'Test rack',
    group: 'Test',
  }
  await post(screen, 400)
  await post({ action: 'job', start: 'single', path: 'fast', moduleId: id, name: 'Training investigation' })
  await post({ ...screen, job: 'j2' }, 400)
  await post({ action: 'deleteJob', job: 'j1' })
  await post({ action: 'note', id, note: 'Training record preserved' })
  await post(screen, 400)
  await post({ action: 'place', id, packId: 'shelf', location: 'Test rack' })
  const moved = await post(screen)
  assert.equal(members(moved, moved.shelf).length, 2)
  assert.equal(moved.modules[1].screen.ir, 9)
})

test('Full grouping checks all three method groups and measured load conditions', () => {
  const a = {
    grade: 'candidate',
    screen: { group: 'A' },
    capacity: { group: 'D' },
    retention: { group: 'R' },
    load: { group: 'L', amps: 2, seconds: 4 },
  }
  const full = { path: 'full' }
  for (const [measurement, field, value, description] of [
    ['capacity', 'group', 'other', 'Discharge'],
    ['retention', 'group', 'other', 'Retention'],
    ['load', 'group', 'other', 'Load method'],
    ['load', 'amps', 3, 'Load current'],
    ['load', 'seconds', 5, 'Load duration'],
  ]) {
    const b = structuredClone(a)
    b[measurement][field] = value
    assert.deepEqual(comparisonGroups([a, b], full).differences, [description])
    assert.throws(() => checkComparison([a, b], full), new RegExp(description))
    assert.equal(comparisonGroups([a, b], { path: 'fast' }).largest, 2)
  }
})
