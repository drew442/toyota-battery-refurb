import test from 'node:test'
import assert from 'node:assert/strict'
import { service } from '../app/server.mjs'

test('practice uses its own store, checks session and revision, and cannot export workshop data', async (t) => {
  const app = service(':memory:')
  await new Promise((resolve) => app.listen(0, '127.0.0.1', resolve))
  t.after(() => app.close())
  const request = async (path, mode, body, status = 200) => {
    const response = await fetch('http://127.0.0.1:' + app.address().port + path, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', 'X-Workshop': mode },
      body: body && JSON.stringify(body),
    })
    assert.equal(response.status, status, path)
    return response.json()
  }
  const entry = (label) => ({
    version: 0,
    token: crypto.randomUUID(),
    command: {
      job: 'shelf',
      action: 'add',
      rows: [{ label, source: 'Training', location: 'Fictional rack' }],
    },
  })
  const live = await request('/api/action', '1', entry('Primary fixture'))
  const initial = await request('/practice/api/state', 'practice')
  assert.equal(initial.state.version, 0)
  assert.deepEqual(initial.state.modules, [])
  const demo = { ...entry('Practice only'), practice: initial.practice }
  await request('/api/action', 'practice', demo, 403)
  await request('/api/action', '1', demo, 403)
  await request('/practice/api/action', '1', demo, 403)
  await request('/practice/api/action', 'practice', entry('No session'), 410)
  const saved = await request('/practice/api/action', 'practice', demo)
  assert.equal(saved.state.modules[0].label, 'Practice only')
  const duplicate = await request('/practice/api/action', 'practice', demo)
  assert.equal(duplicate.duplicate, true)
  for (const path of ['csv', 'backup', 'audit', 'export']) {
    await request('/practice/api/' + path, 'practice', null, 404)
    await request('/api/' + path, 'practice', null, 403)
  }
  await request('/api/state', 'practice', null, 403)
  await request('/practice/api/restart', 'practice', demo, 409)
  const next = await request('/practice/api/restart', 'practice', { version: 1, practice: initial.practice })
  assert.notEqual(next.practice, initial.practice)
  await request('/practice/api/action', 'practice', demo, 410)
  const after = await request('/practice/api/state', 'practice')
  assert.deepEqual(after.state, initial.state)
  const exercise = { practice: after.practice, version: 0, exercise: 'slots' }
  await request('/api/exercise', '1', exercise, 404)
  await request('/practice/api/exercise', '1', exercise, 403)
  await request('/practice/api/exercise', 'practice', { ...exercise, practice: initial.practice }, 410)
  await request('/practice/api/exercise', 'practice', { ...exercise, exercise: 'unknown' }, 400)
  const sheet = await request('/practice/api/exercise', 'practice', exercise)
  assert.equal(sheet.state.modules.length, 20)
  assert.equal(sheet.state.jobs[0].actual, null)
  assert(sheet.state.packs[0].slots.every((slot) => slot === null))
  assert(sheet.state.modules.every((m) => !m.screen))
  await request('/practice/api/exercise', 'practice', exercise, 409)
  await request(
    '/practice/api/exercise',
    'practice',
    { ...exercise, version: sheet.state.version, exercise: 'missed' },
    409,
  )
  assert.deepEqual(await request('/practice/api/state', 'practice'), sheet)
  const clean = await request('/practice/api/restart', 'practice', {
    practice: sheet.practice,
    version: sheet.state.version,
  })
  const late = await request('/practice/api/exercise', 'practice', {
    practice: clean.practice,
    version: 0,
    exercise: 'missed',
  })
  assert.equal(late.state.modules[0].run.finished, true)
  assert(Date.parse(late.state.modules[0].wait.until) < Date.now())
  assert.equal(late.state.modules[0].hold, null)
  assert.deepEqual((await request('/api/state', '1')).state, live.state)
})

test('private mode requires the same access key for practice as for workshop records', async (t) => {
  const secret = crypto.randomUUID()
  const previous = { BENCH_KEY: process.env.BENCH_KEY, BENCH_HOST: process.env.BENCH_HOST }
  let privateService
  try {
    process.env.BENCH_HOST = 'fixture.invalid'
    process.env.BENCH_KEY = secret
    privateService = (await import('../app/server.mjs?private-fixture')).service
  } finally {
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[name]
      else process.env[name] = value
    }
  }
  const app = privateService(':memory:')
  await new Promise((resolve) => app.listen(0, '127.0.0.1', resolve))
  t.after(() => app.close())
  const base = 'http://127.0.0.1:' + app.address().port
  for (const path of ['/api/state', '/practice/api/state']) {
    const headers = { 'X-Workshop': path.includes('practice') ? 'practice' : '1' }
    assert.equal((await fetch(base + path, { headers })).status, 401)
    headers['X-Bench-Key'] = secret
    assert.equal((await fetch(base + path, { headers })).status, 200)
    headers.Origin = 'https://fixture.invalid'
    assert.equal((await fetch(base + path, { headers })).status, 200)
    headers.Origin = 'https://other.invalid'
    assert.equal((await fetch(base + path, { headers })).status, 403)
  }
})
