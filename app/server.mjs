import { createServer } from 'node:http'
import { readFileSync, mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { randomUUID, timingSafeEqual } from 'node:crypto'
import { csv, digest, location, openStore } from './store.mjs'
import { exerciseStore } from './practice.mjs'
import { snapshot } from '../scripts/store.mjs'

const assets = new Map([
  ['/', 'index.html'],
  ['/practice', 'index.html'],
  ['/practice/sheet', 'practice-sheet.html'],
  ['/practice-sheet.css', 'practice-sheet.css'],
  ['/practice-sheet.mjs', 'practice-sheet.mjs'],
  ['/references', 'references.html'],
  ['/ui.mjs', 'ui.mjs'],
  ['/qr.mjs', 'qr.mjs'],
  ['/vendor/jsQR.js', 'vendor/jsQR.js'],
  ['/vendor/jsQR.LICENSE.txt', 'vendor/jsQR.LICENSE.txt'],
  ['/theme.css', 'theme.css'],
  ['/domain.mjs', 'domain.mjs'],
])
const types = {
  js: 'text/javascript',
  txt: 'text/plain',
  html: 'text/html',
  mjs: 'text/javascript',
  css: 'text/css',
}
const local = ['localhost', '127.0.0.1', '[::1]']
const allowed = (process.env.BENCH_HOST || '').toLowerCase()
const key = process.env.BENCH_KEY || ''
if (allowed && (key.length < 24 || !/^[a-z0-9.-]+$/.test(allowed)))
  throw Error(
    'Set BENCH_HOST to a plain hostname and BENCH_KEY to a random secret of at least 24 characters.',
  )
function authenticate(req) {
  if (!key) return true
  const given = Buffer.from(req.headers['x-bench-key'] || '')
  const expected = Buffer.from(key)
  return given.length === expected.length && timingSafeEqual(given, expected)
}
export function service(path = location()) {
  const live = openStore(path)
  let training
  function freshPractice() {
    const next = { id: randomUUID(), store: openStore(':memory:') }
    training?.store.close()
    training = next
  }
  const practiceState = () => ({
    practice: training.id,
    exercise: training.exercise,
    state: training.store.state(),
  })
  const server = createServer(async (req, res) => {
    const send = (code, body, type = 'application/json') => {
      res.writeHead(code, { 'Content-Type': type + (type.startsWith('text') ? '; charset=utf-8' : '') })
      res.end(type === 'application/json' ? JSON.stringify(body) : body)
    }
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    )
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'no-referrer')
    try {
      const host = (req.headers.host || '').toLowerCase()
      const name = host.replace(/:\d+$/, '')
      if (!local.includes(name) && (!allowed || name !== allowed))
        return send(403, { error: 'Unrecognised host.' })
      if (
        req.headers.origin &&
        !['https://' + host, 'http://' + host].includes(req.headers.origin) &&
        !(allowed && req.headers.origin === 'https://' + allowed)
      )
        return send(403, { error: 'Cross-origin request blocked.' })
      const practice = req.url.startsWith('/practice/api/')
      const url = practice ? req.url.slice('/practice'.length) : req.url
      if (req.method === 'GET' && url === '/health') {
        live.db.prepare('SELECT revision FROM workshop WHERE id=1').get()
        return send(200, { ok: true })
      }
      if (req.method === 'GET' && assets.has(url)) {
        const file = assets.get(url)
        return send(200, readFileSync(new URL(file, import.meta.url)), types[file.split('.').pop()])
      }
      if (!authenticate(req)) return send(401, { error: 'Enter the workshop access key.' })
      if (practice) {
        if (req.headers['x-workshop'] !== 'practice')
          return send(403, { error: 'Open the practice workspace.' })
        if (req.method === 'GET' && url === '/api/state') {
          if (!training) freshPractice()
          return send(200, practiceState())
        }
        if (req.method !== 'POST' || !['/api/action', '/api/restart', '/api/exercise'].includes(url))
          return send(404, { error: 'Practice records cannot be exported.' })
      } else if (req.headers['x-workshop'] === 'practice') {
        return send(403, { error: 'Practice is separate from workshop records.' })
      }
      if (req.method === 'GET') {
        const store = live
        if (url === '/api/state') return send(200, { state: store.state() })
        if (url === '/api/audit') return send(200, store.audit())
        if (url === '/api/export') return send(200, { format: 1, state: store.state() })
        if (url === '/api/csv') return send(200, csv(store.state()), 'text/csv')
        if (url === '/api/backup') {
          const dir = mkdtempSync(join(tmpdir(), 'bench-'))
          try {
            const file = join(dir, 'copy.sqlite')
            await snapshot(path, file)
            const data = readFileSync(file)
            res.setHeader('X-Backup-SHA256', digest(data))
            return send(200, data, 'application/octet-stream')
          } finally {
            rmSync(dir, { recursive: true, force: true })
          }
        }
      }
      if (req.method === 'POST' && (url === '/api/action' || practice)) {
        if (
          req.headers['content-type'] !== 'application/json' ||
          req.headers['x-workshop'] !== (practice ? 'practice' : '1')
        )
          return send(415, { error: 'Use the workshop form.' })
        const chunks = []
        let size = 0
        for await (const c of req) {
          if ((size += c.length) > 2000000) return send(413, { error: 'Submission too large.' })
          chunks.push(c)
        }
        try {
          const input = JSON.parse(Buffer.concat(chunks).toString())
          if (!practice) {
            if (Object.hasOwn(input, 'practice')) return send(403, { error: 'Wrong workspace.' })
            return send(200, live.save(input))
          }
          if (!training || input.practice !== training.id)
            return send(410, { error: 'Practice restarted. Reload to open the new session.' })
          if (url === '/api/exercise') {
            if (input.version !== 0 || training.store.state().version !== 0)
              return send(409, { error: 'Practice already has records. Refresh to continue.' })
            const next = exerciseStore(input.exercise)
            training.store.close()
            training.store = next
            training.exercise = input.exercise
            return send(200, practiceState())
          }
          if (url === '/api/restart') {
            if (input.version !== training.store.state().version)
              return send(409, { error: 'Practice changed. Refresh before starting over.' })
            freshPractice()
            return send(200, { practice: training.id })
          }
          return send(200, training.store.save(input))
        } catch (error) {
          const message = error.code ? 'Database write failed. Verify the stored record.' : error.message
          return send(message.includes('Another tab') ? 409 : 400, { error: message })
        }
      }
      return send(404, { error: 'Not found.' })
    } catch (error) {
      console.error(error.message)
      if (!res.headersSent) send(500, { error: 'Request failed. Check the workshop log.' })
    }
  })
  server.once('close', () => {
    training?.store.close()
    live.close()
  })
  return server
}
if (import.meta.main) {
  const server = service()
  const port = Number(process.env.PORT || 8787)
  server.listen(port, process.env.HOST || '127.0.0.1', () =>
    console.log('Workshop listening on port ' + port),
  )
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close())
}
