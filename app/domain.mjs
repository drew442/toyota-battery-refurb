// Pure workshop rules, shared by the UI and the server. The server repeats every check.
export const channels = ['A1', 'A2', 'A3', 'A4', 'B1', 'B2', 'B3', 'B4']
export const paths = { fast: 'Fast screen', full: 'Full characterisation' }
export const starts = { fault: 'Faulty pack', stock: 'Loose modules', built: 'Assembled pack' }
export const checks = {
  identity: 'Actual labels, direction, polarity and compatibility reconciled',
  preparation: 'Final preparation, comparable rested readings and state-of-charge review documented',
  hardware: 'Restraint, fixings, busbars, specified torques and terminal covers reviewed',
  sense: 'Sense harness, connectors, battery ECU and corrosion checked',
  cooling: 'Sensors, vents, fan, filter and ducting checked',
  isolation: 'Applicable insulation and interlock checks documented by qualified reviewer',
  enclosure: 'Enclosure, safeguards and remaining service checks documented',
}
export const blank = () => ({ version: 0, jobs: [], modules: [] })
export function requireThat(test, message) {
  if (!test) throw new Error(message)
}
const must = requireThat
const text = (v, name = 'Field', max = 240) => {
  must(
    typeof v === 'string' && v.trim() && v.trim().length <= max,
    name + ' is required (up to ' + max + ' characters).',
  )
  return v.trim()
}
const optional = (v) => (v == null || v === '' ? '' : text(v))
function value(v, label, min = 0, max = 1e6) {
  must(
    (typeof v === 'number' || (typeof v === 'string' && /^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(v.trim()))) &&
      Number.isFinite(+v) &&
      +v >= min &&
      +v <= max,
    'Check ' + label + ' and units.',
  )
  return Number(v)
}
const integer = (v, label, min, max) => {
  const n = value(v, label, min, max)
  must(Number.isInteger(n), label + ' needs a whole number.')
  return n
}
const one = (v, values) => {
  must(values.includes(v), 'Choose a valid option.')
  return v
}
const volt = (v) => value(v, 'module volts', 0, 15)
const temp = (v) => value(v, 'temperature (°C)', -60, 200)
const moment = (v, now, after = 0) => {
  const t = Date.parse(v)
  must(
    Number.isFinite(t) && t >= after && t <= Date.parse(now) + 60000 && /(?:Z|[+-]\d\d:\d\d)$/.test(v),
    'Check the measurement time, time zone and event order.',
  )
  return new Date(t).toISOString()
}
function norm(v) {
  return v.trim().toLowerCase()
}
export const byId = (s, id) => s.modules.find((m) => m.id === id)
export const members = (s, j) => s.modules.filter((m) => m.job === j.id)
export const inUse = (s) => s.modules.filter((m) => m.run)
export const selected = (s, j) => members(s, j).filter((m) => m.grade === 'candidate' && !m.hold && !m.run)
export const forMap = (s, j) => j.actual?.ids.map((id) => byId(s, id)) ?? []
export const isFitted = (s, m) => s.jobs.some((j) => j.actual?.ids.includes(m.id))
export const dueAt = (iso, h) => new Date(Date.parse(iso) + Math.round(3600000 * h)).toISOString()
export function pair(a, b) {
  const same = a.screen && b.screen && a.screen.group === b.screen.group
  const c = a.capacity,
    d = b.capacity,
    x = a.load,
    y = b.load
  return {
    ir: same ? +(a.screen.ir + b.screen.ir).toFixed(3) : null,
    spread: same ? Math.round(Math.abs(a.screen.v - b.screen.v) * 1000) : null,
    weak: c && d && c.group === d.group ? Math.min(c.mah, d.mah) : null,
    gap: c && d && c.group === d.group ? Math.abs(c.mah - d.mah) : null,
    sag: x && y && x.group === y.group && x.seconds === y.seconds && x.amps === y.amps ? x.sag + y.sag : null,
  }
}
export function gaps(m, j) {
  const missing = []
  if (m.hold) missing.push('resolve hold')
  if (m.run) missing.push('confirm channel release')
  if (!m.screen) missing.push('current visual, compatibility, voltage and AC resistance checks')
  if (m.wait) missing.push('pending ' + m.wait.kind + ' check')
  if (j.path === 'full') {
    if (!m.capacity) missing.push('controlled discharge')
    if (!m.retention) missing.push('charged-rest retention')
    if (!m.load) missing.push('measured load response')
  }
  return missing
}
export function unknowns(m) {
  return [
    !m.capacity && 'usable capacity',
    !m.retention && 'storage retention',
    !m.load && 'response under load',
  ].filter(Boolean)
}
export function advice(m, j) {
  if (m.hold) return 'Hold · ' + m.hold.reason
  if (m.run) return m.run.finished ? 'Confirm channel vacancy' : 'Check F6 ' + m.run.channel + ' display'
  if (m.wait) return 'Record ' + m.wait.kind + ' reading'
  if (['spare', 'reject', 'candidate'].includes(m.grade))
    return { spare: 'Spare', reject: 'Rejected', candidate: 'Reviewed for planning' }[m.grade]
  if (!m.screen) return 'Confirm label and record screen'
  if (m.grade === 'retest') return 'Review retest evidence'
  if (j.path === 'full') {
    if (!m.capacity)
      return j.profile
        ? 'Check the approved sequence and document the next phase'
        : 'Review bench settings before logging phases'
    if (!m.retention) return 'Record stabilised retention baseline'
    if (!m.load) return 'Record a controlled load result'
  }
  return 'Review for planning'
}
function dirty(j, reason) {
  if (j.plan) j.plan.stale = reason
  if (j.actual) j.actual.stale = reason
  j.qa = null
  j.followup = null
}
function touch(m, j, reason) {
  m.grade = 'pending'
  if (j.plan?.ids.includes(m.id) || j.actual?.ids.includes(m.id)) dirty(j, reason + ' · ' + m.label)
}
function reset(m) {
  Object.assign(m, {
    grade: 'pending',
    screen: null,
    capacity: null,
    retention: null,
    load: null,
    wait: null,
    run: null,
  })
}
function buildModule(s, j, v, now) {
  const label = text(v.label, 'Friendly name', 48),
    serial = optional(v.serial)
  checkIdentity(s, j, label, serial)
  const m = {
    id: 'm' + (s.modules.length + 1),
    label,
    serial,
    job: j.id,
    source: text(v.source, 'Source pack or lot'),
    origin: optional(v.origin),
    location: text(v.location, 'Location'),
    hold: null,
    history: [],
    created: now,
  }
  if (m.origin)
    must(
      !s.modules.some((x) => norm(x.source) === norm(m.source) && norm(x.origin) === norm(m.origin)),
      'Duplicate original slot in this source pack. Search for the existing module.',
    )
  reset(m)
  s.modules.push(m)
  return m
}
function checkIdentity(s, j, label, serial, skip) {
  must(!/[,\r\n]/.test(label), 'Friendly names cannot contain commas or line breaks.')
  must(
    !members(s, j).some((x) => x.id !== skip && norm(x.label) === norm(label)),
    'That friendly name is in use in this job.',
  )
  must(
    !serial || !s.modules.some((x) => x.id !== skip && x.serial && norm(x.serial) === norm(serial)),
    'Serial already recorded. Look up the existing module instead.',
  )
}
function record(m, action, now, d, j) {
  m.history.push({ action, time: now, job: j.id, label: m.label, details: structuredClone(d) })
}
function scope(s, j, ids) {
  must(
    Array.isArray(ids) && ids.length === 28 && new Set(ids).size === 28,
    'The NHW20 needs 28 distinct module IDs.',
  )
  const items = ids.map((id) => byId(s, id))
  must(
    items.every((m) => m && m.job === j.id),
    'Unknown module or wrong job.',
  )
  return items
}
function eligible(s, j, items) {
  must(j.start !== 'fault' || j.diagnostic, 'Record the original fault evidence first.')
  must(!j.hold && j.review, 'Document the service and fault review first.')
  for (const m of items) must(m.grade === 'candidate' && !gaps(m, j).length, m.label + ' needs review.')
  must(
    new Set(items.map((m) => m.screen.group)).size === 1,
    'Use a common RC3563 preparation and comparison group.',
  )
  if (j.path === 'full') {
    for (const key of ['capacity', 'load', 'retention'])
      must(
        new Set(items.map((m) => m[key].group)).size === 1,
        'Different ' + key + ' methods. Reconcile conditions before planning.',
      )
    must(
      new Set(items.map((m) => m.load.amps + '@' + m.load.seconds)).size === 1,
      'Load current or duration differs.',
    )
  }
}
function problem(target, reason, now) {
  target.hold = { reason: target.hold ? target.hold.reason + ' / ' + reason : reason, since: now }
}
function reviewHold(target, p) {
  must(target.hold, 'No open hold.')
  text(p.reviewer, 'Qualified reviewer')
  text(p.resolution, 'Findings and supporting recheck', 1000)
  text(p.ref, 'Procedure and revision')
  must(p.confirm === true, 'Confirm a qualified review has taken place.')
  target.hold = null
}
export function apply(s, p, now) {
  // The caller supplies a disposable copy inside the SQLite transaction.
  const act = text(p.action, 'Action', 32)
  if (act === 'job') {
    const j = {
      id: 'j' + (s.jobs.length + 1),
      name: text(p.name, 'Job'),
      start: one(p.start, Object.keys(starts)),
      path: one(p.path, Object.keys(paths)),
      vehicle: text(p.vehicle, 'NHW20 year / pack ID'),
      operator: text(p.operator, 'Operator'),
      fault: optional(p.fault),
      created: now,
      versions: [],
      events: [],
      hold: null,
      review: null,
      plan: null,
      actual: null,
      qa: null,
      followup: null,
      profile: null,
    }
    must(!s.jobs.some((x) => norm(x.name) === norm(j.name)), 'Choose a unique job name.')
    if (j.start === 'fault') must(j.fault, 'Enter the fault or symptoms. Record “code unknown” if necessary.')
    if (/P0AA6|P3009/i.test(j.fault) || p.concern === true)
      problem(j, 'Suspected isolation or safety issue', now)
    s.jobs.push(j)
    return j.id
  }
  const j = s.jobs.find((x) => x.id === p.job)
  must(j, 'Select a job first.')
  if (act === 'add') {
    must(Array.isArray(p.rows) && p.rows.length > 0 && p.rows.length <= 100, 'Enter 1–100 modules.')
    for (const row of p.rows) {
      const m = buildModule(s, j, row, now)
      record(m, 'registered', now, row, j)
      if (row.concern) problem(m, text(row.concern, 'Concern', 900), now)
    }
    return j.id
  }
  if (act === 'transfer') {
    const m = byId(s, p.id)
    must(
      m && m.job !== j.id && !m.run && !m.hold && !m.wait && !isFitted(s, m),
      'Only a released, unheld loose module can transfer.',
    )
    const old = s.jobs.find((x) => x.id === m.job)
    must(!old.hold, 'Review the source job hold first.')
    checkIdentity(s, j, text(p.label, 'New label', 48), m.serial, m.id)
    touch(m, old, 'Transferred')
    record(m, 'transfer out', now, { reason: text(p.reason, 'Reason'), to: j.id }, old)
    reset(m)
    Object.assign(m, { job: j.id, label: p.label.trim(), location: text(p.location, 'Location') })
    record(m, 'transfer in', now, { from: old.id }, j)
    return j.id
  }
  if (p.id) {
    const m = byId(s, p.id)
    must(m && m.job === j.id, 'Module does not belong to this job.')
    moduleAction(s, j, m, act, p, now)
    record(m, act, now, act === 'start' ? { ...p, methodSnapshot: m.run.profile } : p, j)
    return m.id
  }
  switch (act) {
    case 'hold':
      problem(j, text(p.reason, 'Reason'), now)
      dirty(j, 'Pack hold')
      j.review = null
      break
    case 'resolve':
      must(!members(s, j).some((x) => x.run), 'Reconcile all occupied channels first.')
      reviewHold(j, p)
      break
    case 'diagnostic': {
      const block = p.block ? integer(p.block, 'block', 1, 14) : null
      const volts = Array.isArray(p.volts) ? p.volts.map((v) => value(v, 'block voltage', 0, 30)) : []
      must([0, 14].includes(volts.length), 'Enter all 14 comparable block readings or leave the group blank.')
      j.diagnostic = {
        source: text(p.source, 'Original source pack'),
        codes: text(p.codes, 'Fault or symptoms'),
        block,
        volts,
        spread: volts.length ? Math.round((Math.max(...volts) - Math.min(...volts)) * 1000) + ' mV' : null,
        context: text(p.context, 'Conditions and diagnostic findings', 1000),
        at: now,
      }
      if (/P0AA6|P3009/i.test(p.codes) || p.concern === true) {
        if (!j.hold) problem(j, 'Isolation or safety concern', now)
      }
      j.review = null
      dirty(j, 'Diagnostic record updated')
      break
    }
    case 'review':
      must(j.start !== 'fault' || j.diagnostic, 'Record initial fault evidence first.')
      must(!j.hold && p.confirm === true, 'Resolve pack holds and confirm qualified review.')
      j.review = {
        ref: text(p.ref, 'Applicable Toyota service reference and revision'),
        direction: j.start === 'stock' ? optional(p.direction) : text(p.direction, 'Verified slot 1, direction and ECU mapping'),
        outcome: text(p.outcome, 'Diagnostic findings and safe scope of work', 1000),
        reviewer: text(p.reviewer, 'Reviewer'),
        at: now,
      }
      dirty(j, 'Service review updated')
      break
    case 'profile':
      must(
        !j.hold && j.review && p.confirm === true,
        'Complete service review and confirm the bench procedure.',
      )
      for (const k of [
        'ref',
        'reviewer',
        'firmware',
        'setup',
        'sequence',
        'charge',
        'discharge',
        'limits',
        'stops',
        'criteria',
      ])
        text(p[k], k, 800)
      j.profile = { ...p, at: now }
      break
    case 'path':
      j.path = one(p.path, Object.keys(paths))
      text(p.reason, 'Reason for switching path')
      for (const m of members(s, j)) m.grade = 'pending'
      dirty(j, 'Path changed')
      break
    case 'plan': {
      must(j.review?.direction, 'Confirm physical block numbering and direction before planning.')
      const items = scope(s, j, p.ids)
      eligible(s, j, items)
      must(j.start !== 'built', 'Use the actual build record for assembled packs.')
      must(p.confirm === true, 'Confirm comparison and individual exceptions.')
      const priorLocks = j.plan?.lockedSlots ?? []
      const lockedSlots = p.lockedSlots === undefined ? priorLocks :
        [...new Set(optional(p.lockedSlots).split(/[,\s]+/).filter(Boolean).map(
          (slot) => integer(slot, 'Locked slot', 1, 28),
        ))].sort((a, b) => a - b)
      const changesLock = priorLocks.some(
        (slot) => !lockedSlots.includes(slot) || j.plan.ids[slot - 1] !== p.ids[slot - 1],
      )
      must(!changesLock || p.approveLocks === true, 'Approve changes to the previously locked slots.')
      if (j.actual && JSON.stringify(j.actual.ids) !== JSON.stringify(p.ids))
        j.actual.stale = 'New proposed order differs from the recorded build'
      j.plan = {
        labels: items.map((m) => m.label),
        ids: [...p.ids],
        at: now,
        direction: j.review.direction,
        reason: text(p.reason, 'Plan review and accepted uncertainties', 1000),
        lockedSlots,
        rev: j.versions.length + 1,
        stale: null,
        path: j.path,
      }
      j.versions.push({ kind: 'plan', ...j.plan })
      j.qa = null
      j.followup = null
      break
    }
    case 'actual': {
      must(j.review?.direction, 'Confirm physical block numbering and direction before mapping.')
      const items = scope(s, j, p.ids)
      must(!items.some((m) => m.run || m.wait), 'Reconcile occupied channels and pending readings.')
      must(p.confirm === true, 'Confirm the actual physical order.')
      if (j.start !== 'built') {
        must(
          j.plan && !j.plan.stale && JSON.stringify(j.plan.ids) === JSON.stringify(p.ids),
          'Review a plan matching the actual order.',
        )
        eligible(s, j, items)
      }
      must(!j.hold && j.review, 'Document applicable service review first.')
      const old = forMap(s, j)
      const removed = old.filter((m) => !items.includes(m))
      if (removed.length) {
        const location = text(p.removedLocation, 'Confirmed location for removed modules')
        for (const m of removed) {
          reset(m)
          m.location = location
          record(m, 'removed from build', now, { layout: j.actual.rev, location }, j)
        }
      }
      j.actual = {
        labels: items.map((m) => m.label),
        ids: [...p.ids],
        at: now,
        source: text(p.source, 'Verification or build record'),
        changedBlocks: Array.from({ length: 14 }, (_, i) => i + 1).filter(
          (block) => j.actual && [2 * block - 2, 2 * block - 1].some((i) => j.actual.ids[i] !== p.ids[i]),
        ),
        direction: j.review.direction,
        rev: j.versions.length + 1,
        stale: null,
      }
      j.versions.push({ kind: 'actual', ...j.actual })
      items.forEach((m, i) => {
        m.location = j.name + ' · slot ' + (i + 1)
      })
      j.qa = null
      j.followup = null
      break
    }
    case 'qa': {
      must(
        j.review &&
          !j.hold &&
          j.actual &&
          !j.actual.stale &&
          (j.start === 'built' ||
            (j.plan && !j.plan.stale && JSON.stringify(j.plan.ids) === JSON.stringify(j.actual.ids))),
        'Confirm the current as-built layout and resolve holds first.',
      )
      must(
        forMap(s, j).every(
          (m) => !m.hold && !m.run && !m.wait && !['reject', 'retest', 'spare'].includes(m.grade),
        ),
        'Review the affected fitted module.',
      )
      if (j.start !== 'built') eligible(s, j, forMap(s, j))
      if (j.start === 'built') text(p.build, 'Prior build evidence and limitations', 1000)
      for (const key in checks) must(p[key] === true, 'Missing check · ' + checks[key])
      text(p.ref, 'Service procedure')
      text(p.reviewer, 'Reviewer')
      text(p.insulation, 'Pack-level test evidence including points, method and result', 1000)
      text(p.results, 'Checks, actual results and references', 1000)
      j.qa = { ...p, at: now, layout: j.actual.rev }
      j.followup = null
      break
    }
    case 'vehicle': {
      const fault = optional(p.fault)
      const volts = Array.isArray(p.volts) ? p.volts.map((v) => value(v, 'block voltage', 0, 30)) : []
      must(
        [0, 14].includes(volts.length),
        'Record all 14 comparable block readings or leave the group blank.',
      )
      text(p.conditions, 'Conditions and observations', 1000)
      if (fault || p.concern === true) {
        problem(j, fault || 'Vehicle check concern', now)
        dirty(j, 'Vehicle fault')
        j.review = null
      } else {
        must(j.qa && !j.hold && p.confirm === true, 'Document pre-install checks and confirm vehicle review.')
        j.followup = { ...p, volts, at: now }
      }
      p.layout = j.actual?.rev ?? null
      if (j.followup) j.followup.layout = p.layout
      break
    }
    case 'note':
      text(p.note, 'Job note', 1000)
      break
    default:
      throw Error('Unknown job action.')
  }
  j.events.push({ ...p, time: now })
  return j.id
}

function moduleAction(s, j, m, act, p, now) {
  const loose = () =>
    must(j.start !== 'built' && !isFitted(s, m), 'This module is recorded in an assembled pack.')
  const ready = () => must(j.review && !j.hold && !m.hold, 'Complete service review and resolve holds first.')
  const idle = () => must(!m.run && !m.wait, 'Reconcile the current channel or pending reading first.')
  const invalidate = () => touch(m, j, act)
  switch (act) {
    case 'rename':
      checkIdentity(s, j, text(p.label, 'Friendly name', 48), optional(p.serial), m.id)
      text(p.reason, 'Reason')
      must(!m.run && !m.wait, 'Reconcile the channel and pending readings first.')
      if (m.serial && m.serial !== optional(p.serial)) reset(m)
      m.label = p.label.trim()
      m.serial = optional(p.serial)
      invalidate()
      break
    case 'hold':
      problem(m, text(p.reason, 'Reason'), now)
      invalidate()
      break
    case 'resolve':
      must(!m.run, 'Confirm the channel is vacant before resolving the hold.')
      reviewHold(m, p)
      reset(m)
      invalidate()
      break
    case 'note':
      text(p.note, 'Observation', 1000)
      break
    case 'correct':
      idle()
      integer(p.index, 'History entry', 1, m.history.length)
      text(p.reason, 'Reason for correction')
      text(p.note, 'Corrected observation', 1000)
      reset(m)
      invalidate()
      break
    case 'externalScreen':
    case 'screen': {
      idle()
      const at = moment(p.at, now)
      const condition = one(p.condition, ['clear', 'concern'])
      let external
      if (act === 'externalScreen') {
        external = {
          source: text(p.source, 'Evidence reference'),
          instrument: text(p.instrument, 'Instrument and range'),
          method: text(p.method, 'Reported measurement method'),
          uncertainty: text(p.uncertainty, 'Uncertainty and limitations'),
          status: one(p.status, ['comparable', 'observation']),
        }
        if (condition === 'clear' && external.status === 'observation') {
          invalidate()
          break
        }
      }
      if (condition === 'concern') {
        problem(m, text(p.notes, 'Describe concern'), now)
      } else {
        ready()
        must(p.compatible === true, 'Verify physical identity, compatibility and method.')
        const v = volt(p.v),
          ir = value(p.ir, 'AC resistance in mΩ', 0, 10000)
        must(v > 0 && ir > 0, 'Zero result requires a hold or observation, not a clear screen.')
        m.screen = {
          v,
          ir,
          at,
          temp: temp(p.temp),
          group: text(p.group, 'RC3563 comparison group'),
          notes: optional(p.notes),
          ...(external ? { external } : {}),
        }
        if (!isFitted(s, m)) m.location = text(p.location, 'Physical location')
      }
      invalidate()
      break
    }
    case 'isolation': {
      text(p.points, 'Object, terminals and reference point')
      text(p.method, 'Source, configuration and duration')
      value(p.testV, 'reported test voltage', 1, 10000)
      for (const key of ['sense', 'fuse']) {
        if (!['OL', '<', '>', 'unknown'].includes(p[key])) value(p[key], 'insulation resistance in MΩ')
      }
      moment(p.at, now)
      if (
        p.concern !== false ||
        p.reviewed !== true ||
        ['sense', 'fuse'].some((k) => ['unknown', '<', '>', 'OL'].includes(p[k]) || +p[k] === 0)
      )
        problem(m, 'Insulation evidence needs qualified review', now)
      invalidate()
      break
    }
    case 'start': {
      must(j.start !== 'built', 'This job is for an assembled pack. Record existing evidence only.')
      ready()
      loose()
      idle()
      must(
        j.profile && m.screen && p.confirm === true,
        'Review setup, screening and the approved bench method first.',
      )
      must(!['reject', 'spare'].includes(m.grade), 'Return to retest first.')
      one(p.channel, channels)
      must(!inUse(s).some((x) => x.run.channel === p.channel), 'Channel is already occupied.')
      const phase = one(p.phase, ['charge', 'discharge'])
      m.run = {
        phase,
        channel: p.channel,
        start: moment(p.at, now),
        cycle: integer(p.cycle, 'Cycle', 1, 1000),
        setA: value(p.setA, 'set current', 0.001, 100),
        observedA: value(p.observedA, 'observed current', 0, 100),
        setup: text(p.setup, 'Displayed parameters'),
        profile: structuredClone(j.profile),
        finished: false,
      }
      m.location = 'F6 ' + p.channel
      if (phase === 'discharge') m.capacity = null
      m.retention = m.load = null
      invalidate()
      break
    }
    case 'end': {
      must(m.run && !m.run.finished, 'No open phase.')
      const r = m.run
      const at = moment(p.at, now, Date.parse(r.start))
      const stop = one(p.stop, ['normal', 'timeout', 'protection', 'heat', 'aborted', 'uncertain'])
      r.finished = true
      r.ended = at
      r.stop = stop
      if (stop !== 'normal') {
        problem(m, 'Interrupted or abnormal phase · ' + stop, now)
      } else {
        const a = value(p.actualA, 'actual current', 0.001, 100)
        const mah = value(p.mah, 'mAh', 0, 99999)
        const endV = volt(p.v)
        temp(p.temp)
        must(text(p.message, 'Termination message'), 'Record termination.')
        if (
          !mah ||
          !endV ||
          a !== r.setA ||
          r.observedA !== r.setA ||
          (r.phase === 'discharge' && mah > 6500)
        )
          problem(m, 'Unusual capacity, voltage or current. Reconcile the run.', now)
        if (r.phase === 'discharge' && !m.hold && !j.hold && p.comparable === true)
          m.capacity = {
            mah,
            group: text(p.group, 'Comparable discharge method') + ' / ' + a + ' A / ' + r.profile.at,
            at,
          }
        if (p.hours && !m.hold && !j.hold) {
          const hours = value(p.hours, 'wait in hours', 0.001, 10000)
          m.wait = { kind: r.phase === 'charge' ? 'cooling' : 'rebound', start: at, due: dueAt(at, hours) }
        }
      }
      invalidate()
      break
    }
    case 'release':
      must(
        m.run && (m.run.finished || m.hold || j.hold) && p.confirm === true,
        'Confirm completion or a hold and physical vacancy.',
      )
      if (!m.run.finished) problem(m, 'Unresolved phase on release', now)
      m.run = null
      m.location = text(p.location, 'Location')
      break
    case 'retention': {
      ready()
      loose()
      idle()
      const at = moment(p.at, now)
      m.retention = null
      must(volt(p.v) > 0, 'A zero baseline requires investigation.')
      m.wait = {
        kind: 'retention',
        start: at,
        due: dueAt(at, value(p.hours, 'rest hours', 0.001, 10000)),
        v: volt(p.v),
        temp: temp(p.temp),
        group: text(p.group, 'Retention method'),
      }
      invalidate()
      break
    }
    case 'recheck': {
      const w = m.wait
      must(w, 'No pending reading.')
      const at = moment(p.at, now, Date.parse(w.start))
      const v = volt(p.v)
      temp(p.temp)
      if (Date.parse(at) < Date.parse(w.due) || p.confirm !== true || !v) {
        problem(m, 'Reading early, compromised or outside the agreed window', now)
      } else if (w.kind === 'retention') {
        m.retention = { ...w, end: at, endV: v, drop: Math.round(1000 * (w.v - v)) }
      }
      m.wait = null
      invalidate()
      break
    }
    case 'cancelWait':
      must(m.wait, 'No pending check.')
      text(p.reason, 'Reason')
      m.wait = null
      m.retention = null
      invalidate()
      break
    case 'load': {
      ready()
      loose()
      idle()
      must(p.confirm === true, 'Document measured current and approved load conditions.')
      const before = volt(p.before),
        under = volt(p.under)
      m.load = {
        at: moment(p.at, now),
        group: text(p.group, 'Load, preparation and timing'),
        seconds: value(p.seconds, 'duration', 0.001, 100000),
        amps: value(p.amps, 'measured A', 0.001, 1000),
        temp: temp(p.temp),
        before,
        under,
        sag: Math.round((before - under) * 1000),
      }
      if (under <= 0 || under >= before) problem(m, 'Review loaded voltage and method', now)
      invalidate()
      break
    }
    case 'decision': {
      const grade = one(p.grade, ['candidate', 'spare', 'retest', 'reject'])
      text(p.reason, 'Reason and limitations', 1000)
      idle()
      if (grade === 'candidate') {
        ready()
        must(!gaps(m, j).length, 'Missing · ' + gaps(m, j).join(', '))
        must(p.confirm === true, 'Explicitly review individual evidence and any uncertainty.')
      }
      invalidate()
      m.grade = grade
      break
    }
    default:
      throw Error('Unknown module action.')
  }
}
