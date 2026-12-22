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
