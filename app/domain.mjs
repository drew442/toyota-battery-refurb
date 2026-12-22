// Pure workshop rules, shared by the UI and the server. The server repeats every check.
export const channels = ['A1', 'A2', 'A3', 'A4', 'B1', 'B2', 'B3', 'B4']
export const paths = { fast: 'Fast screen', full: 'Full characterisation' }
export const starts = {
  fault: 'Faulty pack',
  stock: 'Loose modules',
  single: 'Single module',
  built: 'Assembled pack',
}
export const checks = {
  identity: 'Actual labels, direction, polarity and compatibility reconciled',
  preparation: 'Final preparation, comparable rested readings and state-of-charge review documented',
  hardware: 'Restraint, fixings, busbars, specified torques and terminal covers reviewed',
  sense: 'Sense harness, connectors, battery ECU and corrosion checked',
  cooling: 'Sensors, vents, fan, filter and ducting checked',
  isolation: 'Record the insulation and interlock results',
  enclosure: 'Enclosure, safeguards and remaining service checks documented',
}
// The shelf is a work area for loose stock. It never occupies a job or a vehicle.
export const packSizes = [20, 21, 28, 30, 32, 34, 38, 40]
export const blockCount = (j) => Math.floor(j.size / 2)
export const slotOrder = (size, map) => map || Array.from({ length: size }, (_, i) => i + 1)
function reportedBlock(j, block) {
  return block == null || block === '' ? null : integer(block, 'block', 1, blockCount(j))
}
export function faultPositions(j, block, vehicle = null) {
  if (!block) return []
  const layout = vehicle
    ? j.versions.find((v) => v.kind === 'actual' && v.rev === vehicle.layout)
    : j.review || j.diagnostic?.mapping
  if (!layout?.direction) return []
  const ids = vehicle ? layout.ids : j.openingSlots
  return slotOrder(j.size, layout.blockMap)
    .slice(block * 2 - 2, block * 2)
    .map((slot) => ({ slot, id: ids?.[slot - 1] || null }))
}
function reviewedMap(j, p) {
  if (!p.blockMap) return null
  text(p.ref, 'Vehicle diagram and revision')
  const slots = text(p.blockMap, 'Slots in monitored block order', 500)
    .split(/[,\s]+/)
    .map((slot) => integer(slot, 'Physical slot', 1, j.size))
  must(
    slots.length === j.size && new Set(slots).size === j.size,
    'Enter each physical slot exactly once in monitored block order.',
  )
  return slots
}
export const packById = (s, id) => s.packs.find((p) => p.id === id)
export const fittedIn = (s, id) => s.packs.find((p) => p.slots.includes(id))
export const isFitted = (s, m) => !!fittedIn(s, m.id)
// Registration from a build sheet establishes identity only. Links and job deletion never move a module.
export function pendingPlacement(s, m) {
  const source = s.jobs.find((j) => j.id === m.job) || s.deletedJobs.find((j) => j.id === m.job)
  return (
    source?.start === 'built' &&
    !isFitted(s, m) &&
    !m.history.some((e) => ['move', 'mapped', 'removed from build'].includes(e.action))
  )
}
export const isLoose = (s, m) => !isFitted(s, m) && !pendingPlacement(s, m)
export const isBench = (j) => j.id === 'shelf' || j.start === 'single'
export const context = (s, id) => (id === 'shelf' ? s.shelf : s.jobs.find((j) => j.id === id))
export const members = (s, j) =>
  j.id === 'shelf' ? s.modules.filter((m) => isLoose(s, m)) : j.moduleIds.map((id) => byId(s, id))
function invalidatePack(s, j, reason) {
  if (!j.packId) return
  for (const other of [...s.jobs, ...s.deletedJobs]) {
    if (other !== j && other.packId === j.packId) dirty(other, reason)
  }
}
export const linked = (s, id) => s.jobs.filter((j) => j.moduleIds.includes(id))
export const physical = (s, j) => packById(s, j.packId)?.slots ?? []
export const blank = () => ({
  version: 0,
  jobs: [],
  modules: [],
  packs: [],
  deletedJobs: [],
  shelf: { id: 'shelf', name: 'Loose modules', start: 'stock', path: 'fast', profile: null, events: [] },
})

// Existing SQLite v1 snapshots are projected in memory. The next normal write saves the projection.
export function inventoryState(s) {
  if (s.shelf) return s
  Object.assign(s, { shelf: blank().shelf, packs: [], deletedJobs: [] })
  for (const j of s.jobs) {
    j.size = 28
    j.moduleIds = s.modules.filter((m) => m.job === j.id).map((m) => m.id)
    if (j.start !== 'stock' || j.plan || j.actual) {
      const pack = newPack(s, j.name, j.size, j.created)
      j.packId = pack.id
      if (j.actual) {
        pack.slots = [...j.actual.ids]
        for (const id of pack.slots)
          must(byId(s, id) && fittedIn(s, id) === pack, 'Conflicting legacy layouts.')
      }
    }
  }
  return s
}
function newPack(s, name, size, now) {
  name = text(name, 'Pack name')
  must(!s.packs.some((x) => norm(x.name) === norm(name)), 'This pack already exists. Select it in Packs.')
  const n = one(integer(size, 'pack size', 20, 40), packSizes)
  const pack = {
    id: 'p' + (s.packs.length + 1),
    name,
    size: n,
    slots: Array(n).fill(null),
    created: now,
    events: [],
  }
  s.packs.push(pack)
  return pack
}
function markAffected(s, ids, reason, except) {
  for (const other of [...s.jobs, ...s.deletedJobs]) {
    if (other !== except && ids.some((id) => other.plan?.ids.includes(id) || other.actual?.ids.includes(id)))
      dirty(other, reason)
  }
}
function writeSlots(s, pack, slots, now, job = null) {
  const changed = slots.flatMap((id, i) =>
    id === pack.slots[i] ? [] : [{ slot: i + 1, from: pack.slots[i], to: id }],
  )
  if (!changed.length) return
  const reason = pack.name + ' · changed slot ' + changed.map((e) => e.slot).join(', ')
  for (const other of [...s.jobs, ...s.deletedJobs]) {
    if (other.packId === pack.id && other !== job) dirty(other, reason)
  }
  markAffected(s, changed.flatMap((e) => [e.from, e.to]).filter(Boolean), reason, job)
  pack.events.push({ time: now, job: job?.id, changed })
  pack.slots = slots
}
function place(s, p, now) {
  const m = byId(s, p.id)
  must(m, 'Select a module.')
  must(!m.run && !m.wait, 'Finish the active test or pending reading before moving this module.')
  const old = fittedIn(s, m.id)
  const target = p.packId === 'shelf' ? null : packById(s, p.packId)
  must(p.packId === 'shelf' || target, 'Select a pack or the shelf.')
  const slot = target ? integer(p.slot, 'slot', 1, target.size) : null
  if (target) {
    must(!activeProtocol(m), 'Finish or cancel the phase sequence before fitting this module.')
    must(!target.slots[slot - 1], 'Slot occupied. Move its module first.')
    must(
      !m.hold && !s.jobs.some((j) => j.packId === target.id && j.hold),
      'Resolve the recorded issue before fitting this module.',
    )
  }
  const from = m.location
  const location = target ? target.name + ' · slot ' + slot : text(p.location, 'Shelf location')
  if (old)
    writeSlots(
      s,
      old,
      old.slots.map((id) => (id === m.id ? null : id)),
      now,
    )
  if (target) writeSlots(s, target, target.slots.with(slot - 1, m.id), now)
  m.location = location
  record(m, 'move', now, { from, location, packId: p.packId, slot }, s.shelf)
  return m.id
}
function changeJobList(s, p, now) {
  const deleting = p.action === 'deleteJob'
  const from = deleting ? s.jobs : s.deletedJobs
  const j = from.find((x) => x.id === p.job)
  must(j, 'Job not found.')
  if (deleting) {
    must(!j.hold, 'Resolve the recorded job issue first.')
    must(
      !s.modules.some(
        (m) =>
          m.run?.job === j.id ||
          m.wait?.job === j.id ||
          (activeProtocol(m) && m.protocol.job === j.id) ||
          (((m.run && !m.run.job) || (m.wait && !m.wait.job)) && m.job === j.id),
      ),
      'Finish active tests or readings in this job.',
    )
    j.deleted = now
  } else {
    if (s.jobs.some((x) => norm(x.name) === norm(j.name))) {
      const base = j.name.slice(0, 200)
      let suffix = 1
      do {
        j.name = base + ' · restored ' + suffix++
      } while (s.jobs.some((x) => norm(x.name) === norm(j.name)))
    }
    delete j.deleted
  }
  from.splice(from.indexOf(j), 1)
  j.events.push({ action: p.action, time: now })
  ;(deleting ? s.deletedJobs : s.jobs).push(j)
  return j.id
}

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
export const inUse = (s) => s.modules.filter((m) => m.run)
export const selected = (s, j) =>
  members(s, j).filter(
    (m) =>
      m.grade === 'candidate' &&
      !pendingPlacement(s, m) &&
      !gaps(m, j).length &&
      (!isFitted(s, m) || fittedIn(s, m.id).id === j.packId),
  )
export const forMap = (s, j) => j.actual?.ids.map((id) => byId(s, id)) ?? []
export function fittedIssue(s, j) {
  if (!j.actual || j.actual.stale) return null
  const items = forMap(s, j)
  const index = items.findIndex(
    (m) => m.hold || m.run || m.wait || ['reject', 'retest', 'spare'].includes(m.grade),
  )
  if (index < 0) return null
  const item = items[index]
  const reason = item.hold?.reason || (item.run || item.wait ? advice(item, j) : item.grade)
  return { id: item.id, label: 'Slot ' + (index + 1) + ' · ' + item.label + ' · ' + item.id, reason }
}
export const dueAt = (iso, h) => new Date(Date.parse(iso) + Math.round(3600000 * h)).toISOString()
const activeProtocol = (m) => m.protocol && !m.protocol.complete

// A saved sequence only checks observations. A reminder never advances a phase.
function protocolFields(p) {
  const provided = (v) => v != null && v !== ''
  if (!provided(p.order)) {
    must(![p.cycles, p.reviewMin, p.reviewMax].some(provided), 'Select the phase order first.')
    return {}
  }
  const order = one(p.order, ['CD', 'DC', 'C', 'D'])
  const cycles = integer(p.cycles, 'Number of cycles', 1, 1000)
  if (![p.reviewMin, p.reviewMax].some(provided)) return { order, cycles }
  const reviewMin = value(p.reviewMin, 'Earliest review in minutes', 0, 600000)
  const reviewMax = value(p.reviewMax, 'Latest review in minutes', reviewMin, 600000)
  must(reviewMax > reviewMin, 'The review window must end after it starts.')
  return { order, cycles, reviewMin, reviewMax }
}

export function protocolStep(m, j) {
  const active = activeProtocol(m)
  const profile = active ? m.protocol.profile : j.profile
  if (!profile?.order) return null
  const index = active ? m.protocol.completed : 0
  return {
    profile,
    phase: profile.order[index % profile.order.length] === 'C' ? 'charge' : 'discharge',
    cycle: Math.floor(index / profile.order.length) + 1,
    total: profile.cycles,
    complete: !!m.protocol?.complete,
  }
}

export function dischargeTrend(m) {
  const previous = m.previousCapacity
  const current = m.capacity
  if (m.hold || !previous || !current || previous.group !== current.group) return null
  return {
    previous: previous.mah,
    current: current.mah,
    gain: current.mah - previous.mah,
    group: current.group,
  }
}

// Older readings used the RC3563 screen. Other AC methods stay in their own groups.
export function screenKey(screen) {
  return JSON.stringify([screen.group, screen.alternative || null])
}

export function screenComparison(items, m) {
  if (!m.screen || m.hold) return null
  const key = screenKey(m.screen)
  const pool = items.filter((x) => !x.hold && x.screen && screenKey(x.screen) === key)
  if (pool.length < 2 || !pool.some((x) => x.id === m.id)) return null
  const stats = (field) => {
    const values = pool.map((x) => x.screen[field]).sort((a, b) => a - b)
    const mid = Math.floor(values.length / 2)
    return { median: (values[mid] + values[values.length - 1 - mid]) / 2, range: [values[0], values.at(-1)] }
  }
  const { median: ir, range: rangeMilliOhms } = stats('ir')
  const { median: v, range: rangeV } = stats('v')
  return {
    count: pool.length,
    medianV: v,
    medianMilliOhms: ir,
    rangeMilliOhms,
    rangeV,
    deltaMv: Math.round((m.screen.v - v) * 1000),
    deltaMilliOhms: Number((m.screen.ir - ir).toFixed(3)),
  }
}
function decisionBasis(s, j, m) {
  return {
    path: j.path,
    screen: m.screen && {
      group: m.screen.group,
      alternative: m.screen.alternative || null,
      at: m.screen.at,
      v: m.screen.v,
      ir: m.screen.ir,
      temp: m.screen.temp,
    },
    comparison: screenComparison(members(s, j), m),
    deliveredMah: m.capacity?.mah ?? null,
    retentionDropMv: m.retention?.drop ?? null,
    loadSagMv: m.load?.sag ?? null,
    unknown: unknowns(m),
  }
}

// Group the same fields that are checked again when the operator saves an order.
function comparisonFields(m, j) {
  const fields = {
    'AC group': m.screen.group,
    'AC method': m.screen.alternative || null,
  }
  if (j.path === 'full')
    Object.assign(fields, {
      Discharge: m.capacity.group,
      Retention: m.retention.group,
      'Load method': m.load.group,
      'Load current': m.load.amps,
      'Load duration': m.load.seconds,
    })
  return fields
}

export function comparisonGroups(items, j) {
  const grouped = new Map()
  for (const m of items) {
    const fields = comparisonFields(m, j)
    const key = JSON.stringify(fields)
    if (!grouped.has(key)) grouped.set(key, { fields, items: [] })
    grouped.get(key).items.push(m)
  }
  const groups = [...grouped.values()].sort((a, b) => b.items.length - a.items.length)
  const differences = Object.keys(groups[0]?.fields || {}).filter(
    (key) => new Set(groups.map((g) => JSON.stringify(g.fields[key]))).size > 1,
  )
  return { groups, differences, largest: groups[0]?.items.length || 0 }
}

export function checkComparison(items, j) {
  for (const m of items) must(m.grade === 'candidate' && !gaps(m, j).length, m.label + ' needs review.')
  const { differences } = comparisonGroups(items, j)
  must(!differences.length, 'Choose one comparison group. Differences · ' + differences.join(', '))
}

// Only arrange a complete operator selection. Preserve locked slots and the odd final slot.
export function suggestOrder(s, j, ids) {
  const items = scope(s, j, ids)
  eligible(s, j, items)
  const locked = new Set(j.plan?.lockedSlots || [])
  const order = [...ids]
  for (const slot of locked)
    must(order[slot - 1] === j.plan.ids[slot - 1], 'Restore locked slots before suggesting pairs.')
  const metric = j.path === 'full' ? (m) => m.capacity.mah : (m) => m.screen.v
  const positions = slotOrder(j.size, j.review.blockMap).slice(0, 2 * blockCount(j))
  const free = positions.filter((slot) => !locked.has(slot)).map((slot) => items[slot - 1])
  free.sort((a, b) => metric(a) - metric(b))
  // Complete partly locked pairs first, then pair neighbours in sorted order.
  for (const [index, slot] of positions.entries()) {
    const partner = positions[index ^ 1]
    if (locked.has(slot) || !locked.has(partner)) continue
    const gap = (m) => Math.abs(metric(m) - metric(items[partner - 1]))
    const original = items[slot - 1]
    const nearest = free.reduce(
      (best, m) => (gap(m) < gap(best) ? m : best),
      free.includes(original) ? original : free[0],
    )
    order[slot - 1] = nearest.id
    free.splice(free.indexOf(nearest), 1)
  }
  for (const [index, slot] of positions.entries()) {
    if (!locked.has(slot) && !locked.has(positions[index ^ 1])) order[slot - 1] = free.shift().id
  }
  return order
}

export function pair(a, b) {
  const same = a.screen && b.screen && screenKey(a.screen) === screenKey(b.screen)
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
  if (activeProtocol(m)) missing.push('finish or cancel the phase sequence')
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
export function reviewStatus(wait, time = Date.now()) {
  if (time < Date.parse(wait.due)) return 'Scheduled'
  if (wait.until && time > Date.parse(wait.until)) return 'Window missed'
  return 'Due now'
}
export function advice(m, j, state) {
  if (m.hold) return 'Hold · ' + m.hold.reason
  if (m.run) return m.run.finished ? 'Confirm channel vacancy' : 'Check F6 ' + m.run.channel + ' display'
  if (m.wait) return reviewStatus(m.wait) + ' · ' + m.wait.kind
  if (j.hold) return 'Pack on hold · review the incident record'
  if (j.start === 'built' || (state && pendingPlacement(state, m)))
    return 'Check identity against the build sheet'
  if (state && isFitted(state, m)) return 'Review the fitted module history'
  if (activeProtocol(m)) {
    const step = protocolStep(m, j)
    return 'Record ' + step.phase + ' · cycle ' + step.cycle + ' of ' + step.total
  }
  if (m.grade === 'reject') return 'Keep out of the candidate list'
  if (m.grade === 'spare') return 'Keep on the shelf'
  if (m.grade === 'candidate' && !gaps(m, j).length) return 'Available for planning'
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
  return 'Record a decision'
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
    previousCapacity: null,
    protocol: null,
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
  j.moduleIds?.push(m.id)
  return m
}
function checkIdentity(s, j, label, serial, skip) {
  must(!/[,\r\n]/.test(label), 'Friendly names cannot contain commas or line breaks.')
  must(
    !s.modules.some(
      (x) =>
        x.id !== skip &&
        norm(x.label) === norm(label) &&
        (x.job === j.id ||
          j.moduleIds?.includes(x.id) ||
          (skip && linked(s, skip).some((job) => job.moduleIds.includes(x.id)))),
    ),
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
export function checkActualOrder(j, ids) {
  if (j.start === 'built') return
  must(j.plan && !j.plan.stale, 'Review the proposed order first.')
  const changed = ids.flatMap((id, i) => (id === j.plan.ids[i] ? [] : [i + 1]))
  must(
    !changed.length,
    'Check physical slots ' + changed.join(', ') + '. Review the plan if the build differs.',
  )
}
function scope(s, j, ids) {
  must(
    Array.isArray(ids) && ids.length === j.size && new Set(ids).size === j.size,
    'Select ' + j.size + ' distinct modules.',
  )
  const items = ids.map((id) => byId(s, id))
  must(
    items.every(
      (m) =>
        m &&
        j.moduleIds.includes(m.id) &&
        (j.start === 'built' || !pendingPlacement(s, m)) &&
        (!isFitted(s, m) || fittedIn(s, m.id).id === j.packId),
    ),
    'Check the job list. Move modules from other packs to the shelf first.',
  )
  return items
}
function eligible(s, j, items) {
  must(j.start !== 'fault' || j.diagnostic, 'Record the original fault evidence first.')
  must(!j.hold && j.review, 'Record the pack fault and slot direction first.')
  checkComparison(items, j)
}
function problem(target, reason, now) {
  target.hold = { reason: target.hold ? target.hold.reason + ' / ' + reason : reason, since: now }
}
function reviewHold(target, p) {
  must(target.hold, 'No open hold.')
  text(p.resolution, 'Findings and supporting recheck', 1000)
  target.hold = null
}
export function apply(s, p, now) {
  // The caller supplies a disposable copy inside the SQLite transaction.
  const act = text(p.action, 'Action', 32)
  if (act === 'pack') return newPack(s, p.name, p.size, now).id
  if (act === 'place') return place(s, p, now)
  if (act === 'deleteJob' || act === 'restoreJob') return changeJobList(s, p, now)
  if (act === 'job') {
    const single = p.start === 'single'
    const module = single && byId(s, p.moduleId)
    must(!single || (module && !p.packId), 'Select one module for this job.')
    let pack = packById(s, p.packId)
    must(!p.packId || pack, 'Select an existing pack.')
    if (!pack && ['built', 'fault'].includes(p.start))
      pack = newPack(s, p.packName || p.name, p.size || 28, now)
    const j = {
      id: 'j' + (s.jobs.length + s.deletedJobs.length + 1),
      moduleIds: single ? [module.id] : pack?.slots.filter(Boolean) || [],
      packId: pack?.id || null,
      size: single ? null : pack?.size || one(integer(p.size || 28, 'pack size', 20, 40), packSizes),
      name: text(p.name, 'Job'),
      start: one(p.start, Object.keys(starts)),
      path: one(p.path, Object.keys(paths)),
      vehicle: optional(p.vehicle) || pack?.name || '',
      operator: optional(p.operator),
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
    if (j.start === 'fault') {
      must(j.fault, 'Enter the fault or symptoms. Record “code unknown” if necessary.')
      j.openingSlots = [...pack.slots]
    }
    if (/P0AA6|P3009/i.test(j.fault) || p.concern === true)
      problem(j, 'Suspected isolation or safety issue', now)
    if (pack) {
      pack.events.push({ action: 'job', job: j.id, time: now })
    }
    if (j.hold || j.start === 'fault') invalidatePack(s, j, 'New pack fault or hold')
    s.jobs.push(j)
    return j.id
  }
  const j = context(s, p.job)
  must(j, 'Select a job or the shelf.')
  if (isBench(j) && !p.id) {
    must(
      [
        'path',
        'profile',
        'note',
        'reuseProfile',
        ...(j.id === 'shelf' ? ['add'] : ['hold', 'resolve']),
      ].includes(act),
      'Use a pack job for this action.',
    )
  }
  if (act === 'linkStock') {
    must(!isBench(j) && Array.isArray(p.ids) && p.ids.length, 'Choose loose modules to link.')
    const stock = p.ids.map((id) => byId(s, id))
    must(
      new Set(p.ids).size === p.ids.length &&
        stock.every((m) => m && isLoose(s, m) && !j.moduleIds.includes(m.id)),
      'Select distinct loose modules outside this job.',
    )
    for (const m of stock) {
      j.moduleIds.push(m.id)
      record(m, 'linked', now, { job: j.id }, j)
    }
    return j.id
  }
  if (act === 'link') {
    const m = byId(s, p.id)
    must(m && !isBench(j) && !j.moduleIds.includes(m.id), 'Select a module outside this job.')
    j.moduleIds.push(m.id)
    record(m, 'linked', now, { job: j.id }, j)
    return m.id
  }
  if (act === 'add') {
    must(j.start !== 'single' && Array.isArray(p.rows) && p.rows.length > 0, 'Enter one or more modules.')
    // The first immutable module ID identifies this submission, even when two lots share a name.
    let batchId
    for (const row of p.rows) {
      const m = buildModule(s, j, row, now)
      batchId ??= m.id
      m.batchId = batchId
      record(m, 'registered', now, row, j)
      if (row.concern) problem(m, text(row.concern, 'Concern', 900), now)
    }
    return j.id
  }
  if (act === 'transfer') {
    const m = byId(s, p.id)
    must(
      m && m.job !== j.id && !m.run && !m.hold && !m.wait && !activeProtocol(m) && isLoose(s, m),
      'Only a released, unheld loose module can transfer.',
    )
    const old = context(s, m.job)
    must(old && !isBench(j) && !j.moduleIds.includes(m.id), 'Use the global module list to link this module.')
    must(!old.hold, 'Review the source job hold first.')
    checkIdentity(s, j, text(p.label, 'New label', 48), m.serial, m.id)
    touch(m, old, 'Transferred')
    markAffected(s, [m.id], 'Transferred')
    j.moduleIds.push(m.id)
    record(m, 'transfer out', now, { reason: text(p.reason, 'Reason'), to: j.id }, old)
    reset(m)
    Object.assign(m, { job: j.id, label: p.label.trim(), location: text(p.location, 'Location') })
    record(m, 'transfer in', now, { from: old.id }, j)
    return j.id
  }
  if (p.id) {
    const m = byId(s, p.id)
    must(m && (j.id === 'shelf' || j.moduleIds.includes(m.id)), 'Link the module to this job first.')
    moduleAction(s, j, m, act, p, now)
    if (act !== 'note') markAffected(s, [m.id], m.label + ' · ' + act, j)
    const details =
      act === 'start'
        ? { ...p, methodSnapshot: m.run.profile }
        : act === 'decision'
          ? { ...p, basis: decisionBasis(s, j, m) }
          : p
    record(m, act, now, details, j)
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
      const block = reportedBlock(j, p.block)
      const volts = Array.isArray(p.volts) ? p.volts.map((v) => value(v, 'block voltage', 0, 30)) : []
      must(
        [0, blockCount(j)].includes(volts.length),
        'Enter all ' + blockCount(j) + ' comparable block readings or leave the group blank.',
      )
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
      must(!j.hold, 'Resolve the recorded issue first.')
      j.review = {
        ref: optional(p.ref),
        blockMap: reviewedMap(j, p),
        direction:
          j.start === 'stock'
            ? optional(p.direction)
            : text(p.direction, 'Verified slot 1, direction and ECU mapping'),
        outcome: p.outcome ? text(p.outcome, 'Findings', 1000) : '',
        reviewer: optional(p.reviewer),
        at: now,
      }
      if (j.diagnostic?.block && j.review.direction) {
        const { direction, blockMap, ref, at } = j.review
        j.diagnostic.mapping = { direction, blockMap, ref, at }
      }
      dirty(j, 'Service review updated')
      break
    case 'reuseProfile': {
      const src = context(s, p.sourceId)
      must(src?.profile && src !== j, 'Select a saved method.')
      j.profile = structuredClone(src.profile)
      break
    }
    case 'profile':
      for (const k of [
        'ref',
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
      if (p.provenance) one(p.provenance, ['workshop', 'community', 'manual', 'combined'])
      j.profile = { ...p, ...protocolFields(p), at: now }
      break
    case 'path':
      j.path = one(p.path, Object.keys(paths))
      dirty(j, 'Path changed')
      break
    case 'plan': {
      must(j.review?.direction, 'Confirm physical block numbering and direction before planning.')
      const items = scope(s, j, p.ids)
      eligible(s, j, items)
      must(j.start !== 'built', 'Use the actual build record for assembled packs.')
      must(p.confirm === true, 'Confirm comparison and individual exceptions.')
      const priorLocks = j.plan?.lockedSlots ?? []
      const lockedSlots =
        p.lockedSlots === undefined
          ? priorLocks
          : [
              ...new Set(
                optional(p.lockedSlots)
                  .split(/[,\s]+/)
                  .filter(Boolean)
                  .map((slot) => integer(slot, 'Locked slot', 1, j.size)),
              ),
            ].sort((a, b) => a - b)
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
        blockMap: j.review.blockMap || null,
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
      must(
        !items.some((m) => m.run || m.wait || activeProtocol(m)),
        'Reconcile occupied channels, phase sequences and pending readings.',
      )
      must(p.confirm === true, 'Confirm the actual physical order.')
      if (j.start !== 'built') {
        checkActualOrder(j, p.ids)
        eligible(s, j, items)
      }
      must(!j.hold && j.review, 'Document applicable service review first.')
      if (!j.packId) j.packId = newPack(s, j.name, j.size, now).id
      const target = packById(s, j.packId)
      must(!s.jobs.some((x) => x.packId === j.packId && x.hold), 'Review the recorded pack issue first.')
      const old = target.slots.filter(Boolean).map((id) => byId(s, id))
      const removed = old.filter((m) => !items.includes(m))
      if (removed.length) {
        const location = text(p.removedLocation, 'Confirmed location for removed modules')
        for (const m of removed) {
          m.location = location
          const slot = target.slots.indexOf(m.id) + 1
          const layout = j.actual?.ids[slot - 1] === m.id ? j.actual.rev : null
          record(m, 'removed from build', now, { packId: target.id, slot, layout, location }, j)
        }
      }
      const slots = slotOrder(j.size, j.review.blockMap)
      const hasMap = target.slots.some(Boolean)
      const changed = (i) =>
        (hasMap && target.slots[i] !== p.ids[i]) || (j.actual && j.actual.ids[i] !== p.ids[i])
      j.actual = {
        labels: items.map((m) => m.label),
        ids: [...p.ids],
        at: now,
        source: text(p.source, 'Verification or build record'),
        changedBlocks: Array.from({ length: blockCount(j) }, (_, i) => i + 1).filter((block) =>
          slots.slice(2 * block - 2, 2 * block).some((slot) => changed(slot - 1)),
        ),
        changedUnpaired: j.size % 2 === 1 && !!changed(slots.at(-1) - 1),
        direction: j.review.direction,
        blockMap: j.review.blockMap || null,
        rev: j.versions.length + 1,
        stale: null,
      }
      j.versions.push({ kind: 'actual', ...j.actual })
      if (JSON.stringify(target.blockMap || null) !== JSON.stringify(j.actual.blockMap)) {
        invalidatePack(s, j, 'Monitored block map changed')
      }
      target.blockMap = j.actual.blockMap
      target.mapRef = j.review.ref
      writeSlots(s, target, [...p.ids], now, j)
      items.forEach((m, i) => {
        m.location = target.name + ' · slot ' + (i + 1)
        record(m, 'mapped', now, { packId: target.id, slot: i + 1, revision: j.actual.rev }, j)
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
          JSON.stringify(physical(s, j)) === JSON.stringify(j.actual.ids) &&
          !s.jobs.some((other) => other.packId === j.packId && other.hold) &&
          (j.start === 'built' ||
            (j.plan && !j.plan.stale && JSON.stringify(j.plan.ids) === JSON.stringify(j.actual.ids))),
        'Confirm the current as-built layout and resolve holds first.',
      )
      const issue = fittedIssue(s, j)
      if (issue) throw Error(issue.label + ' · ' + issue.reason + '. Review the affected fitted module.')
      if (j.start !== 'built') eligible(s, j, forMap(s, j))
      if (j.start === 'built') text(p.build, 'Prior build evidence and limitations', 1000)
      for (const key in checks) must(p[key] === true, 'Missing check · ' + checks[key])
      text(p.ref, 'Service procedure')
      text(p.insulation, 'Pack-level test evidence including points, method and result', 1000)
      text(p.results, 'Checks, actual results and references', 1000)
      j.qa = { ...p, at: now, layout: j.actual.rev }
      j.followup = null
      break
    }
    case 'vehicle': {
      const fault = optional(p.fault)
      const block = reportedBlock(j, p.block)
      p.block = block
      p.layout = j.actual && !j.actual.stale ? j.actual.rev : null
      const volts = Array.isArray(p.volts) ? p.volts.map((v) => value(v, 'block voltage', 0, 30)) : []
      must(
        [0, blockCount(j)].includes(volts.length),
        'Record all ' + blockCount(j) + ' comparable block readings or leave the group blank.',
      )
      text(p.conditions, 'Conditions and observations', 1000)
      if (fault || block || p.concern === true) {
        problem(j, fault || (block ? 'Reported fault in block ' + block : 'Vehicle check concern'), now)
        dirty(j, 'Vehicle fault')
        j.review = null
      } else {
        must(j.qa && !j.hold && p.confirm === true, 'Document pre-install checks and confirm vehicle review.')
        j.followup = { ...p, volts, at: now }
      }
      break
    }
    case 'note':
      text(p.note, 'Job note', 1000)
      break
    default:
      throw Error('Unknown job action.')
  }
  if (j.hold || act === 'diagnostic') invalidatePack(s, j, 'Pack evidence changed')
  j.events.push({ ...p, time: now })
  return j.id
}

function moduleAction(s, j, m, act, p, now) {
  const loose = () =>
    must(
      j.start !== 'built' && isLoose(s, m),
      'Check the assembled pack record. Confirm a physical move to the shelf first.',
    )
  const ready = () => must(!j.hold && !m.hold, 'Resolve the recorded issue first.')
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
      idle()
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
        must(!p.alternative || p.alternative === true, 'Confirm the alternative AC method.')
        must(p.alternative || (!p.qualification && !p.frequencyHz), 'Select the alternative meter option.')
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
        if (act === 'screen') loose()
        const v = volt(p.v),
          ir = value(p.ir, 'AC resistance in mΩ', 0, 10000)
        must(v > 0 && ir > 0, 'Zero result requires a hold or observation, not a clear screen.')
        m.screen = {
          v,
          ir,
          at,
          temp: temp(p.temp),
          group: text(p.group, 'AC comparison group'),
          ...(external && p.alternative
            ? {
                alternative: {
                  method: external.method,
                  instrument: external.instrument,
                  frequencyHz: value(p.frequencyHz, 'AC test frequency in Hz', 0.001),
                  reference: text(p.qualification, 'Reviewed four-wire AC method and revision'),
                },
              }
            : {}),
          notes: optional(p.notes),
          ...(external ? { external } : {}),
        }
        if (isLoose(s, m)) m.location = text(p.location, 'Physical location')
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
      const step = protocolStep(m, j)
      const profile = step?.profile || j.profile
      must(profile && m.screen, 'Save the screen and the bench method first.')
      must(!['reject', 'spare'].includes(m.grade), 'Return to retest first.')
      one(p.channel, channels)
      must(!inUse(s).some((x) => x.run.channel === p.channel), 'Channel is already occupied.')
      const phase = one(p.phase, ['charge', 'discharge'])
      const cycle = integer(p.cycle, 'Cycle', 1, 1000)
      const earliest = step ? Math.max(Date.parse(m.screen.at), Date.parse(m.lastPhaseAt) || 0) : 0
      const start = moment(p.at, now, earliest)
      if (step) {
        must(!step.complete || p.restart === true, 'Confirm a new phase sequence.')
        must(
          step.phase === phase && step.cycle === cycle,
          'Expected ' + step.phase + ' in cycle ' + step.cycle + '.',
        )
        if (activeProtocol(m)) {
          must(!context(s, m.protocol.job)?.hold, 'Resolve the original job hold first.')
        } else {
          m.protocol = { job: j.id, profile: structuredClone(profile), completed: 0, complete: false }
        }
      } else m.protocol = null
      m.run = {
        job: j.id,
        phase,
        channel: p.channel,
        from: m.location,
        start,
        cycle,
        setA: value(p.setA, 'set current', 0.001, 100),
        observedA: value(p.observedA, 'observed current', 0, 100),
        setup: text(p.setup, 'Displayed parameters', 2000),
        profile: structuredClone(profile),
        finished: false,
      }
      m.location = 'F6 ' + p.channel
      if (phase === 'discharge') {
        m.previousCapacity = m.capacity
        m.capacity = null
      }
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
      m.lastPhaseAt = at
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
        const sourceHold = context(s, r.job || m.job)?.hold || context(s, m.protocol?.job)?.hold
        const valid = !m.hold && !j.hold && !sourceHold
        const baseline = r.profile.order === 'DC' && r.cycle === 1
        if (valid && m.protocol) {
          m.protocol.completed++
          m.protocol.complete = m.protocol.completed === r.profile.order.length * r.profile.cycles
        }
        if (r.phase === 'discharge' && valid && !baseline && p.comparable === true)
          m.capacity = {
            mah,
            group: text(p.group, 'Comparable discharge method') + ' / ' + a + ' A / ' + r.profile.at,
            at,
          }
        const window = r.profile.reviewMax > 0
        if (valid && (window || p.hours)) {
          const hours = window ? r.profile.reviewMin / 60 : value(p.hours, 'wait in hours', 0.001, 10000)
          m.wait = {
            job: r.job || j.id,
            kind: r.phase === 'charge' ? 'cooling' : 'rebound',
            start: at,
            due: dueAt(at, hours),
            ...(window ? { until: dueAt(at, r.profile.reviewMax / 60) } : {}),
          }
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
      must(!activeProtocol(m), 'Finish or cancel the current phase sequence first.')
      ready()
      loose()
      idle()
      const at = moment(p.at, now, m.protocol ? Date.parse(m.lastPhaseAt) : 0)
      m.retention = null
      must(volt(p.v) > 0, 'A zero baseline requires investigation.')
      m.wait = {
        job: j.id,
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
      if (w.kind !== 'retention') m.lastPhaseAt = at
      if (reviewStatus(w, Date.parse(at)) !== 'Due now' || p.confirm !== true || !v) {
        problem(m, 'Reading early, compromised or outside the agreed window', now)
      } else if (w.kind === 'retention') {
        m.retention = { ...w, end: at, endV: v, drop: Math.round(1000 * (w.v - v)) }
      }
      m.wait = null
      invalidate()
      break
    }
    case 'cancelProtocol':
      idle()
      must(activeProtocol(m), 'No unfinished phase sequence.')
      text(p.reason, 'Reason')
      m.protocol = m.previousCapacity = m.capacity = null
      invalidate()
      break
    case 'cancelWait':
      must(m.wait, 'No pending check.')
      text(p.reason, 'Reason')
      if (m.wait.until) problem(m, 'Required phase review cancelled', now)
      m.wait = null
      m.retention = null
      invalidate()
      break
    case 'load': {
      must(!activeProtocol(m), 'Finish or cancel the current phase sequence first.')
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
      }
      invalidate()
      m.grade = grade
      break
    }
    default:
      throw Error('Unknown module action.')
  }
}
