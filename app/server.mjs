import { createServer } from 'node:http'
import { readFileSync, mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { timingSafeEqual } from 'node:crypto'
import { csv, digest, location, openStore } from './store.mjs'
import { snapshot } from '../scripts/store.mjs'

const assets = new Map([
  ['/', 'index.html'],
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
  const store = openStore(path)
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
      const url = req.url
      if (req.method === 'GET' && url === '/health') {
        store.db.prepare('SELECT revision FROM workshop WHERE id=1').get()
        return send(200, { ok: true })
      }
      if (req.method === 'GET' && assets.has(url)) {
        const file = assets.get(url)
        return send(200, readFileSync(new URL(file, import.meta.url)), types[file.split('.').pop()])
      }
      if (!authenticate(req)) return send(401, { error: 'Enter the workshop access key.' })
      if (req.method === 'GET') {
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
      if (req.method === 'POST' && url === '/api/action') {
        if (req.headers['content-type'] !== 'application/json' || req.headers['x-workshop'] !== '1')
          return send(415, { error: 'Use the workshop form.' })
        const chunks = []
        let size = 0
        for await (const c of req) {
          if ((size += c.length) > 2000000) return send(413, { error: 'Submission too large.' })
          chunks.push(c)
        }
        try {
          const input = JSON.parse(Buffer.concat(chunks).toString())
          return send(200, store.save(input))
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
  server.once('close', () => store.close())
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
