import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { createHash } from 'node:crypto'
import { apply, blank, inventoryState, requireThat } from './domain.mjs'

export const location = () => join(process.env.DATA_DIR || 'data', 'bench.sqlite')
export const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')

export function openStore(path = location()) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
  const db = new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=4000; PRAGMA foreign_keys=ON; PRAGMA synchronous=FULL;')
  const version = db.prepare('PRAGMA user_version').get().user_version
  requireThat(
    version === 0 || version === 1,
    'Unsupported database version. Preserve a copy and review the migration.',
  )
  if (version === 0) {
    db.exec(`BEGIN IMMEDIATE;
      CREATE TABLE workshop(id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, body TEXT NOT NULL);
      CREATE TABLE events(revision INTEGER PRIMARY KEY, token TEXT UNIQUE NOT NULL, at TEXT NOT NULL, command TEXT NOT NULL);
      CREATE TABLE identity(id TEXT PRIMARY KEY, serial TEXT UNIQUE, job TEXT NOT NULL, label TEXT NOT NULL, UNIQUE(job,label));
      CREATE TABLE channels(channel TEXT PRIMARY KEY, module TEXT UNIQUE NOT NULL REFERENCES identity(id));
      PRAGMA user_version=1;`)
    db.prepare('INSERT INTO workshop VALUES(1,0,?)').run(JSON.stringify(blank()))
    db.exec('COMMIT')
  }
  const state = () =>
    inventoryState(JSON.parse(db.prepare('SELECT body FROM workshop WHERE id=1').get().body))
  function save({ version, token, command }, now = new Date().toISOString()) {
    requireThat(typeof token === 'string' && /^[a-zA-Z0-9-]{8,80}$/.test(token), 'Missing submission ID.')
    requireThat(command && typeof command === 'object' && !Array.isArray(command), 'Invalid command.')
    const raw = JSON.stringify(command)
    db.exec('BEGIN IMMEDIATE')
    try {
      const dup = db.prepare('SELECT command FROM events WHERE token=?').get(token)
      const s = state()
      if (dup) {
        requireThat(dup.command === raw, 'Submission ID already used.')
        db.exec('COMMIT')
        return { state: s, duplicate: true }
      }
      requireThat(version === s.version, 'Another tab saved first. Refresh before re-entering your change.')
      const focus = apply(s, command, now)
      s.version++
      db.exec('DELETE FROM channels; DELETE FROM identity')
      const identity = db.prepare('INSERT INTO identity VALUES(?,?,?,?)')
      const occupy = db.prepare('INSERT INTO channels VALUES(?,?)')
      for (const m of s.modules) {
        identity.run(m.id, m.serial.toLowerCase() || null, m.job, m.label.toLowerCase())
        if (m.run) occupy.run(m.run.channel, m.id)
      }
      db.prepare('INSERT INTO events VALUES(?,?,?,?)').run(s.version, token, now, raw)
      db.prepare('UPDATE workshop SET body=?,revision=? WHERE id=1').run(JSON.stringify(s), s.version)
      db.exec('COMMIT')
      return { state: s, focus }
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }
  function audit() {
    const entries = db.prepare('SELECT revision, at, command FROM events ORDER BY revision').all()
    return {
      format: 'module-bench-events-v1',
      revision: entries.at(-1)?.revision ?? 0,
      events: entries.map(({ revision, at, command }) => ({ revision, at, command: JSON.parse(command) })),
    }
  }
  return { db, state, save, audit, close: () => db.close() }
}
export function verify(path) {
  requireThat(existsSync(path), 'File missing')
  const db = new DatabaseSync(path, { readOnly: true })
  try {
    requireThat(db.prepare('PRAGMA user_version').get().user_version === 1, 'Wrong backup version')
    requireThat(
      db.prepare('PRAGMA integrity_check').get().integrity_check === 'ok',
      'SQLite integrity failure',
    )
    const row = db.prepare('SELECT * FROM workshop WHERE id=1').get()
    const s = JSON.parse(row.body)
    const count = (table) => db.prepare('SELECT COUNT(*) AS n FROM ' + table).get().n
    requireThat(
      s.version === row.revision &&
        count('events') === s.version &&
        s.modules.length === count('identity') &&
        count('channels') === s.modules.filter((m) => m.run).length &&
        !db.prepare('PRAGMA foreign_key_check').get(),
      'Inconsistent backup',
    )
    return {
      version: s.version,
      jobs: s.jobs.length,
      modules: s.modules.length,
      occupied: count('channels'),
      digest: digest(row.body),
    }
  } finally {
    db.close()
  }
}
export function csv(s) {
  const quote = (x) => {
    const v = String(x ?? '')
    return '"' + (/^\s*[=+@-]/.test(v) ? "'" : '') + v.replaceAll('"', '""') + '"'
  }
  const rows = [['id', 'job', 'label', 'serial_now', 'recorded_utc', 'event', 'details_json']]
  for (const m of s.modules)
    for (const e of m.history)
      rows.push([m.id, e.job, e.label, m.serial, e.time, e.action, JSON.stringify(e.details)])
  for (const j of [s.shelf, ...s.jobs, ...s.deletedJobs])
    for (const e of j.events) rows.push(['', j.id, '', '', e.time, e.action, JSON.stringify(e)])
  for (const pack of s.packs)
    for (const e of pack.events)
      rows.push([pack.id, e.job, pack.name, '', e.time, e.action || 'slots', JSON.stringify(e)])
  return rows.map((r) => r.map(quote).join(',')).join('\r\n') + '\r\n'
}
