import { scan, readPhoto, stopCamera } from './qr.mjs'
import {
  protocolStep,
  reviewStatus,
  dischargeTrend,
  screenKey,
  suggestOrder,
  checkActualOrder,
  checkComparison,
  comparisonGroups,
  screenComparison,
  physical,
  faultPositions,
  slotOrder,
  context,
  packById,
  fittedIn,
  fittedIssue,
  isBench,
  packSizes,
  linked,
  blockCount,
  byId,
  members,
  selected,
  starts,
  paths,
  channels,
  inUse,
  isFitted,
  isLoose,
  pendingPlacement,
  pair,
  gaps,
  advice,
  unknowns,
  checks,
} from './domain.mjs'

const $ = (q) => document.querySelector(q)
const root = $('#main'),
  modal = $('#modal')
const esc = (x) =>
  String(x ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
const btn = (title, go, cls = '', id = '') =>
  `<button type="button" data-go="${go}" data-id="${esc(id)}" class="${cls}">${esc(title)}</button>`
const primary = (t, a, id) => btn(t, a, 'primary', id)
const hold = (id = '') => btn('Hold', 'hold', 'danger', id)
const pill = (t, cls = '') => `<span class="pill ${cls}">${esc(t)}</span>`
const notice = (t, cls = '') => `<div class="notice ${cls}">${esc(t)}</div>`
const row = (...x) => `<div class="row">${x.join('')}</div>`
const cols = (...x) => `<div class="cols">${x.join('')}</div>`
const stack = (...x) => `<div class="stack">${x.join('')}</div>`
const card = (...x) => `<div class="card stack">${x.join('')}</div>`
const h = (t) => ' <h2>' + esc(t) + '</h2>'
const k = (t) => '<div class="kicker">' + esc(t) + '</div>'
const muted = (t) => '<div class="muted">' + esc(t) + '</div>'
const task = (label, sub, action, cls = '') =>
  `<div class="task ${cls}"><div><strong>${esc(label)}</strong><small>${esc(sub)}</small></div>${action}</div>`
const details = (t, v, open = false) =>
  `<details ${open ? 'open' : ''}><summary>${esc(t)}</summary>${v}</details>`
const sydneyClock = new Intl.DateTimeFormat('en-AU', {
  timeZone: 'Australia/Sydney',
  dateStyle: 'medium',
  timeStyle: 'short',
})
function dt(v) {
  const time = new Date(v).getTime()
  if (!Number.isFinite(time)) return 'Unknown time'
  const label = sydneyClock.format(time)
  // Sydney repeats one hour when daylight saving ends.
  if (label === sydneyClock.format(time - 3600000)) return label + ' · second occurrence'
  if (label === sydneyClock.format(time + 3600000)) return label + ' · first occurrence'
  return label
}
const diff = (a, b) => ((Date.parse(b) - Date.parse(a)) / 3600000).toFixed(2) + ' h'
const info = (obj) =>
  '<dl>' +
  Object.entries(obj)
    .filter(([n, v]) => v != null && v !== '' && !['job', 'id', 'action'].includes(n))
    .map(
      ([n, v]) =>
        '<dt>' +
        esc(n) +
        '</dt><dd>' +
        (Array.isArray(v) ? esc(v.join(', ')) : typeof v === 'object' ? info(v) : esc(v)) +
        '</dd>',
    )
    .join('') +
  '</dl>'
const input = (n, title, v = '', type = 'text', required = true, extra = '') =>
  `<label>${esc(title)}<input name="${n}" value="${esc(v)}" type="${type}" ${required ? 'required' : ''} ${extra}></label>`
const opt = (n, t, v = '') => input(n, t, v, 'text', false)
const num = (n, title, required = true) => input(n, title, '', 'text', required, 'inputmode="decimal"')
const area = (n, t, v = '', req = true) =>
  `<label>${esc(t)}<textarea rows="3" name="${n}" ${req ? 'required' : ''}>${esc(v)}</textarea></label>`
const tick = (n, t, req = true) =>
  `<label class="tick"><input type="checkbox" name="${n}" ${req ? 'required' : ''}><span>${esc(t)}</span></label>`
const pick = (n, t, o, sel = '') =>
  `<label>${esc(t)}<select name="${n}" required><option value="">Choose…</option>${Object.entries(o)
    .map(([v, l]) => `<option value="${esc(v)}" ${sel === v ? 'selected' : ''}>${esc(l)}</option>`)
    .join('')}</select></label>`
const choice = (n, a, heading, sel = '') =>
  `<fieldset><legend>${esc(heading)}</legend><div class="choice">${a.map(([v, t, d]) => `<label><input type="radio" name="${n}" value="${v}" required ${sel === v ? 'checked' : ''}><span>${t}<small>${d}</small></span></label>`).join('')}</div></fieldset>`
function localTime(precision = 16) {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, precision)
}
const clock = (title = 'When observed · device local time') =>
  input('at', title, localTime(), 'datetime-local')
const qrPhoto = (target) =>
  stack(
    row(
      btn('Scan QR', 'scan', '', target),
      '<label class="photo">QR photo<input type="file" accept="image/*" data-qr="' + target + '"></label>',
    ),
    muted('Scan one label. Check the serial before saving.'),
  )
modal.addEventListener('close', () => {
  if (!modal.open) stopCamera()
})
const skipped = 'The fast screen leaves skipped tests unknown. AC resistance does not show load capacity.'
let s,
  j,
  m,
  page = 'home',
  toastTimer
const practice = location.pathname === '/practice'
let practiceId, exercise
const sheetLink = '<a href="/practice/sheet" target="_blank" rel="noopener">Open Trial A sheet</a>'
function scopedStorage(storage) {
  if (!practice) return storage
  const scoped = (name) => 'practice/' + practiceId + '/' + name
  return {
    getItem: (name) => storage.getItem(scoped(name)),
    setItem: (name, value) => storage.setItem(scoped(name), value),
    removeItem: (name) => storage.removeItem(scoped(name)),
  }
}
const tab = scopedStorage(sessionStorage)
const prefs = scopedStorage(practice ? sessionStorage : localStorage)
if (practice) {
  document.title = 'Practice · Module Bench'
  document.body.classList.add('practice')
  document
    .querySelector('header')
    .insertAdjacentHTML(
      'beforebegin',
      '<div class="practiceBar"><strong>Practice · fictional data only</strong><a href="/">Exit practice</a></div>',
    )
}
const key = () => sessionStorage.getItem('bench-key') || ''
function toast(msg) {
  const t = $('#toast')
  t.textContent = msg
  t.hidden = false
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (t.hidden = true), 2300)
}
async function api(url, opts = {}) {
  const res = await fetch((practice ? '/practice/api/' : '/api/') + url, {
    ...opts,
    headers: {
      'X-Bench-Key': key(),
      'X-Workshop': practice ? 'practice' : '1',
      'Content-Type': 'application/json',
    },
  })
  if (res.status === 401) {
    sessionStorage.removeItem('bench-key')
    if (modal.open) modal.close()
    root.innerHTML = card(
      h('Private workshop'),
      '<form id="unlock" class="stack">' +
        input('key', 'Access key', '', 'password') +
        '<button class="primary">Open workshop</button></form>',
    )
    throw Error('Enter the workshop access key.')
  }
  if (!res.ok) throw Object.assign(Error((await res.json()).error), { status: res.status })
  return res
}
let packFocus
const isShelf = () => j?.id === 'shelf'
const sizeOptions = () =>
  pick('size', 'Slots in a new pack', Object.fromEntries(packSizes.map((n) => [n, n + ' slots'])), '28')
const dimensions = (p) =>
  p.size + ' slots · ' + blockCount(p) + ' pairs' + (p.size % 2 ? ' · 1 unpaired' : '')
const blockName = (i, size) => (i === size - 1 && size % 2 ? 'Unpaired' : 'Block ' + (Math.floor(i / 2) + 1))
const finding = (title, evidence, next) =>
  '<div class="finding">' +
  [
    ['Finding', title],
    ['Evidence', evidence],
    ['Next action', next],
  ]
    .map(([l, v]) => '<div><b>' + l + '</b><span>' + esc(v) + '</span></div>')
    .join('') +
  '</div>'
const packPicker = (id) =>
  '<label>Pack<select name="packId"><option value="">New pack or loose stock</option>' +
  s.packs
    .map(
      (p) =>
        '<option value="' +
        esc(p.id) +
        '" ' +
        (id === p.id ? 'selected' : '') +
        '>' +
        esc(p.name + ' · ' + dimensions(p)) +
        '</option>',
    )
    .join('') +
  '</select></label>'
const routeChoice = (path = 'fast') =>
  choice(
    'path',
    [
      ['fast', 'Fast screen', 'Voltage and AC resistance only.'],
      ['full', 'Full characterisation', 'Add discharge, retention and a load test.'],
    ],
    'Test scope',
    path,
  )
function refreshCurrent() {
  const id = j?.id
  j = context(s, id)
  m = byId(s, m?.id)
  if (id && !j) page = 'home'
  if (m && j && !isShelf() && !j.moduleIds.includes(m.id)) {
    m = null
    page = 'inventory'
  }
}
function activeJob(x) {
  const work = x?.run || x?.wait || (x?.protocol && !x.protocol.complete && x.protocol)
  return work && context(s, work.job || x.job)
}
async function refresh(initial = false) {
  const result = await (await api('state')).json()
  if (practice && !result.practice) throw Error('Cannot open practice. Reload the page.')
  if (practice && practiceId && result.practice !== practiceId) return location.reload()
  practiceId = result.practice
  exercise = result.exercise
  if (practice && initial) {
    for (const name of Object.keys(sessionStorage)) {
      if (name.startsWith('practice/') && !name.startsWith('practice/' + practiceId + '/'))
        sessionStorage.removeItem(name)
    }
  }
  s = result.state
  if (initial) {
    const active = byId(s, tab.getItem('bench-module'))
    if (activeJob(active)) return go('module', active.id)
    j = context(s, tab.getItem('bench-job') ?? prefs.getItem('current'))
    page = isShelf() ? 'inventory' : j ? 'today' : 'home'
  }
  refreshCurrent()
  render()
}
function go(to, id) {
  stopCamera()
  if (modal.open) modal.close()
  if (to === 'job') {
    j = context(s, id)
    to = j.start === 'single' ? 'module' : 'today'
    if (to === 'module') id = j.moduleIds[0]
  }
  if (to === 'shelf') {
    j = s.shelf
    to = 'inventory'
  }
  if (to === 'module') {
    m = byId(s, id)
    j = activeJob(m) || (j?.moduleIds?.includes(id) ? j : s.shelf)
  } else m = null
  if (['home', 'packs', 'slots', 'newJob'].includes(to)) {
    j = null
    packFocus = id || null
  }
  if (j) prefs.setItem('current', j.id)
  else prefs.removeItem('current')
  tab.setItem('bench-job', j?.id || '')
  if (m && activeJob(m)) tab.setItem('bench-module', m.id)
  else tab.removeItem('bench-module')
  page = to
  render()
  window.scrollTo(0, 0)
}
// Update local reminders only. Never fetch, submit or replace an open form on a clock tick.
let reminderTimer, reminderState
function watchReminders() {
  clearTimeout(reminderTimer)
  if (!s || $('#unlock') || !['home', 'today', 'inventory', 'module'].includes(page)) return
  const visible = page === 'module' ? [m] : j ? members(s, j) : s.modules
  const waits = visible.filter((x) => x?.wait)
  const now = Date.now()
  let delay = Infinity
  reminderState = waits
    .map(({ wait }) => {
      const status = reviewStatus(wait, now)
      if (status === 'Scheduled') delay = Math.min(delay, Date.parse(wait.due) - now)
      if (status === 'Due now' && wait.until) delay = Math.min(delay, Date.parse(wait.until) + 1 - now)
      return status
    })
    .join()
  if (Number.isFinite(delay)) reminderTimer = setTimeout(updateReminders, Math.min(delay, 2147483647))
}
function updateReminders() {
  const previous = reminderState
  watchReminders()
  if (previous === reminderState) return
  const current = $('#reviewNow')
  if (modal.open && current) current.textContent = reviewStatus(byId(s, editing.id).wait)
  if (page === 'inventory') {
    for (const label of root.querySelectorAll('[data-wait]'))
      label.textContent = advice(byId(s, label.dataset.wait), j, s)
    return
  }
  const expanded = [...root.querySelectorAll('details')].map((item) => item.open)
  const focus = document.activeElement
  const summary = [...root.querySelectorAll('summary')].indexOf(focus)
  render()
  root.querySelectorAll('details').forEach((item, i) => {
    item.open = expanded[i]
  })
  if (summary >= 0) root.querySelectorAll('summary')[summary]?.focus({ preventScroll: true })
  if (!modal.open && focus.dataset.go) {
    const target = [...document.querySelectorAll('button[data-go]')].find(
      (button) => button.dataset.go === focus.dataset.go && button.dataset.id === focus.dataset.id,
    )
    target?.focus({ preventScroll: true })
  }
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) updateReminders()
})
window.addEventListener('pageshow', updateReminders)
function render() {
  watchReminders()
  root.dataset.view = page
  $('#userbar').innerHTML = row(
    page !== 'home' ? btn('Jobs', 'home', 'line') : '',
    !isShelf() ? btn('Shelf', 'shelf', 'line') : '',
    page !== 'packs' ? btn('Packs', 'packs', 'line') : '',
    '<a href="/references" target="_blank" rel="noopener">References</a>',
    btn('Refresh', 'refresh', 'line'),
  )
  if (!j) {
    root.innerHTML = ({ packs: packList, slots: slotList, newJob: jobForm }[page] || home)()
    return
  }
  const sections = isBench(j)
    ? { today: 'Next', inventory: isShelf() ? 'Stock' : 'Module', bench: 'F6 bench', data: 'Records' }
    : {
        today: 'Today',
        inventory: 'Modules',
        bench: 'F6 bench',
        pack: 'Pack',
        checks: 'Checks',
        data: 'Records',
      }
  const views = { today, inventory, bench, pack, checks: quality, data: records, module: moduleView }
  root.innerHTML = `<div class="split"><div>${k((isShelf() ? 'Shelf' : starts[j.start]) + ' · ' + paths[j.path])}<h1>${esc(j.name)}</h1>
    ${muted([j.vehicle, j.operator, j.fault].filter(Boolean).join(' · '))}</div>${row(j.start === 'single' || isShelf() || page === 'module' || j.hold ? '' : btn('Add modules', 'add'), btn('Find serial', 'find'), isShelf() || page === 'module' || j.hold ? '' : btn('Hold job', 'hold', 'danger'))}</div>
    <nav>${Object.entries(sections)
      .map(([v, t]) => btn(t, v, (page === 'module' ? 'inventory' : page) === v ? 'on' : ''))
      .join('')}</nav>
    ${j.hold ? '<section>' + task((isBench(j) ? 'Job' : 'Pack') + ' on hold · ' + j.hold.reason, 'Follow the incident procedure. Keep all observations.', row(btn('Record findings', 'note'), btn('Review hold', 'resolve')), 'bad') + '</section>' : ''}
    ${views[page]()}`
}
function jobRow(x) {
  return task(
    x.name,
    [
      starts[x.start],
      paths[x.path],
      packById(s, x.packId)?.name,
      x.moduleIds.length + ' linked',
      x.hold ? 'On hold' : '',
    ]
      .filter(Boolean)
      .join(' · '),
    row(primary('Open', 'job', x.id), btn('Delete', 'deleteJob', 'text', x.id)),
  )
}
function home() {
  const loose = members(s, s.shelf)
  const unplaced = s.modules.filter((x) => pendingPlacement(s, x))
  const pending = loose.filter((x) => !x.screen && !x.hold).length
  const active = s.modules.filter((x) => x.run || x.wait || x.hold || (x.protocol && !x.protocol.complete))
  return stack(
    '<div class="split"><h1>' +
      (practice ? 'Practice' : 'Workshop') +
      '</h1>' +
      btn('Find serial', 'find') +
      '</div>',
    practice
      ? stack(
          muted('Shared practice session · cleared on restart. No equipment needed.'),
          s.version === 0
            ? row(
                btn('Try a missed check', 'exercise', '', 'missed'),
                btn('Try slot verification', 'exercise', '', 'slots'),
                sheetLink,
              )
            : row(exercise === 'slots' ? sheetLink : '', btn('Start over', 'restartPractice', 'text')),
        )
      : '<a href="/practice">Practise with fictional records</a>',
    cols(
      card(
        k('Shelf · ' + loose.length + ' loose'),
        h('Test a module'),
        pending ? muted(pending + ' awaiting inspection') : '',
        row(
          primary(practice ? 'Try one module' : 'Add one or scan QR', 'quickSingle'),
          btn('Paste labels', 'quickBatch'),
        ),
        btn('Open bench', 'shelf'),
      ),
      card(
        k('Packs · ' + s.packs.length + ' registered'),
        h('Repair, build or check a pack'),
        row(
          practice ? primary('Try a pack fault', 'tryFault') : '',
          btn('New job', 'newJob', practice ? '' : 'primary'),
          btn('View packs', 'packs'),
        ),
      ),
    ),
    active.length
      ? stack(
          h('Needs attention'),
          ...active.map((x) =>
            task(
              x.label + ' · ' + x.id,
              [x.location, advice(x, activeJob(x) || s.shelf), x.wait && dt(x.wait.due)]
                .filter(Boolean)
                .join(' · '),
              openM(x),
            ),
          ),
        )
      : '',
    unplaced.length
      ? details(
          'Build sheet entries awaiting placement · ' + unplaced.length,
          stack(
            ...unplaced.map((x) =>
              task(x.label, [x.serial, x.location].filter(Boolean).join(' · '), openM(x)),
            ),
          ),
        )
      : '',
    s.jobs.length ? stack(h('Active jobs'), ...s.jobs.slice().reverse().map(jobRow)) : '',
    s.deletedJobs.length
      ? details(
          'Deleted jobs · ' + s.deletedJobs.length,
          stack(
            ...s.deletedJobs.map((x) => task(x.name, dt(x.deleted), btn('Restore', 'restoreJob', '', x.id))),
          ),
        )
      : '',
    firstSteps(),
    deviceNotes(),
  )
}
const jobDraftKey = () => 'bench-newjob-' + (packFocus || 'workshop')
function jobForm() {
  const pack = packById(s, packFocus)
  return stack(
    '<form class="card stack job-form" id="newjob">' +
      h('New job') +
      (tab.getItem(jobDraftKey())
        ? row(btn('Restore unsaved fields', 'restoreDraft'), btn('Discard draft', 'discardDraft'))
        : '') +
      choice(
        'start',
        [
          ['fault', 'Repair a pack', 'Start with codes or symptoms.'],
          ['built', 'Check an assembled pack', 'Start with the build sheet.'],
          ['stock', 'Plan a build from stock', 'Choose loose modules.'],
        ],
        'What do you need to do?',
        '',
      ) +
      packPicker(pack?.id) +
      '<div id="newSize" ' +
      (pack ? 'hidden' : '') +
      '>' +
      sizeOptions() +
      '</div>' +
      input(
        'name',
        'Job name',
        (pack?.name || 'Pack') + ' · job ' + (s.jobs.length + s.deletedJobs.length + 1),
      ) +
      '<div id="faultEntry" hidden>' +
      opt('fault', 'Fault code or symptoms') +
      '</div>' +
      routeChoice() +
      details(
        'Optional details',
        cols(opt('vehicle', 'Vehicle or pack reference'), opt('operator', 'Operator')),
      ) +
      '<div id="error" role="alert"></div><button class="primary">Create job</button></form>',
  )
}
function packList() {
  return stack(
    '<div class="split"><h1>Packs</h1>' + primary('Add pack', 'newPack') + '</div>',
    s.packs.length
      ? '<div class="pack">' +
          s.packs
            .map((p) =>
              card(
                k(p.slots.filter(Boolean).length + ' of ' + p.size + ' slots used'),
                h(p.name),
                muted(dimensions(p)),
                row(primary('Open slots', 'slots', p.id), btn('New job', 'newJob', '', p.id)),
              ),
            )
            .join('') +
          '</div>'
      : muted('Add a pack. You can fill its slots before you start a job.'),
  )
}
function slotList() {
  const p = packById(s, packFocus)
  if (!p) return packList()
  const order = slotOrder(p.size, p.blockMap)
  const slot = (i) => {
    const x = byId(s, p.slots[i])
    return (
      '<div class="slot">' +
      pill(i + 1) +
      (x
        ? stack(btn(x.label, 'module', '', x.id), muted(x.serial || x.id), btn('Move', 'place', 'text', x.id))
        : btn('Assign', 'assign', '', String(i + 1))) +
      '</div>'
    )
  }
  const jobs = s.jobs.filter((x) => x.packId === p.id)
  return stack(
    '<div class="split"><div>' +
      k(dimensions(p)) +
      '<h1>' +
      esc(p.name) +
      '</h1></div>' +
      row(btn('All packs', 'packs'), primary('New job', 'newJob', p.id)) +
      '</div>',
    p.mapRef ? muted('Block map · ' + p.mapRef) : muted('Physical slot order · check the vehicle diagram.'),
    '<div class="pack">' +
      Array.from({ length: Math.ceil(p.size / 2) }, (_, i) =>
        card(
          k(blockName(i * 2, p.size)),
          '<div class="slotpair">' +
            order
              .slice(i * 2, i * 2 + 2)
              .map((n) => slot(n - 1))
              .join('') +
            '</div>',
        ),
      ).join('') +
      '</div>',
    jobs.length ? stack(h('Jobs for this pack'), ...jobs.map(jobRow)) : '',
    details(
      'Pack history',
      stack(
        ...p.events
          .slice()
          .reverse()
          .map((e) =>
            task(
              dt(e.time),
              e.changed
                ? e.changed
                    .map((v) => 'Slot ' + v.slot + ' · ' + (v.from || 'empty') + ' → ' + (v.to || 'empty'))
                    .join(', ')
                : 'Job ' + e.job,
              '',
            ),
          ),
      ),
    ),
  )
}
function benchNext() {
  const all = members(s, j)
  const due = all.filter((x) => x.wait).sort((a, b) => a.wait.due.localeCompare(b.wait.due))
  const work = all.filter(
    (x) =>
      x.run ||
      x.hold ||
      x.grade === 'retest' ||
      x.grade === 'pending' ||
      (x.grade === 'candidate' && gaps(x, j).length),
  )
  const ready = due.filter((x) => reviewStatus(x.wait) !== 'Scheduled')
  const list = [...new Set([...ready, ...work.filter((x) => !x.wait || x.hold || x.run), ...due])]
  return stack(
    row(btn('Change path', 'path'), btn('Find serial', 'find')),
    list.length
      ? stack(
          h('Next checks'),
          ...list.map((x) =>
            task(
              x.label,
              x.location +
                ' · ' +
                (isFitted(s, x) ? 'Review the slot record' : advice(x, j, s)) +
                (x.wait ? ' · ' + dt(x.wait.due) : ''),
              x.wait &&
                !x.run &&
                !x.hold &&
                !j.hold &&
                activeJob(x) === j &&
                reviewStatus(x.wait) !== 'Scheduled'
                ? row(openM(x), primary('Record reading', 'recheck', x.id))
                : openM(x),
            ),
          ),
        )
      : card(
          h(all.length ? 'No tests are due' : 'Add a module'),
          muted('The shelf keeps your results for future jobs.'),
          btn('View modules', 'inventory'),
        ),
  )
}
function mark(m) {
  if (m.grade === 'candidate' && !m.hold && j && gaps(m, j).length) return pill('Evidence missing', 'warn')
  return pill(
    m.hold ? 'Hold' : m.grade,
    m.hold || m.grade === 'reject' ? 'bad' : m.grade === 'candidate' ? 'ok' : '',
  )
}
const openM = (x) => btn(x.label, 'module', '', x.id)
function quickAction(x) {
  if (x.run || x.wait || x.hold || j.hold || j.start === 'built' || !isLoose(s, x)) return null
  if (!x.screen && x.grade === 'pending') return ['Record screen', 'screen']
  if (x.grade === 'pending' && !gaps(x, j).length) return ['Record decision', 'decision']
  return null
}
function stockAction(x) {
  const action = quickAction(x)
  if (action) return primary(action[1] === 'screen' ? 'Screen' : 'Decide', action[1], x.id)
  return ''
}
function today() {
  if (isBench(j)) return benchNext()
  const ms = members(s, j),
    stock = selected(s, j),
    { largest, differences } = comparisonGroups(stock, j),
    built = j.start === 'built'
  const due = ms.filter((x) => x.wait && !x.hold).sort((a, b) => a.wait.due.localeCompare(b.wait.due))
  const pending = ms.filter(
    (x) =>
      !built &&
      !x.hold &&
      !x.run &&
      !x.wait &&
      (['pending', 'retest'].includes(x.grade) || (x.grade === 'candidate' && gaps(x, j).length)),
  )
  const holds = ms.filter((x) => x.hold)
  const first =
    pending.find((x) => isLoose(s, x) && !x.screen) || pending.find((x) => isLoose(s, x)) || pending[0]
  const action = first && quickAction(first)
  const issue = fittedIssue(s, j)
  const next =
    j.start === 'fault' && !j.diagnostic
      ? [
          'Save the fault evidence',
          'Keep the original codes and scan conditions. Record observations only while on hold.',
          'Record diagnostics',
          'diagnostic',
        ]
      : j.hold
        ? null
        : j.start === 'stock' && !ms.length
          ? [
              'Identify the loose stock',
              'Record labels, source and shelf location. Pack orientation can wait.',
              'Add modules',
              'add',
            ]
          : !j.review && j.start !== 'stock'
            ? [
                'Confirm the job scope',
                j.start === 'fault'
                  ? 'Review the diagnostic record. A block reading cannot identify which of its two modules is weak.'
                  : built
                    ? 'Check the build sheet and slot direction.'
                    : 'Confirm slot order before planning.',
                'Record review',
                'review',
              ]
            : due[0] && Date.parse(due[0].wait.due) <= Date.now()
              ? [
                  reviewStatus(due[0].wait) + ' · ' + due[0].label,
                  due[0].location + ' · ' + due[0].wait.kind + ' · ' + dt(due[0].wait.due),
                  'Review reading',
                  'module',
                  due[0].id,
                ]
              : !ms.length
                ? [
                    'Identify the modules',
                    built
                      ? 'Use the existing build record.'
                      : 'Enter one module or paste the labels in a batch.',
                    'Add modules',
                    'add',
                  ]
                : j.followup
                  ? [
                      'Vehicle review recorded',
                      'Save a verified backup and keep follow-up findings with this build.',
                      'View records',
                      'data',
                    ]
                  : j.qa
                    ? [
                        'Record the vehicle outcome',
                        'Log actual commissioning results and any returning faults.',
                        'Vehicle record',
                        'vehicle',
                      ]
                    : issue
                      ? [issue.label, issue.reason, 'Review module', 'module', issue.id]
                      : j.actual && !j.actual.stale
                        ? [
                            'Review the assembled pack',
                            'Check the physical slots against the build record.',
                            'Pre-install checks',
                            'checks',
                          ]
                        : built
                          ? [
                              'Reconcile the build sheet',
                              'Enter all ' + j.size + ' labels in slot order.',
                              'Open pack',
                              'pack',
                            ]
                          : j.plan && !j.plan.stale
                            ? [
                                'Reconcile the physical build',
                                'Record the actual labels in slot order.',
                                'Open plan',
                                'pack',
                              ]
                            : largest >= j.size
                              ? !j.review?.direction
                                ? [
                                    'Confirm the pack layout',
                                    'Record the verified block 1 reference before ordering candidates.',
                                    'Record review',
                                    'review',
                                  ]
                                : [
                                    'Compare ' + j.size + ' candidates',
                                    'Check missing evidence and differences before saving an order.',
                                    'Review pack',
                                    'pack',
                                  ]
                              : differences.length && stock.length >= j.size
                                ? [
                                    'Review comparison groups',
                                    largest +
                                      ' match · ' +
                                      (j.size - largest) +
                                      ' short. Different ' +
                                      differences.join(', ') +
                                      '.',
                                    'Review groups',
                                    'pack',
                                  ]
                                : first
                                  ? [
                                      'Next · ' + first.label,
                                      first.location + ' · ' + advice(first, j, s),
                                      ...(action || ['Open module', 'module']),
                                      first.id,
                                    ]
                                  : [
                                      'Review the shortfall',
                                      Math.max(j.size - largest, 0) +
                                        ' more candidates needed. Review pending work or add donors.',
                                      'View modules',
                                      'inventory',
                                    ]
  return stack(
    `<div class="stats">${[
      [ms.length, 'In this job'],
      [
        built ? (j.actual ? j.size + ' / ' + j.size : '—') : largest + ' / ' + j.size,
        built ? 'Mapped' : 'Matching',
      ],
      [inUse(s).length + ' / 8', 'F6 in use'],
      [holds.length + Number(!!j.hold), 'Holds'],
    ]
      .map(([n, t]) => `<div class="stat"><b>${n}</b><small>${t}</small></div>`)
      .join('')}</div>`,
    !built && !j.hold && ms.some((x) => x.grade === 'retest' && !x.hold)
      ? details(
          'Retest queue',
          stack(
            ...ms
              .filter((x) => x.grade === 'retest' && !x.hold)
              .map((x) => task(x.label, decisionReason(x) || x.location, openM(x))),
          ),
        )
      : '',
    j.actual?.stale || j.plan?.stale
      ? notice('Layout needs review · ' + (j.actual?.stale || j.plan.stale), 'bad')
      : '',
    `<div class="grid">${stack(
      next
        ? `<div class="hero">${k('Next action')}<h2 class="big">${esc(next[0])}</h2><p>${esc(next[1])}</p>${row(btn(next[2], next[3], '', next[4]), !built && !j.hold && (j.start !== 'fault' || j.review) && largest < j.size ? stockLink() : '')}</div>`
        : '',
      j.hold ? vehicleEvidence() : '',
      originalBlocks(),
      ...holds.map((x) =>
        card(
          finding(
            'Hold · ' + x.label,
            x.hold.reason,
            x.run ? 'Reconcile the channel.' : x.wait ? 'Record or cancel the check.' : 'Record the recheck.',
          ),
          openM(x),
        ),
      ),
      ...due.map((x) =>
        task(
          x.label + ' · ' + x.wait.kind,
          x.location + ' · ' + reviewStatus(x.wait) + ' · ' + dt(x.wait.due),
          btn('Open', 'module', '', x.id),
          Date.parse(x.wait.due) <= Date.now() ? 'warn' : '',
        ),
      ),
      ...ms
        .filter((x) => x.run && !x.hold)
        .map((x) => task(x.run.channel + ' · ' + x.label, advice(x, j, s), openM(x))),
      !j.hold && pending.length > 1 ? h('Up next') : '',
      ...(j.hold ? [] : pending)
        .filter((x) => x !== first)
        .slice(0, 5)
        .map((x) => task(x.label + ' · ' + x.location, advice(x, j, s), openM(x))),
    )}
    ${stack(
      card(
        k('Evidence path'),
        h(paths[j.path]),
        muted(
          built
            ? 'Use the existing build and test record. Missing individual results remain unknown.'
            : j.path === 'fast'
              ? skipped
              : 'Document controlled discharge, measured load response and charged-rest retention. Each comparison needs consistent conditions.',
        ),
        row(btn('Change path', 'path'), btn('Job note', 'note')),
      ),
      j.start === 'fault'
        ? details(
            'Fault investigation',
            muted(
              'Keep the original codes and freeze frame. Follow the isolation fault tree before considering donors. Review wiring, sense connections and cooling.',
            ),
          )
        : '',
      firstSteps(),
      deviceNotes(),
    )}</div>`,
  )
}
function deviceNotes() {
  return details(
    'Instrument guide',
    stack(
      h('RC3563 · loose modules'),
      muted(
        'Use four-wire contacts on the same points. Record DC voltage in V and AC resistance in mΩ. Use the same meter range, rest period and temperature band. Repeat an unstable reading.',
      ),
      h('HOTA F6 · A1–A4 and B1–B4'),
      muted(
        'Check the module label and channel. For a six-cell NiMH module, check the chemistry and cell count on the display. Follow the saved method for limits, rests and termination. Record set and observed current separately.',
      ),
      finding(
        'A discharge may take longer than expected.',
        'At 0.5 A, a 5 Ah discharge takes about 10 hours. Four hours at this rate delivers at most 2 Ah.',
        'Check the actual current and stop message. Keep the protection limits in effect.',
      ),
      h('ZT-1000R · insulation results'),
      muted(
        'Use the original report. Record the object, test points, test voltage and both sides in MΩ. Insulation mode generates voltage. The meter requires a test circuit with no external voltage.',
      ),
      h('Load result'),
      muted(
        'Fast can leave this unknown. For Full, use a measured load result. Record actual current, duration and loaded voltage. The F6 discharge only describes performance at that rate.',
      ),
    ),
  )
}
function stockLink() {
  return !isBench(j) && members(s, s.shelf).some((v) => !j.moduleIds.includes(v.id))
    ? btn('Link shelf stock', 'linkStock')
    : ''
}
function inventory() {
  const ms = members(s, j)
  const peer = (x) => {
    if (!x.screen) return 'No current screen'
    const match = screenComparison(ms, x)
    return (
      x.screen.v +
      ' V · ' +
      x.screen.ir +
      ' mΩ' +
      (match ? ' · ' + match.deltaMilliOhms.toFixed(3) + ' mΩ vs median (' + match.count + ')' : '')
    )
  }
  return stack(
    j.start === 'single'
      ? ''
      : row(
          primary('Single module or QR', 'single'),
          btn('Paste labels', 'add'),
          isShelf() ? btn('Change path', 'path') : btn('Link existing module', 'find'),
          stockLink(),
        ),
    ms.length ? input('filter', 'Find by label, serial, status or location', '', 'search', false) : '',
    ms.length
      ? `<div class="pack">${ms
          .map(
            (
              x,
            ) => `<article class="tile" data-match="${esc([x.label, x.serial, x.location, x.source, x.hold ? 'hold' : x.grade].join(' ').toLowerCase())}">
      <div class="split"><h2>${esc(x.label)}</h2>${mark(x)}</div>
      ${muted((x.serial || x.id) + ' · ' + x.location)}
      <b${x.wait ? ' data-wait="' + esc(x.id) + '"' : ''}>${esc(advice(x, j, s))}</b>${muted(peer(x))}
      ${row(btn('Open', 'module', '', x.id), btn('Move', 'place', '', x.id), stockAction(x))}
    </article>`,
          )
          .join('')}</div>`
      : '',
  )
}
function channelLog() {
  const events = s.modules
    .flatMap((x) => {
      let channel
      return x.history.flatMap((event) => {
        if (event.action === 'start') channel = event.details.channel
        if (!channel || !['start', 'end', 'release'].includes(event.action)) return []
        const result = { channel, event, x }
        if (event.action === 'release') channel = null
        return result
      })
    })
    .sort((a, b) => b.event.time.localeCompare(a.event.time))
  if (!events.length) return ''
  return details(
    'Channel history',
    stack(
      ...channels.map((channel) => {
        const rows = events.filter((entry) => entry.channel === channel)
        return rows.length
          ? details(
              channel + ' · ' + rows.length + ' events',
              stack(
                ...rows.map(({ event, x }) =>
                  details(
                    dt(event.time) + ' · ' + event.label + ' · ' + x.id + ' · ' + event.action,
                    stack(info(event.details), openM(x)),
                  ),
                ),
              ),
            )
          : ''
      }),
    ),
  )
}
function trend(x) {
  const delta = dischargeTrend(x)
  const phases = x.history.filter((e) => e.action === 'start' || e.action === 'end')
  let start
  const rows = []
  for (const e of phases) {
    const d = e.details
    if (e.action === 'start') {
      start = d
      continue
    }
    if (!start) continue
    const metric = start.phase === 'charge' ? 'input' : 'output'
    rows.push(
      task(
        'Cycle ' +
          start.cycle +
          ' · ' +
          metric +
          ' · ' +
          (d.mah === '' || d.mah == null ? '—' : d.mah + ' mAh'),
        [
          start.channel,
          d.stop,
          d.actualA ? d.actualA + ' A' : '',
          d.v ? d.v + ' V' : '',
          diff(start.at, d.at),
        ]
          .filter(Boolean)
          .join(' · '),
        '',
      ),
    )
    start = null
  }
  return rows.length
    ? card(
        delta
          ? notice(
              delta.previous +
                ' → ' +
                delta.current +
                ' mAh · ' +
                (delta.gain > 0 ? '+' : '') +
                delta.gain +
                ' mAh delivered',
            )
          : '',
        h('Reported phases'),
        details('Attempts · ' + rows.length, stack(...rows.reverse())),
      )
    : ''
}
function reviewTime(wait) {
  return dt(wait.due) + (wait.until ? ' – ' + dt(wait.until) : '')
}
function moduleActions(x, fitted) {
  const continuing = x.protocol && !x.protocol.complete
  const test = j.path === 'full' || continuing
  const needsPhase = test && (!x.capacity || continuing)
  const hasMethod = j.profile || continuing
  const awaitingDecision = x.screen && !gaps(x, j).length && x.grade === 'pending'
  const next = nextScreen(x)
  const further = nextDecision(x)
  const screen = btn(
    fitted ? 'Transcribe prior screen' : x.screen ? 'Repeat screen' : 'Record screen',
    fitted ? 'externalScreen' : 'screen',
    !x.screen || x.grade === 'retest' ? 'primary' : '',
    x.id,
  )
  const decide = btn('Record decision', 'decision', awaitingDecision ? 'primary' : '', x.id)
  const actions = awaitingDecision ? [decide, screen] : [screen, decide]
  if (x.screen && !fitted) {
    if (next) actions.push(btn('Screen next · ' + next.label, 'screen', '', next.id))
    if (x.grade !== 'pending' && further)
      actions.push(primary('Review ' + further.label, 'decision', further.id))
  }
  const tests =
    x.screen && !fitted
      ? stack(
          row(
            hasMethod
              ? btn('Log F6 start', 'start', needsPhase ? 'primary' : '', x.id)
              : btn('Set bench method', 'profile', needsPhase ? 'primary' : ''),
            !hasMethod && [s.shelf, ...s.jobs].some((v) => v !== j && v.profile)
              ? btn('Reuse method', 'reuseProfile')
              : '',
            continuing ? btn('Cancel sequence', 'cancelProtocol', '', x.id) : '',
            !continuing
              ? btn('Retention', 'retention', test && x.capacity && !x.retention ? 'primary' : '', x.id)
              : '',
            !continuing
              ? btn(
                  'Load result',
                  'load',
                  test && x.capacity && x.retention && !x.load ? 'primary' : '',
                  x.id,
                )
              : '',
          ),
        )
      : ''

  return stack(row(...actions), tests && !test ? details('More tests', tests) : tests)
}
function missedTrial(x) {
  if (exercise !== 'missed' || x?.id !== 'm1') return false
  const end = x.history.find((event) => event.action === 'end')
  return end && (x.run?.ended === end.details.at || x.wait?.start === end.details.at)
}
function moduleView() {
  const run = m.run,
    w = m.wait,
    blocked = m.hold || j.hold,
    fitted = j.start === 'built' || !isLoose(s, m)
  const evidence = [
    [
      m.screen?.alternative?.instrument || 'RC3563 screen',
      m.screen ? m.screen.v + ' V · ' + m.screen.ir + ' mΩ · ' + m.screen.group : 'Unknown',
    ],
    ['Discharged', m.capacity ? m.capacity.mah + ' mAh · ' + m.capacity.group : 'Unknown'],
    [
      'Retention',
      m.retention ? m.retention.drop + ' mV loss in ' + diff(m.retention.start, m.retention.end) : 'Unknown',
    ],
    [
      'Response under load',
      m.load ? m.load.sag + ' mV sag at ' + m.load.amps + ' A · ' + m.load.seconds + ' s' : 'Unknown',
    ],
  ]
  const free = !run && !w && !blocked
  return stack(
    `<div class="split">${row(mark(m), pill(m.id))}${row(btn('Note', 'note', '', m.id), hold(m.id))}</div>`,
    `<div class="grid">${stack(
      card(
        '<div class="split">' + k(j.name) + btn('Change path', 'path', 'text') + '</div>',
        `<h1>${esc(m.label)}</h1>`,
        muted([m.serial, m.location, paths[j.path]].filter(Boolean).join(' · ')),

        (run || w) && !m.hold
          ? ''
          : finding(
              m.hold?.reason ||
                (pendingPlacement(s, m)
                  ? 'Build sheet entry · placement unconfirmed'
                  : isFitted(s, m)
                    ? 'Fitted module'
                    : m.grade === 'pending'
                      ? m.screen
                        ? 'Screen recorded'
                        : 'No screen yet'
                      : gradeText(m)),
              [
                m.screen ? m.screen.v + ' V · ' + m.screen.ir + ' mΩ' : 'No current reading',
                decisionReason(m),
                unknowns(m).length ? 'Unknown · ' + unknowns(m).join(', ') : '',
              ]
                .filter(Boolean)
                .join(' · '),
              m.hold
                ? run
                  ? 'Reconcile F6 ' + run.channel
                  : w
                    ? 'Record or cancel the pending check.'
                    : 'Review the recorded issue.'
                : j.start === 'built' || pendingPlacement(s, m)
                  ? 'Check identity against the build sheet.'
                  : fitted
                    ? 'Check the slot record. Record a move to the shelf after removal.'
                    : advice(m, j),
            ),
        j.hold
          ? notice('Pack on hold. Restrict entries to observations and incident reconciliation.', 'bad')
          : '',
        exercise === 'missed' && m.id === 'm1' && m.hold && m.history.at(-1).action === 'recheck'
          ? notice('Trial · the late reading stays in history. Record the recheck.', 'warn')
          : '',
        m.hold && !run && !w ? stack(btn('Record recheck', 'resolve', '', m.id)) : '',
        run
          ? stack(
              notice(
                'F6 ' +
                  run.channel +
                  ' · ' +
                  run.phase +
                  ' · cycle ' +
                  run.cycle +
                  ' · ' +
                  dt(run.start) +
                  ' · ' +
                  run.setA +
                  ' A set / ' +
                  run.observedA +
                  ' A reported.' +
                  (run.finished ? ' End reported.' : ' Confirm equipment status in person.'),
                'warn',
              ),
              row(
                !run.finished ? primary('Record phase end', 'end', m.id) : '',
                run.finished || blocked
                  ? btn('Confirm vacancy', 'release', run.finished ? 'primary' : '', m.id)
                  : '',
              ),
              details('Frozen settings', info(run.profile)),
            )
          : '',
        w
          ? stack(
              notice(
                reviewStatus(w) + ' · ' + w.kind + ' · ' + reviewTime(w),
                reviewStatus(w) === 'Window missed' ? 'bad' : 'warn',
              ),
              row(
                btn('Record reading', 'recheck', reviewStatus(w) === 'Scheduled' ? '' : 'primary', m.id),
                btn('Cancel check', 'cancelWait', '', m.id),
              ),
            )
          : '',
        free ? moduleActions(m, fitted) : '',
        row(
          btn('Move', 'place', '', m.id),
          j.start !== 'single' ? btn('Start single job', 'singleJob', '', m.id) : '',
          btn('Link to job', 'linkTo', '', m.id),
        ),
        linked(s, m.id).length
          ? details('Linked jobs · ' + linked(s, m.id).length, stack(...linked(s, m.id).map(jobRow)))
          : '',
        details(
          'Identity and corrections',
          row(
            btn('Insulation record', 'isolation', '', m.id),
            btn('Edit identity', 'rename', '', m.id),
            m.history.length ? btn('Correction', 'correct', '', m.id) : '',
          ),
        ),
      ),
      trend(m),
      details(
        'History · ' + m.history.length,
        stack(
          muted('Origin · ' + m.source + (m.origin ? ' / ' + m.origin : '')),
          ...m.history
            .map((e, i) =>
              details(i + 1 + ' · ' + e.action + ' · ' + e.label + ' · ' + dt(e.time), info(e.details)),
            )
            .reverse(),
        ),
      ),
    )}
    ${stack(
      card(
        k('Current evidence'),
        info(Object.fromEntries(evidence)),
        comparison(m),
        free && !fitted && j.start !== 'built' && !j.hold
          ? btn('Record external AC evidence', 'externalScreen', '', m.id)
          : '',

        m.screen ? muted('Measured ' + dt(m.screen.at) + ' · ' + m.screen.temp + ' °C') : '',
        m.screen?.alternative ? details('AC method', info(m.screen.alternative)) : '',
        m.screen?.external ? details('External evidence', info(m.screen.external)) : '',
      ),
      firstSteps(),
      deviceNotes(),
    )}</div>`,
  )
}
function bench() {
  const live = inUse(s)
  return stack(
    h('Charger assignments'),
    muted('All jobs and shelf stock. Check the display before recording the end.'),
    ...['A', 'B'].map(
      (unit) =>
        `<div>${k('HOTA F6 · ' + unit)}<div class="lanes">${channels
          .filter((c) => c.startsWith(unit))
          .map((ch) => {
            const x = live.find((v) => v.run.channel === ch),
              r = x?.run
            return `<div class="tile ${x ? '' : 'empty'}">${k(ch)}${
              x
                ? `<h2>${esc(x.label)}</h2>${mark(x)}<b>${r.finished ? 'Awaiting release' : r.phase + ' · ' + r.cycle}</b>
        ${muted(dt(r.start) + ' · ' + r.observedA + ' A')}${r.setA !== r.observedA ? notice('Current differs', 'warn') : ''}
        ${primary('Open', 'module', x.id)}`
                : muted('Unassigned')
            }</div>`
          })
          .join('')}</div></div>`,
    ),
    channelLog(),
    j.profile
      ? details('Saved method · ' + j.profile.ref, info(j.profile))
      : notice('Save the F6 settings for this test or reuse a method.', 'warn'),
    row(
      btn(j.profile ? 'New method revision' : 'Save bench method', 'profile'),
      [s.shelf, ...s.jobs].some((x) => x.profile && x !== j) ? btn('Reuse method', 'reuseProfile') : '',
      btn('Choose module', 'inventory'),
    ),
    deviceNotes(),
  )
}
const nameList = (ids) =>
  ids
    .map((id) => {
      const x = byId(s, id)
      return members(s, j).filter((v) => v.label.toLowerCase() === x.label.toLowerCase()).length === 1
        ? x.label
        : '@' + id
    })
    .join(', ')
function layoutChanges(map) {
  if (!map) return ''
  return stack(
    map.changedBlocks?.length ? notice('Changed blocks · ' + map.changedBlocks.join(', ')) : '',
    map.changedUnpaired ? notice('Unpaired slot changed · ' + slotOrder(j.size, map.blockMap).at(-1)) : '',
  )
}
function mappedBlock(slot, map) {
  return blockName(slotOrder(j.size, map).indexOf(slot), j.size)
}
function mapMember(x, slot, preview) {
  const name = preview ? '<strong>' + esc(x.label) + '</strong>' : openM(x)
  return row(
    name,
    muted(['Slot ' + slot, x.id, x.serial || 'No serial'].join(' · ')),
    x.hold ? pill('Hold', 'bad') : '',
  )
}
function mapView(map) {
  const preview = map.rev === 'preview' || map.rev === 'suggestion'
  const order = slotOrder(j.size, map.blockMap)
  return stack(
    muted(
      'Revision ' +
        map.rev +
        ' · ' +
        dt(map.at) +
        ' · ' +
        (map.direction || j.review?.direction || 'Review direction'),
    ),
    map.stale ? notice(map.stale, 'bad') : '',
    map.lockedSlots?.length ? muted('Locked planned slots · ' + map.lockedSlots.join(', ')) : '',
    layoutChanges(map),
    `<div class="pack">${Array.from({ length: Math.ceil(j.size / 2) }, (_, i) => {
      const slots = order.slice(i * 2, i * 2 + 2)
      const [a, b] = slots.map((slot) => byId(s, map.ids[slot - 1])),
        r = b && pair(a, b)
      if (!b) return card(k('Unpaired · slot ' + slots[0]), mapMember(a, slots[0], preview))
      return `<article class="tile">${k('Block ' + (i + 1) + ' · slots ' + slots.join(' / '))}
      ${mapMember(a, slots[0], preview)}
      ${mapMember(b, slots[1], preview)}
      ${muted('Limiting mAh ' + (r.weak ?? '—') + ' · gap ' + (r.gap ?? '—'))}
      ${muted('Sum mΩ ' + (r.ir ?? '—') + ' · ΔmV ' + (r.spread ?? '—') + ' · sag mV ' + (r.sag ?? '—'))}</article>`
    }).join('')}</div>`,
  )
}
function groupDescription(group, differences) {
  const values = [group.fields['AC group']]
  for (const key of differences) {
    if (key === 'AC group') continue
    const value = group.fields[key]
    if (key === 'AC method')
      values.push(
        value
          ? [value.instrument, value.frequencyHz + ' Hz', value.method, value.reference].join(' · ')
          : 'RC3563',
      )
    else
      values.push(key + ' · ' + value + (key === 'Load current' ? ' A' : key === 'Load duration' ? ' s' : ''))
  }
  return values.join(' · ')
}
function candidateGroups(groups, differences) {
  return stack(
    differences.length
      ? notice('Different ' + differences.join(', ') + '. Compare one group at a time.', 'warn')
      : '',
    ...groups.map((group) =>
      details(
        group.items.length + ' · ' + groupDescription(group, differences),
        stack(
          ...group.items.map((x) =>
            task(
              x.label + ' · ' + (x.serial || x.id),
              [
                x.screen.v + ' V',
                x.screen.ir + ' mΩ',
                x.capacity && x.capacity.mah + ' mAh',
                decisionReason(x),
                unknowns(x).length && 'Unknown · ' + unknowns(x).join(', '),
              ]
                .filter(Boolean)
                .join(' · '),
              openM(x),
            ),
          ),
        ),
      ),
    ),
  )
}
function trialSheet() {
  if (exercise !== 'slots' || j.id !== 'j1') return ''
  if (!j.actual || j.actual.stale) return row(sheetLink, muted('Use the sheet to record the actual order.'))
  const changed = j.actual.ids.flatMap((id, i) => {
    const slot = i + 1
    const number = slot === 3 ? 18 : slot === 18 ? 3 : slot
    return byId(s, id).serial === '000SIM-' + String(number).padStart(2, '0') ? [] : [slot]
  })
  return changed.length
    ? stack(
        notice('Trial A · recheck slots ' + changed.join(', '), 'warn'),
        row(sheetLink, page === 'pack' ? '' : btn('Review order on pack', 'pack')),
      )
    : notice('Trial A · all 20 serials match the sheet. Pack checks are separate.')
}
function pack() {
  const stock = selected(s, j),
    { groups, largest, differences } = comparisonGroups(stock, j),
    built = j.start === 'built'
  return stack(
    h(built ? 'Assembled pack' : 'Pack planning'),
    trialSheet(),
    notice(
      dimensions(j) +
        ' · ' +
        (j.review?.direction ||
          'Confirm orientation and diagnostic numbering against the service reference.') +
        ' Pair values use current comparable evidence. A dash means unknown.',
    ),
    j.packId ? btn('Open live slots', 'slots', '', j.packId) : '',
    originalBlocks(),
    j.hold ? vehicleEvidence() : '',
    !built
      ? row(
          pill(stock.length + ' candidates'),
          differences.length ? pill(largest + ' in largest group') : '',
          pill(Math.max(0, j.size - largest) + ' short', largest < j.size ? 'warn' : 'ok'),
          largest < j.size && !j.hold ? stockLink() : '',
          j.review?.direction && largest >= j.size && !j.hold
            ? btn('Review order', 'plan', !j.plan || j.plan.stale ? 'primary' : '')
            : btn('View modules', 'inventory'),
        )
      : '',
    row(
      j.review?.direction && (built || (j.plan && !j.plan.stale)) && !j.hold
        ? btn('Record actual order', 'actual', !j.actual || j.actual.stale ? 'primary' : '')
        : '',
      j.start === 'fault' && !j.diagnostic
        ? btn('Record diagnostics', 'diagnostic')
        : btn('Set slot direction', 'review', !j.review?.direction && !j.hold ? 'primary' : ''),
      btn('Print', 'print'),
    ),
    j.actual ? stack(h('As built'), mapView(j.actual)) : '',
    j.plan ? stack(h('Proposed order'), mapView(j.plan)) : '',
    !built && stock.length ? candidateGroups(groups, differences) : '',
    details(
      'Recorded layout revisions',
      stack(
        ...j.versions.map((x) =>
          task(x.kind + ' · ' + x.rev + ' · ' + dt(x.at), x.labels?.join(', ') || nameList(x.ids), ''),
        ),
      ),
    ),
    notice(
      'Confirm the weaker member and check outliers first. Series capacities never add. A summed resistance or sag is a comparison estimate.',
      'warn',
    ),
  )
}
function quality() {
  const issue = fittedIssue(s, j)
  return stack(
    h('Verification record'),
    trialSheet(),
    !j.review
      ? notice('Record the exact procedure, scope and verified mapping first.', 'warn')
      : details('Service review', info(j.review)),
    row(
      btn('Record diagnostics', 'diagnostic'),
      btn('Set slot direction', 'review'),
      btn('Actual map', 'pack'),
    ),
    originalBlocks(),
    j.qa
      ? details('Pre-install record', info(j.qa), true)
      : !j.actual || j.actual.stale || j.hold
        ? task(
            'Review required',
            j.hold?.reason || j.actual?.stale || 'Confirm the actual slot order first.',
            btn('Review pack', 'pack'),
          )
        : issue
          ? task(issue.label, issue.reason, primary('Review module', 'module', issue.id), 'bad')
          : task(
              'Pre-install evidence · revision ' + j.actual.rev,
              j.actual.source + ' · ' + j.actual.direction,
              primary('Record checks', 'qa'),
            ),
    vehicleEvidence(),
    row(btn('Record vehicle result or fault', 'vehicle'), btn('Print report', 'report')),
    deviceNotes(),
  )
}
function records() {
  return stack(
    practice
      ? card(
          h('Practice records'),
          muted('Temporary session · downloads disabled.'),
          btn('Print report', 'report'),
        )
      : card(
          h('Back up the workshop'),
          muted(
            'The SQLite file includes every job, event and occupied channel. Save it outside Docker. JSON and CSV are reading copies.',
          ),
          row(
            primary('SQLite backup', 'backup'),
            btn('Snapshot JSON', 'export'),
            btn('Event log JSON', 'audit'),
            btn('CSV', 'csv'),
            btn('Print report', 'report'),
          ),
          muted(
            'Last backup download requested here · ' +
              (prefs.getItem('backup') ? dt(prefs.getItem('backup')) : 'none'),
          ),
        ),
    row(btn('Add job note', 'note'), btn('Find or move module', 'find'), btn('Change path', 'path')),
    isShelf() ? '' : btn('Delete job', 'deleteJob', 'danger', j.id),
    h(isShelf() ? 'Shelf events' : 'Job events'),
    ...j.events
      .slice()
      .reverse()
      .map((e) => details(e.action + ' · ' + dt(e.time), info(e))),
  )
}

let editing
function draftKey(edit) {
  const x = byId(s, edit.id)
  const layout = [j?.review?.at, j?.plan?.rev, j?.actual?.rev, j?.actual?.stale, j?.packId && physical(s, j)]
  const scope = {
    assign: packFocus,
    actual: layout,
    qa: layout,
    vehicle: [layout, j?.qa?.at],
    end: x?.run?.start,
    release: x?.run?.start,
    recheck: x?.wait?.start,
    cancelWait: x?.wait?.start,
    start: x?.lastPhaseAt,
  }[edit.action]
  return JSON.stringify(['bench-draft', j?.id, edit.action, edit.id, scope])
}
// A local time may occur twice, once, or never. Test the offsets either side
// of the date against the device clock instead of normalising the entry.
function deviceTimes(value) {
  const wall = Date.parse(value + 'Z')
  if (!Number.isFinite(wall)) return []
  const offsets = new Set([-1, 0, 1].map((day) => new Date(wall + day * 86400000).getTimezoneOffset()))
  return [...offsets]
    .map((offset) => new Date(wall + offset * 60000))
    .filter((date) => date.getTime() - date.getTimezoneOffset() * 60000 === wall)
    .sort((a, b) => a - b)
}
function updateTimeChoice() {
  const input = $('#entry [name=at]')
  if (!input) return
  $('#timeHelp')?.remove()
  input.setCustomValidity('')
  if (!input.value) return
  const times = deviceTimes(input.value)
  if (times.length === 1) return
  const help = document.createElement('div')
  help.id = 'timeHelp'
  input.closest('label').after(help)
  if (!times.length) {
    help.className = 'notice warn'
    help.textContent = 'Clock skipped this local time. Check the recorded time.'
    input.setCustomValidity(help.textContent)
    return
  }
  help.innerHTML =
    '<label>Clock repeated · which time?<select required id="timeChoice"><option value="">Choose…</option></select></label>'
  times.forEach((time, index) => {
    const minutes = -time.getTimezoneOffset()
    const pad = (n) => String(n).padStart(2, '0')
    const offset =
      (minutes < 0 ? '-' : '+') + pad(Math.floor(Math.abs(minutes) / 60)) + ':' + pad(Math.abs(minutes) % 60)
    $('#timeChoice').add(new Option((index ? 'Second' : 'First') + ' · UTC' + offset, time.toISOString()))
  })
}
function observationTime(value) {
  const times = deviceTimes(value)
  if (times.length === 1) return times[0]
  return times.find((time) => time.toISOString() === $('#timeChoice')?.value)
}
function previewReview() {
  const status = $('#reviewPreview')
  const time = observationTime($('#entry [name=at]').value)?.getTime()
  const window = byId(s, editing.id).wait
  const valid = Number.isFinite(time) && time >= Date.parse(window.start)
  const timing = valid && reviewStatus(window, time)
  status.textContent =
    'Entered time · ' +
    (!valid
      ? 'Check the observation time.'
      : timing === 'Due now'
        ? 'Within the recorded window'
        : (timing === 'Scheduled' ? 'Early' : 'Late') + ' · Saving records a hold.')
  status.className = timing === 'Due now' ? 'muted' : 'notice warn'
}
function restoreDraft(edit) {
  const entry = $('#entry')
  const draft = JSON.parse(tab.getItem(draftKey(edit)) || 'null')
  if (!draft) return
  entry.insertAdjacentHTML(
    'afterbegin',
    row(btn('Restore unsaved fields', 'restoreDraft'), btn('Discard draft', 'discardDraft')),
  )
}
function dialog(title, fields, action = '', id = '', submit = 'Save record') {
  stopCamera()
  editing = { action, id, version: s.version, token: crypto.randomUUID() }
  modal.innerHTML = `<div class="split dialoghead"><h2 id="heading">${practice ? 'Practice · ' : ''}${esc(title)}</h2>${btn('Close', 'close', 'text')}</div>
  <form class="stack" id="entry">${fields}<div id="error" role="alert"></div>${action ? `<button class="primary">${esc(submit)}</button>` : ''}</form>`
  if (practice) {
    const hint = {
      ...(missedTrial(byId(s, id))
        ? {
            release: 'Fictional log · B3 is vacant and Demo 01 is on Rack A.',
            recheck: 'Fictional observation now · 7.5 V and 22 °C. Leave timing unchecked.',
          }
        : {}),
      ...(exercise === 'missed' && id === 'm1' && byId(s, id)?.history.at(-1)?.action === 'recheck'
        ? { resolve: 'Fictional review · missed window documented, previous result withdrawn.' }
        : {}),
      ...(exercise === 'slots' && j?.id === 'j1'
        ? {
            qa: 'Use only fictional evidence. Leave any check you cannot document open.',
          }
        : {}),
      single: 'Try the proposed label. Record a made-up location such as Rack A.',
      screen:
        'Fictional example · no concern, 7.6 V, 8 mΩ, 22 °C, group Trial. These are sample observations only.',
      decision: 'Try Retest. Record what is missing, such as a comparable second reading.',
      diagnostic: 'Try block 4 and enter “Fictional scan at rest” for the conditions.',
      review: 'Use a fictional diagram. Try “Slot 1 at marker A, count towards B”.',
      add: 'Try Fill to create numbered labels, then enter a fictional location.',
    }[action]
    if (exercise === 'slots' && j?.id === 'j1' && action === 'actual')
      $('#entry').insertAdjacentHTML(
        'afterbegin',
        row(sheetLink, muted('Scan or type each serial. Reference · Trial A.')),
      )
    if (hint) $('#entry').insertAdjacentHTML('afterbegin', notice(hint, 'warn'))
  }
  if (['screen', 'decision', 'add', 'recheck', 'qa'].includes(action)) {
    const entry = $('#entry')
    entry.classList.add('quickEntry')
    const bar = document.createElement('div')
    bar.className = 'saveBar'
    bar.append(entry.querySelector('button.primary'))
    if (action === 'add' && j.start !== 'built' && !j.hold)
      bar.insertAdjacentHTML(
        'beforeend',
        '<button type="submit" data-first="1">Register and screen first</button>',
      )
    const next = entry.querySelector('[data-next],[data-decide]')
    if (next) bar.append(next)
    entry.append(bar)
    if (action === 'qa') {
      bar.insertAdjacentHTML('afterbegin', '<span role="status" id="checkProgress"></span>')
      checkProgress()
    }
    if (action === 'recheck') entry.elements.v.enterKeyHint = 'next'
    if (action === 'screen') {
      for (const name of ['v', 'ir', 'temp']) entry.elements[name].enterKeyHint = 'next'
    }
  }
  if (action) restoreDraft(editing)
  if (action === 'plan') updateSelection()
  updateTimeChoice()
  if (action === 'recheck') previewReview()
  if (action === 'actual') showScanSlot($('#entry'))
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
  const focus = { screen: 'condition', decision: 'grade', recheck: 'v' }[action]
  if (focus && !modal.querySelector('[data-go=restoreDraft]'))
    $('#entry').elements[focus].focus({ preventScroll: true })
}
function checkProgress() {
  const count = Object.keys(checks).filter((key) => $('#entry').elements[key].checked).length
  $('#checkProgress').textContent = count + ' / ' + Object.keys(checks).length + ' checks'
}
function nextLabel() {
  const taken = new Set(s.modules.map((x) => x.label.toLowerCase()))
  let i = s.modules.length + 1
  while (taken.has('m' + String(i).padStart(3, '0'))) i++
  return 'M' + String(i).padStart(3, '0')
}
function form(a, id, screenGroup = '') {
  const x = byId(s, id),
    label = x ? ' · ' + x.label : ''
  const show = (t, ...fields) => dialog(t + label, fields.join(''), a, id)
  const ref = input('ref', 'Method or source · include the revision or date')
  const reviewer = opt('reviewer', 'Operator · optional', j?.operator)
  const reason = area('reason', 'Reason')
  switch (a) {
    case 'newPack':
      return show('Add pack', input('name', 'Pack name'), sizeOptions())
    case 'singleJob':
      return show(
        'Start single job',
        muted(x.location),
        input('name', 'Job name', x.label + ' · test ' + (s.jobs.length + s.deletedJobs.length + 1)),
        routeChoice(j?.path),
      )
    case 'deleteJob':
      return dialog(
        'Delete ' + context(s, id).name + '?',
        muted(
          'Remove this job from the list. Keep modules, slots and results. You can restore the job later.',
        ),
        a,
        id,
        'Delete job',
      )
    case 'restoreJob':
      return dialog('Restore job', muted(s.deletedJobs.find((x) => x.id === id).name), a, id, 'Restore job')
    case 'place':
      return show(
        'Move module',
        muted('Current location · ' + x.location),
        pick(
          'packId',
          'Move to',
          {
            shelf: 'Shelf',
            ...Object.fromEntries(s.packs.map((v) => [v.id, v.name + ' · ' + v.size + ' slots'])),
          },
          'shelf',
        ),
        '<div id="destination">' +
          input('location', 'Shelf location', isLoose(s, x) ? x.location : '') +
          '</div>',
      )
    case 'assign': {
      const p = packById(s, packFocus)
      const available = s.modules.filter((m) => !m.run && !m.wait && !m.hold)
      if (!available.length)
        return dialog(
          'No available modules',
          stack(muted('Register a loose module on the shelf.'), btn('Open bench', 'shelf')),
        )
      return show(
        p.name + ' · slot ' + id,
        pick(
          'moduleId',
          'Choose a module',
          Object.fromEntries(
            available.map((m) => [m.id, m.label + ' · ' + (m.serial || m.id) + ' · ' + m.location]),
          ),
        ),
        muted('A move frees the previous slot.'),
      )
    }
    case 'linkStock': {
      const available = members(s, s.shelf).filter((v) => !j.moduleIds.includes(v.id))
      return show(
        'Link shelf stock',
        row(btn('Select all', 'selectStock'), btn('Clear', 'clearStock')),
        muted('Link existing records. Locations stay the same.'),
        ...available.map(
          (v) =>
            '<label class="tick"><input type="checkbox" name="stockId" value="' +
            esc(v.id) +
            '"><span>' +
            esc([v.label, v.serial || v.id, v.location, v.hold ? 'Hold' : v.grade].join(' · ')) +
            '</span></label>',
        ),
      )
    }
    case 'link':
      return show('Link to ' + j.name, muted('Keep the current location and test history.'))
    case 'linkTo': {
      const available = s.jobs.filter((v) => !isBench(v) && !v.moduleIds.includes(id))
      if (!available.length)
        return dialog(
          'No other pack job',
          stack(muted('Create a job or open an existing link.'), btn('New job', 'newJob')),
        )
      return show(
        'Link module',
        pick('targetJob', 'Job', Object.fromEntries(available.map((v) => [v.id, v.name]))),
      )
    }
    case 'reuseProfile':
      return show(
        'Reuse a bench method',
        pick(
          'sourceId',
          'Saved method',
          Object.fromEntries(
            [s.shelf, ...s.jobs]
              .filter((v) => v !== j && v.profile)
              .map((v) => [v.id, v.name + ' · ' + v.profile.ref]),
          ),
        ),
        muted('Check the method before recording a new run.'),
      )
    case 'single':
      return show(
        'Register one module',
        input('label', 'Label on module', nextLabel()),
        opt('serial', 'Module serial or QR text'),
        qrPhoto('serial'),
        input(
          'source',
          'Source pack or donor lot',
          j.diagnostic?.source || packById(s, j.packId)?.name || j.name,
        ),
        opt('origin', 'Original slot if known'),
        input('location', 'Current rack or location', isShelf() ? 'Shelf' : ''),
        opt('concern', 'Any concern · automatically places a hold'),
      )
    case 'add':
      return dialog(
        'Register modules',
        stack(
          input(
            'source',
            'Source pack or donor lot',
            j.diagnostic?.source || packById(s, j.packId)?.name || j.name,
          ),
          input('location', 'Current rack or location', isShelf() ? 'Shelf' : ''),
          area('lines', 'One per line · label, serial, original slot'),
          muted('Only the label is required. Example N8,QR00123,16.'),
          row(j.size ? btn('Fill 01–' + j.size, 'fill') : '', btn('Single module or QR', 'single')),
        ),
        a,
        '',
        'Register modules',
      )
    case 'rename':
      return show(
        'Identity',
        input('label', 'Friendly name', x.label),
        opt('serial', 'Exact serial or QR text', x.serial),
        qrPhoto('serial'),
        reason,
      )
    case 'note':
      return show('Add note', area('note', 'Observation, DTC, location or context'))
    case 'correct':
      return show(
        'Correct an observation',
        notice(
          'The original stays visible. Active evidence is withdrawn for fresh entry and any affected plan needs review.',
          'warn',
        ),
        pick(
          'index',
          'Original event',
          Object.fromEntries(x.history.map((e, i) => [i + 1, i + 1 + ' · ' + e.action + ' · ' + dt(e.time)])),
        ),
        reason,
        area('note', 'Corrected value, unit and context'),
      )
    case 'hold':
      return show('Record hold', reason)
    case 'resolve':
      return show(
        'Review hold',
        notice((x || j).hold?.reason || 'No hold', 'bad'),
        area('resolution', 'What did the recheck show?'),
      )
    case 'diagnostic':
      return show(
        'Original fault evidence',
        notice(
          'Record the original codes and scan conditions. A block reading cannot identify the weak module.',
          'warn',
        ),
        input('source', 'Original pack label', j.diagnostic?.source || packById(s, j.packId)?.name || j.name),
        input('codes', 'Exact DTC and detail code, or symptoms', j.fault),
        num('block', 'Confirmed suspect block · 1–' + blockCount(j) + ' if known', false),
        area(
          'series',
          'Optional ' + blockCount(j) + ' block voltages in V · same scan, block 1 first',
          '',
          false,
        ),
        area('context', 'Scan conditions, freeze frame, fault tree or missing evidence'),
        tick('concern', 'Additional safety concern', false),
      )
    case 'review':
      return show(
        'Set slot direction',

        j.start === 'fault'
          ? notice(
              'Save DTCs and INF codes, freeze frame, conditions and block readings before losing the evidence. P0AA6 needs the correct isolation diagnostic path. Check the sense circuit, connectors and cooling before assigning a weak module.',
            )
          : '',
        input('direction', 'Where is slot 1? Which way do the pairs run?', j.review?.direction),
        opt('ref', 'Method or vehicle diagram and revision', j.review?.ref),
        details(
          'Custom monitored block map',
          stack(
            muted(
              'Use the diagram for this vehicle. List physical slots in ECU block order, two per block. Put an unpaired slot last. Leave blank for consecutive pairs.',
            ),
            opt('blockMap', 'Physical slots in block order', j.review?.blockMap?.join(', ')),
          ),
          !!j.review?.blockMap,
        ),
        area('outcome', 'Findings', j.review?.outcome, false),
      )
    case 'path':
      return show(
        'Evidence path',
        pick('path', 'Path', paths, j.path),
        muted(
          (isShelf() ? 'Applies to all loose stock. ' : '') +
            'Fast uses the screen. Full adds discharge, retention and load.',
        ),
      )
    case 'screen':
    case 'externalScreen':
      return show(
        a === 'externalScreen' ? 'Record external AC evidence' : 'RC3563 screen',
        a === 'externalScreen'
          ? stack(
              details(
                'Other four-wire AC meter',
                stack(
                  tick('alternative', 'Use a different reviewed AC method for this report', false),
                  opt('qualification', 'Method reference and revision'),
                  num('frequencyHz', 'Test frequency · Hz', false),
                  muted(
                    'Compare only matching instruments, ranges and methods. Exclude DC sag and ECU readings.',
                  ),
                ),
              ),
              input('source', 'Measurement report and record reference'),
              input('instrument', 'Reported instrument identity and range'),
              input('method', 'Documented preparation, rest and contact method'),
              area('uncertainty', 'Reported uncertainty or limitations'),
              pick('status', 'Reported result status', {
                comparable: 'Completed and reviewed as comparable',
                observation: 'Incomplete or comparability unverified',
              }),
            )
          : '',
        j.start === 'built' || !isLoose(s, x)
          ? notice('Existing record only. No connection to an assembled pack.')
          : muted([x.id, x.serial, x.location].filter(Boolean).join(' · ')),
        a === 'externalScreen'
          ? input('at', 'Actual observation time · device local time', '', 'datetime-local')
          : clock('Observed · device time'),
        pick('condition', 'Label, case and terminals', {
          clear: 'Compatible · no concern',
          concern: 'Damage, heat, leak or doubt · hold',
        }),
        '<div id="readings" class="stack">' +
          cols(num('v', 'Rested DC · V', false), num('ir', 'AC resistance · mΩ', false)) +
          cols(num('temp', 'Temp · °C', false), opt('location', 'Location', x.location)) +
          opt('group', 'Group · matched conditions', screenGroup) +
          '</div>',
        opt('notes', 'Notes'),
        details(
          'How to screen',
          stack(
            muted(
              'Check identity and compatibility. Look for leaks, heat, swelling or damage. Record any concern first.',
            ),
            muted(
              'For an isolated module, record stable four-wire RC3563 readings after the method’s rest period. Use the same group for matching rest, temperature band, meter range and contact method.',
            ),
            '<a href="/references#screening" target="_blank" rel="noopener">Screening references</a>',
          ),
        ),
        a === 'screen' && j.start !== 'built' && nextScreen(x)
          ? '<button type="submit" data-next="1">Save and screen next · ' +
              esc(nextScreen(x).label) +
              '</button>'
          : '',
      )
    case 'decision':
      return show(
        'Record decision',
        muted([x.id, x.serial, x.location].filter(Boolean).join(' · ')),
        '<strong>' +
          esc(
            [
              x.screen ? x.screen.v + ' V / ' + x.screen.ir + ' mΩ' : 'No current screen',
              x.capacity && x.capacity.mah + ' mAh discharge',
              x.retention && x.retention.drop + ' mV retention drop',
              x.load && x.load.sag + ' mV sag at ' + x.load.amps + ' A',
            ]
              .filter(Boolean)
              .join(' · '),
          ) +
          '</strong>',
        comparison(x),
        gaps(x, j).length ? notice('Before planning · ' + gaps(x, j).join(', '), 'warn') : '',
        unknowns(x).length && j.path === 'fast' ? muted('Unknown · ' + unknowns(x).join(', ')) : '',
        pick('grade', 'Decision', {
          ...(!gaps(x, j).length && !j.hold ? { candidate: 'Candidate for planning' } : {}),
          retest: 'Retest',
          spare: 'Spare',
          reject: 'Reject',
        }),
        area('reason', 'Reason or limitation'),
        details(
          'How to decide',
          muted(
            'Use your method’s criteria. Select Retest for uncertainty, Spare for stock outside this group or Reject for confirmed failure. Use Hold for a safety concern.',
          ),
        ),
        nextDecision(x)
          ? '<button type="submit" data-decide="1">Save and review ' +
              esc(nextDecision(x).label) +
              '</button>'
          : '',
      )
    case 'isolation':
      return show(
        'Insulation evidence',
        notice('Record an existing ZT-1000R result. Use the method for the exact test points.', 'warn'),
        clock(),
        input('points', 'Object, terminal sides and reference point'),
        input('method', 'Instrument, test configuration, duration and procedure'),
        num('testV', 'Reported test voltage · V'),
        cols(input('sense', 'Sense side · MΩ'), input('fuse', 'Service fuse side · MΩ')),
        muted('Use OL, <, > or unknown for readings outside the range. Record the range or limit.'),
        opt('notes', 'Range, limit, humidity or notes'),
        tick('reviewed', 'The readings meet the method limits', false),
        tick('concern', 'Unresolved concern or method unclear', false),
      )
    case 'profile':
      return show(
        'Save a bench method',
        muted(
          'Use a dated workshop test or a specific community method. Keep the settings and limits with each run.',
        ),
        pick('provenance', 'Source type', {
          workshop: 'Workshop test',
          community: 'PriusChat or other community source',
          manual: 'Manufacturer document',
          combined: 'Combined sources',
        }),
        ref,
        input('firmware', 'F6 units, firmware and instruments'),
        area('setup', 'F6 channels, supply limits and fixture'),
        area('sequence', 'Preparation, phase order and rests'),
        details(
          'Guide repeated cycles',
          stack(
            '<label>Phase order<select name="order"><option value="">Manual entry</option>' +
              '<option value="CD">Charge → discharge</option><option value="DC">Discharge → charge</option>' +
              '<option value="C">Charge only</option><option value="D">Discharge only</option></select></label>',
            num('cycles', 'Cycles in this method', false),
            muted('Optional review window after each phase, in minutes from the reported end.'),
            cols(num('reviewMin', 'Earliest · min', false), num('reviewMax', 'Latest · min', false)),
          ),
        ),
        area('charge', 'Charge A, peak termination and units, input cap and trickle state'),
        area('discharge', 'Internal discharge A and module endpoint V'),
        area('limits', 'Time and temperature limits per phase, monitoring and cooling'),
        area('stops', 'Stop conditions and applicable emergency procedure'),
        area('criteria', 'Review criteria and comparison rules'),
      )
    case 'cancelProtocol':
      return show('Cancel remaining phases', notice('This withdraws current discharge credit.'), reason)
    case 'start': {
      const step = protocolStep(x, j)
      const profile = step?.profile || j.profile
      return show(
        'Record manual start',
        muted('Record the actual start on the F6 for ' + x.id + ' · ' + x.location),
        details('Method · ' + profile.ref, info(profile)),
        step ? notice('Expected ' + step.phase + ' · cycle ' + step.cycle + ' of ' + step.total) : '',
        step?.complete ? tick('restart', 'Record a new sequence.') : '',
        cols(
          pick(
            'channel',
            'Free channel',
            Object.fromEntries(
              channels.filter((c) => !inUse(s).some((v) => v.run.channel === c)).map((c) => [c, c]),
            ),
          ),
          pick('phase', 'Task', { charge: 'NiMH charge', discharge: 'NiMH internal discharge' }, step?.phase),
        ),
        cols(input('cycle', 'Cycle number', step?.cycle, 'text', true, 'inputmode="numeric"'), clock()),
        cols(num('setA', 'Set · A'), num('observedA', 'Observed · A')),
        btn('Display matches saved method', 'sameSetup'),
        area('setup', 'Displayed settings, limits and preparation'),
      )
    }
    case 'end':
      return show(
        'Record ' + x.run.phase + ' end',
        notice(
          'Channel ' +
            x.run.channel +
            ' · started ' +
            dt(x.run.start) +
            ' · set ' +
            x.run.setA +
            ' A. Use the actual finish time. A partial result is retained outside comparisons.',
        ),
        clock(),
        pick('stop', 'Stop reason', {
          normal: 'Normal endpoint',
          timeout: 'Time limit',
          protection: 'Protection or capacity limit',
          heat: 'Abnormal heat',
          aborted: 'Interrupted',
          uncertain: 'Unknown',
        }),
        cols(
          num('actualA', 'Actual current · A', false),
          num('mah', x.run.phase === 'charge' ? 'Input · mAh' : 'Output · mAh', false),
        ),
        cols(num('v', 'End · V', false), num('temp', 'End · °C', false)),
        opt('message', 'Termination display and notes'),
        muted(
          'All four readings and the display message are required for a normal finish. Record a hold if uncertain.',
        ),
        x.run.phase === 'discharge' && x.run.profile.order === 'DC' && x.run.cycle === 1
          ? muted('First discharge · as-found baseline only.')
          : x.run.phase === 'discharge'
            ? stack(
                tick(
                  'comparable',
                  'Controlled charge, rest, current and endpoint verified. Exclude as-found and partial discharges.',
                  false,
                ),
                opt('group', 'Discharge comparison method · required if comparable', x.run.profile.ref),
              )
            : '',
        x.run.profile.reviewMax
          ? muted(
              'Review ' + x.run.profile.reviewMin + '–' + x.run.profile.reviewMax + ' min after completion.',
            )
          : num(
              'hours',
              'Optional next ' + (x.run.phase === 'charge' ? 'cooling' : 'rebound') + ' check · hours',
              false,
            ),
      )
    case 'release':
      return show(
        'Channel ' + x.run.channel,
        input('location', 'New physical location', x.run.from),
        tick('confirm', 'I confirmed the channel is physically vacant.'),
      )
    case 'retention':
      return show(
        'Charged-rest baseline',
        notice(
          'Use a stabilised charged baseline under the reviewed method. Record rebound separately. Any intervening work invalidates the comparison.',
        ),
        clock(),
        cols(num('v', 'Baseline · V'), num('temp', 'Temperature · °C')),
        num('hours', 'Review after · hours'),
        input('group', 'Preparation, storage conditions and timing method'),
      )
    case 'recheck':
      return show(
        'Record ' + x.wait.kind,
        muted([x.id, x.serial, x.location].filter(Boolean).join(' · ')),
        '<div class="notice"><strong id="reviewNow" role="status">' +
          esc(reviewStatus(x.wait)) +
          '</strong> · Sydney · ' +
          esc(reviewTime(x.wait)) +
          '</div>',
        input('at', 'When observed · device local time', localTime(23), 'datetime-local', true, 'step="any"'),
        btn('Use current time', 'observedNow', 'text'),
        '<div id="reviewPreview" role="status"></div>',
        cols(num('v', 'Observed · V'), num('temp', 'Temperature · °C')),
        tick('confirm', 'Timing and conditions confirmed. Leave unchecked to record an exception.', false),
      )
    case 'cancelWait':
      return show('Withdraw pending check', reason)
    case 'load':
      return show(
        'Prior controlled load result',
        notice(
          'Use an independently validated method. No DIY fixture needed. Record measured current, never a lamp rating.',
          'warn',
        ),
        clock(),
        input('group', 'Load, state, rest, sample time and temperature band'),
        cols(num('before', 'Pre-load · V'), num('under', 'Loaded · V')),
        cols(num('amps', 'Measured · A'), num('seconds', 'Duration · s')),
        num('temp', 'Temperature · °C'),
        tick('confirm', 'Method, actual load and timing were verified.'),
      )
    case 'plan':
    case 'actual': {
      const actual = a === 'actual'
      const stock = selected(s, j)
      const repair = !actual && physical(s, j).some(Boolean)
      const ids = actual ? [] : j.plan?.ids || (stock.length === j.size ? stock.map((x) => x.id) : [])
      return show(
        actual ? 'Record actual order' : 'Propose an order',
        notice(
          'Enter physical slots 1 to ' +
            j.size +
            ' in order. ' +
            (j.review?.direction || 'Confirm service mapping first.'),
        ),
        muted(
          actual
            ? 'Re-enter physical labels independently from the build sheet. Any substitution needs review.'
            : 'Compare each pair. Use @ followed by the module ID for duplicate names.',
        ),
        actual
          ? details(
              'Scan serials in physical order',
              stack(
                '<strong id="scanSlot"></strong>',
                '<div id="scanResult" role="status"></div>',
                '<div id="addSerial" class="stack">' +
                  opt('slotSerial', 'Module serial') +
                  qrPhoto('slotSerial') +
                  btn('Add serial', 'addSerial') +
                  '</div>',
              ),
            )
          : '',
        actual
          ? details(
              'Enter actual slots individually',
              stack(
                ...Array.from({ length: Math.ceil(j.size / 2) }, (_, i) =>
                  cols(
                    ...[2 * i + 1, 2 * i + 2]
                      .filter((slot) => slot <= j.size)
                      .map((slot) =>
                        opt(
                          'slot' + slot,
                          mappedBlock(slot, j.review?.blockMap) + ' · slot ' + slot + ' · label or serial',
                        ),
                      ),
                  ),
                ),
              ),
            )
          : '',
        repair ? repairChoices() : '',
        !actual && stock.length > j.size ? chooseCandidates(stock, repair) : '',
        area(
          'order',
          actual
            ? 'Or paste ' + j.size + ' actual labels or serials in order'
            : j.size + ' friendly names · separate with commas or new lines',
          nameList(ids),
          !actual,
        ),
        !actual
          ? stack(
              btn('Suggest pairs', 'suggest'),
              muted(
                'Pairs neighbours by ' +
                  (j.path === 'full' ? 'delivered mAh' : 'rested voltage') +
                  '. Review resistance and unknowns before saving.',
              ),
            )
          : '',
        actual && (j.actual || packById(s, j.packId)?.slots.some(Boolean))
          ? opt('removedLocation', 'Confirmed location for removed modules · required for substitutions')
          : '',
        '<div id="preview"></div>',
        btn('Compare pairs', 'preview'),
        actual
          ? input('source', 'Physical verification or build sheet reference')
          : stack(
              opt(
                'lockedSlots',
                'Lock planned slot numbers · separate with commas',
                j.plan?.lockedSlots?.join(', '),
              ),
              j.plan?.lockedSlots?.length
                ? tick('approveLocks', 'I approve any changes to the previously locked positions.', false)
                : '',
              area('reason', 'Comparison review, outliers and limitations'),
            ),
        tick(
          'confirm',
          actual
            ? 'I independently reconciled all ' + j.size + ' actual positions and the mapping.'
            : 'I reviewed individual results, method consistency, pair spreads and unknowns.',
        ),
      )
    }
    case 'qa':
      return show(
        'Pack checks · revision ' + j.actual.rev,
        muted(j.name + ' · ' + j.actual.source + ' · ' + j.actual.direction),
        ref,
        j.review?.ref ? btn('Use review reference · ' + j.review.ref, 'useReviewRef', 'text') : '',
        reviewer,
        j.start === 'built' ? area('build', 'Build evidence, prior module checks and any unknowns') : '',
        ...Object.entries(checks).map(([key, t]) => tick(key, t)),
        area(
          'insulation',
          'Pack-level verification · actual method, points, test conditions, results and reviewer',
        ),
        area('results', 'Summary, evidence references and follow-up'),
      )
    case 'vehicle':
      return show(
        'Vehicle outcome',
        notice(
          'Record an unresolved fault at any time. Leave faults blank only when no faults were observed.',
        ),
        opt('fault', 'Returning DTCs, details or symptoms'),
        num('block', 'Confirmed fault block · 1–' + blockCount(j) + ' if known · opens hold', false),
        tick('concern', 'Other unresolved concern', false),
        area('conditions', 'Operating conditions, cooling, temperature, findings and follow-up'),
        area(
          'series',
          'Optional ' + blockCount(j) + ' comparable block readings in V · block 1 first',
          '',
          false,
        ),
        tick('confirm', 'No fault found', false),
      )
  }
}

function searchRecords(q = '') {
  const matches = s.modules.filter((x) =>
    [x.label, x.id, x.serial, x.source].some((v) => v.toLowerCase().includes(q.trim().toLowerCase())),
  )
  $('#matches').innerHTML =
    stack(
      ...matches.map((x) =>
        task(
          x.label + ' · ' + (x.serial || x.id),
          x.location + ' · ' + linked(s, x.id).length + ' jobs',
          row(
            btn('View', 'module', '', x.id),
            btn('Move', 'place', '', x.id),
            j && !isBench(j) && !j.moduleIds.includes(x.id) ? btn('Link here', 'link', '', x.id) : '',
          ),
        ),
      ),
    ) || ''
  if (!matches.length) $('#matches').textContent = 'No matching modules.'
}
function updateSelection() {
  const status = $('#chosenCount')
  if (!status) return
  const count = $('#entry').querySelectorAll('[name=candidateId]:checked').length
  const remaining = j.size - count
  status.textContent =
    count +
    ' selected' +
    (remaining > 0 ? ' · choose ' + remaining + ' more' : remaining < 0 ? ' · remove ' + -remaining : '')
}
function chooseCandidates(stock, repair) {
  const { groups, differences } = comparisonGroups(stock, j)
  return details(
    'Choose ' + j.size + ' candidates',
    stack(
      ...groups
        .filter((group) => group.items.length >= j.size)
        .map((group) =>
          stack(
            k(groupDescription(group, differences)),
            group.items.length === j.size
              ? btn('Use all ' + j.size + ' in this group', 'useGroup', '', group.items[0].id)
              : btn(
                  'Select all ' + group.items.length + ' · remove ' + (group.items.length - j.size),
                  'selectGroup',
                  '',
                  group.items[0].id,
                ),
            ...group.items.map(
              (v) =>
                '<label class="tick"><input type="checkbox" name="candidateId" value="' +
                esc(v.id) +
                '" ' +
                (j.plan?.ids.includes(v.id) ? 'checked' : '') +
                '><span>' +
                esc(
                  [
                    v.label,
                    v.serial || v.id,
                    v.screen.v + ' V',
                    v.screen.ir + ' mΩ',
                    v.capacity && v.capacity.mah + ' mAh',
                    decisionReason(v),
                  ]
                    .filter(Boolean)
                    .join(' · '),
                ) +
                '</span></label>',
            ),
          ),
        ),
      '<div role="status" id="chosenCount"></div>',
      btn('Use selected candidates', 'useSelection'),
    ),
    !j.plan && !repair,
  )
}
function repairChoices() {
  const slots = physical(s, j)
  const candidates = selected(s, j)
  const spares = candidates.filter((x) => !slots.includes(x.id))
  const option = (x) =>
    '<option value="' + esc(x.id) + '">' + esc(x.label + ' · ' + (x.serial || x.id)) + '</option>'
  return details(
    'Replace modules in recorded slots',
    stack(
      ...slots.map((id, i) => {
        const current = candidates.find((x) => x.id === id)
        const label = byId(s, id)?.label || 'Empty'
        return (
          '<label>Slot ' +
          (i + 1) +
          ' · ' +
          mappedBlock(i + 1, j.review.blockMap) +
          '<select data-replace="' +
          (i + 1) +
          '">' +
          (current ? option(current) : '<option value="">' + esc(label) + ' · choose replacement</option>') +
          spares.map(option).join('') +
          '</select></label>'
        )
      }),
      btn('Use these positions', 'useRepair'),
    ),
  )
}
function nextActualSlot(form) {
  return Array.from({ length: j.size }, (_, i) => i + 1).find((i) => !form.elements['slot' + i].value.trim())
}
function showScanSlot(form) {
  const slot = nextActualSlot(form)
  $('#scanSlot').textContent = slot
    ? 'Slot ' + slot + ' of ' + j.size + ' · ' + mappedBlock(slot, j.review.blockMap)
    : 'All slots entered'
  $('#addSerial').hidden = !slot && !form.elements.slotSerial.value
}
function addSerial(form) {
  const slot = nextActualSlot(form)
  const input = form.elements.slotSerial
  const serial = input.value.trim()
  const feedback = $('#scanResult')
  try {
    if (!slot || form.elements.order.value.trim()) throw Error('Use either serial entry or a pasted list.')
    const x = members(s, j).find((x) => serial && x.serial?.toLowerCase() === serial.toLowerCase())
    if (!x) throw Error('Serial not linked to this job.')
    if (resolveModule(serial, true) !== x.id) throw Error('Check the serial.')
    for (let i = 1; i <= j.size; i++) {
      const value = form.elements['slot' + i].value.trim()
      if (value && resolveModule(value, true) === x.id) throw Error('Already entered in slot ' + i + '.')
    }
    stopCamera()
    input.value = ''
    const target = form.elements['slot' + slot]
    target.value = serial
    target.dispatchEvent(new Event('input', { bubbles: true }))
    feedback.textContent = 'Slot ' + slot + ' · ' + x.label + ' · ' + serial
    feedback.className = 'muted'
    if (!input.closest('[hidden]')) input.focus()
  } catch (error) {
    feedback.className = 'notice bad'
    feedback.textContent = error.message
    input.select()
  }
}
function orderIds(data, actual) {
  if (actual && data.slotSerial.trim()) throw Error('Add or clear the pending serial before continuing.')
  const slots = actual ? Array.from({ length: j.size }, (_, i) => data['slot' + (i + 1)].trim()) : []
  const pasted = data.order.trim()
  if (slots.some(Boolean)) {
    if (slots.some((slot) => !slot) && !pasted)
      throw Error('Complete slot ' + (slots.indexOf('') + 1) + ' before continuing.')
    if (pasted) throw Error('Fill all ' + j.size + ' individual slots or use the pasted order field.')
  }
  const values = pasted ? pasted.split(/,\s*\n|[,\n]/).map((v) => v.trim()) : slots
  const positions = new Map()
  return values.map((value, index) => {
    const slot = index + 1
    if (!value) throw Error('Missing identity in slot ' + slot + '.')
    const id = resolveModule(value, actual, slot)
    if (positions.has(id))
      throw Error('Same module in slots ' + positions.get(id) + ' and ' + slot + ' · ' + value)
    positions.set(id, slot)
    return id
  })
}
function resolveModule(value, serials, slot) {
  const available = members(s, j)
  const v = value.toLowerCase()
  const matches = available.filter(
    (m) => '@' + m.id === v || m.label.toLowerCase() === v || (serials && m.serial?.toLowerCase() === v),
  )
  if (matches.length !== 1)
    throw Error((slot ? 'Slot ' + slot + ' · ' : '') + 'Unknown or ambiguous module · ' + value)
  return matches[0].id
}
function vehicleEvidence() {
  const latest = j.events.findLast((event) => event.action === 'vehicle')
  if (!latest) return ''
  return details(
    'Latest vehicle evidence',
    stack(latest.block ? faultPair(latest, true) : '', info(latest)),
    true,
  )
}
function report() {
  const list = j.actual?.ids || j.plan?.ids || members(s, j).map((x) => x.id)
  root.innerHTML = stack(
    row(btn('Back', isBench(j) ? 'data' : 'checks'), btn('Print', 'print')),
    h((practice ? 'Practice · Fictional records · ' : '') + j.name + ' · ' + paths[j.path]),
    muted([j.vehicle, j.operator, dt(new Date()), 'Revision ' + s.version].filter(Boolean).join(' · ')),
    j.path === 'fast' ? muted(skipped) : '',
    info({
      fault: j.fault,
      hold: j.hold,
      review: j.review,
      preinstall: j.qa,
    }),
    originalBlocks(true),
    vehicleEvidence(),
    layoutChanges(j.actual),
    j.actual
      ? muted('Fitted revision ' + j.actual.rev + ' · ' + j.actual.direction + ' · ' + j.actual.source)
      : '',
    h(j.actual ? 'As built' : j.plan ? 'Proposed plan only' : 'Inventory only'),
    (j.actual || j.plan)?.stale ? notice('Review required · ' + (j.actual || j.plan).stale, 'bad') : '',
    ...list.map((id, i) => {
      const x = byId(s, id)
      return task(
        (j.actual || j.plan
          ? 'Slot ' + (i + 1) + ' / ' + mappedBlock(i + 1, (j.actual || j.plan).blockMap) + ' · '
          : '') +
          x.label +
          ' · ' +
          (x.serial || x.id),
        [
          x.hold?.reason || [gradeText(x), decisionReason(x)].filter(Boolean).join(' · '),
          savedComparison(x),
          x.screen
            ? x.screen.v + ' V / ' + x.screen.ir + ' mΩ · ' + x.screen.group + ' · ' + dt(x.screen.at)
            : 'No current AC reading',
          x.screen?.external
            ? 'External source · ' +
              x.screen.external.source +
              ' · limitations · ' +
              x.screen.external.uncertainty
            : '',
          x.capacity ? x.capacity.mah + ' mAh · ' + x.capacity.group : '',
          x.retention ? x.retention.drop + ' mV loss in ' + diff(x.retention.start, x.retention.end) : '',
          x.load ? x.load.sag + ' mV sag at ' + x.load.amps + ' A for ' + x.load.seconds + ' s' : '',
          unknowns(x).length ? 'Unknown · ' + unknowns(x).join(', ') : '',
        ]
          .filter(Boolean)
          .join(' · '),
        '',
      )
    }),
    members(s, j).some((x) => !list.includes(x.id)) ? h('Other holds and exclusions') : '',
    ...members(s, j)
      .filter((x) => !list.includes(x.id))
      .map((x) =>
        task(
          x.label + ' · ' + x.id,
          [x.hold?.reason || gradeText(x), decisionReason(x)].filter(Boolean).join(' · '),
          '',
        ),
      ),
  )
}
function errors(error) {
  const target = modal.open ? modal.querySelector('#error') : root.querySelector('#error')
  if (!target) {
    toast(error.message)
    return
  }
  target.textContent = error.message
  target.scrollIntoView({ block: 'nearest' })
}
document.addEventListener('click', async (e) => {
  const button = e.target.closest('[data-go]')
  if (!button) return
  if (saving) return
  const { go: a, id } = button.dataset
  try {
    if (practice && a === 'exercise') {
      saving = true
      try {
        const result = await (
          await api('exercise', {
            method: 'POST',
            body: JSON.stringify({ practice: practiceId, version: s.version, exercise: id }),
          })
        ).json()
        s = result.state
        exercise = result.exercise
        if (exercise === 'slots') {
          j = s.jobs[0]
          go('pack')
        } else go('module', s.modules[0].id)
      } finally {
        saving = false
      }
      return
    }
    if (practice && a === 'restartPractice') {
      if (!confirm('Clear fictional records for all practice tabs and start over?')) return
      await api('restart', {
        method: 'POST',
        body: JSON.stringify({ practice: practiceId, version: s.version }),
      })
      location.reload()
      return
    }
    if (practice && a === 'tryFault') {
      go('newJob')
      if (tab.getItem(jobDraftKey())) {
        toast('Restore or discard the unsaved practice job first.')
        return
      }
      $('#newjob [name=start][value=fault]').click()
      $('#newjob [name=fault]').value = 'Fictional warning light'
      $('#newjob [name=fault]').dispatchEvent(new Event('input', { bubbles: true }))
      return
    }
    if (a === 'useReviewRef') {
      const ref = button.form.elements.ref
      ref.value = j.review.ref
      ref.dispatchEvent(new Event('input', { bubbles: true }))
      ref.focus()
      return
    }
    if (a === 'observedNow') {
      const at = button.form.elements.at
      at.value = localTime(23)
      at.dispatchEvent(new Event('input', { bubbles: true }))
      return
    }
    if (a === 'sameSetup') {
      const phase = button.form.elements.phase.value
      if (!phase) throw Error('Choose the observed phase first.')
      const x = byId(s, editing.id)
      const profile = protocolStep(x, j)?.profile || j.profile
      button.form.elements.setup.value = [profile.ref, profile[phase], profile.limits].join(' · ')
      button.form.elements.setup.dispatchEvent(new Event('input', { bubbles: true }))
      return
    }
    if (a === 'quickSingle' || a === 'quickBatch') {
      go('shelf')
      form(a === 'quickSingle' ? 'single' : 'add', '')
      return
    }
    if (a === 'restoreDraft') {
      const form = button.form
      const jobDraft = form.id === 'newjob'
      const fields = JSON.parse(tab.getItem(jobDraft ? jobDraftKey() : draftKey(editing)) || '{}')
      for (const field of form.elements) {
        if (field.type === 'radio') field.checked = fields[field.name] === field.value
        else if (field.type === 'checkbox') field.checked = false
        else if (field.name && field.type !== 'file' && Object.hasOwn(fields, field.name))
          field.value = fields[field.name]
      }
      if (jobDraft) {
        form.querySelector('[name=start]:checked')?.dispatchEvent(new Event('change', { bubbles: true }))
        form.elements.packId.dispatchEvent(new Event('change', { bubbles: true }))
        if (fields.operator || fields.vehicle) form.querySelector('details').open = true
        toast('Check the pack and job details before saving.')
        return
      }
      if (editing.action === 'qa') checkProgress()
      updateTimeChoice()
      if (editing.action === 'recheck') previewReview()
      if (editing.action === 'actual') {
        showScanSlot(form)
        if (form.elements.slotSerial.value) form.elements.slotSerial.closest('details').open = true
      }
      if (editing.action === 'place') {
        $('#entry [name=packId]').dispatchEvent(new Event('change', { bubbles: true }))
        const slot = $('#entry [name=slot]')
        if (slot) slot.value = fields.slot || ''
        else $('#entry [name=location]').value = fields.location || ''
      }
      if (editing.action === 'externalScreen' && fields.alternative) {
        const box = $('#entry [name=alternative]')
        box.checked = true
        box.closest('details').open = true
      }
      if (editing.action === 'profile' && fields.order)
        $('#entry [name=order]').closest('details').open = true
      if (form.elements.condition)
        form.elements.condition.dispatchEvent(new Event('input', { bubbles: true }))
      button.parentElement.remove()
      toast('Draft restored. Check values before saving.')
      return
    }
    if (a === 'discardDraft') {
      tab.removeItem(button.form.id === 'newjob' ? jobDraftKey() : draftKey(editing))
      button.parentElement.remove()
      return
    }
    if (a === 'scan') return await scan(button, id, errors)
    if (
      [
        'shelf',
        'packs',
        'slots',
        'newJob',
        'today',
        'inventory',
        'home',
        'module',
        'bench',
        'pack',
        'checks',
        'data',
        'job',
      ].includes(a)
    ) {
      go(a, id)
      return
    }
    if (a === 'refresh') {
      await refresh()
      toast('Loaded revision ' + s.version)
      return
    }
    if (a === 'close') {
      modal.close()
      return
    }
    if (a === 'print') {
      window.print()
      return
    }
    if (a === 'report') {
      report()
      return
    }
    if (a === 'fill') {
      const f = $('[name=lines]')
      if (f.value.trim()) throw Error('Clear the list first to use numbered labels.')
      f.value = Array.from(
        { length: j.size },
        (_, i) => String(i + 1).padStart(2, '0') + ',,' + (i + 1),
      ).join('\n')
      return
    }
    if (a === 'find') {
      dialog(
        'Global lookup',
        input('lookup', 'Serial, friendly name, ID or source', '', 'search', false) +
          qrPhoto('lookup') +
          '<div id="matches"></div>',
      )
      $('[name=lookup]').focus()
      searchRecords()
      return
    }
    if (a === 'selectStock' || a === 'clearStock') {
      for (const box of button.form.querySelectorAll('[name=stockId]')) box.checked = a === 'selectStock'
      return
    }
    if (a === 'addSerial') return addSerial(button.form)
    if (a === 'useRepair') {
      $('#error').textContent = ''
      const ids = [...button.form.querySelectorAll('[data-replace]')].map((el) => el.value)
      if (ids.some((id) => !id) || new Set(ids).size !== j.size)
        throw Error('Choose a distinct candidate for every slot.')
      checkComparison(
        ids.map((id) => byId(s, id)),
        j,
      )
      const order = button.form.elements.order
      order.value = nameList(ids)
      order.dispatchEvent(new Event('input', { bubbles: true }))
      button.closest('details').open = false
      order.focus()
      return
    }
    if (a === 'selectGroup') {
      const group = comparisonGroups(selected(s, j), j).groups.find((g) => g.items[0].id === id)
      const ids = new Set(group.items.map((x) => x.id))
      const boxes = [...button.form.querySelectorAll('[name=candidateId]')]
      for (const box of boxes) box.checked = ids.has(box.value)
      boxes[0].dispatchEvent(new Event('input', { bubbles: true }))
      return
    }
    if (a === 'useSelection' || a === 'useGroup') {
      const ids =
        a === 'useGroup'
          ? comparisonGroups(selected(s, j), j)
              .groups.find((group) => group.items[0].id === id)
              .items.map((x) => x.id)
          : new FormData($('#entry')).getAll('candidateId')
      if (ids.length !== j.size) throw Error('Select exactly ' + j.size + ' candidates.')
      checkComparison(
        ids.map((id) => byId(s, id)),
        j,
      )
      const order = $('#entry [name=order]')
      order.value = nameList(ids)
      order.dispatchEvent(new Event('input', { bubbles: true }))
      button.closest('details').open = false
      order.focus()
      return
    }
    if (a === 'suggest') {
      const fields = Object.fromEntries(new FormData($('#entry')))
      const locks = fields.lockedSlots
        .split(/[,\s]+/)
        .filter(Boolean)
        .map(Number)
      if (locks.some((slot) => !Number.isInteger(slot) || slot < 1 || slot > j.size))
        throw Error('Check the slot numbers to lock.')
      const ids = orderIds(fields, false)
      const keep = [...new Set([...(j.plan?.lockedSlots || []), ...locks])]
      const plan = { ids: [...ids], lockedSlots: keep }
      for (const slot of j.plan?.lockedSlots || []) plan.ids[slot - 1] = j.plan.ids[slot - 1]
      const proposed = suggestOrder(s, { ...j, plan }, ids)
      const order = $('#entry [name=order]')
      order.value = nameList(proposed)
      order.dispatchEvent(new Event('input', { bubbles: true }))
      $('#preview').innerHTML = mapView({
        ids: proposed,
        blockMap: j.review?.blockMap,
        rev: 'suggestion',
        at: new Date(),
      })
      return
    }
    if (a === 'preview') {
      const ids = orderIds(Object.fromEntries(new FormData($('#entry'))), editing.action === 'actual')
      if (ids.length !== j.size || new Set(ids).size !== j.size)
        throw Error('Enter ' + j.size + ' unique labels.')
      if (editing.action === 'actual') checkActualOrder(j, ids)
      else
        checkComparison(
          ids.map((id) => byId(s, id)),
          j,
        )
      $('#error').textContent = ''
      $('#preview').innerHTML = mapView({ ids, blockMap: j.review?.blockMap, rev: 'preview', at: new Date() })
      $('#preview').scrollIntoView({ block: 'start' })
      return
    }
    if (['backup', 'csv', 'export', 'audit'].includes(a)) {
      const file = await (await api(a)).blob()
      const link = document.createElement('a')
      link.href = URL.createObjectURL(file)
      link.download =
        'module-bench-' +
        a +
        '-' +
        s.version +
        '-' +
        Date.now() +
        '.' +
        { backup: 'sqlite', csv: 'csv', export: 'json', audit: 'json' }[a]
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
      if (a === 'backup') prefs.setItem('backup', new Date().toISOString())
      render()
      return
    }
    form(a, id)
  } catch (error) {
    errors(error)
  }
})
document.addEventListener('change', async (e) => {
  const field = e.target
  if (field.name === 'start' && field.form?.id === 'newjob') {
    const repair = field.value === 'fault'
    $('#faultEntry').hidden = !repair
    field.form.elements.fault.required = repair
    field.form.elements.fault.disabled = !repair
  }
  if (field.name === 'packId' && field.form?.id === 'newjob') $('#newSize').hidden = !!field.value
  if (field.name === 'packId' && editing?.action === 'place' && field.form?.id === 'entry') {
    const pack = packById(s, field.value)
    $('#destination').innerHTML = pack
      ? pick(
          'slot',
          'Empty slot',
          Object.fromEntries(
            pack.slots.flatMap((x, i) =>
              x
                ? []
                : [
                    [
                      i + 1,
                      i +
                        1 +
                        ' · ' +
                        blockName(slotOrder(pack.size, pack.blockMap).indexOf(i + 1), pack.size),
                    ],
                  ],
            ),
          ),
        )
      : input('location', 'Shelf location', 'Shelf')
    if (pack && pack.slots.every(Boolean))
      $('#destination').insertAdjacentHTML('afterbegin', muted('All slots are full. Free a slot first.'))
  }
  if (field.dataset.qr && field.files?.length) {
    try {
      await readPhoto(field)
    } catch {
      errors(Error('Cannot read the QR code. Choose a clear photo or type the serial.'))
    }
  }
})
document.addEventListener('input', (e) => {
  const field = e.target
  if (field.form?.id === 'entry' && editing?.action === 'qa' && field.type === 'checkbox') checkProgress()
  if (field.name === 'at') updateTimeChoice()
  if ((field.name === 'at' || field.id === 'timeChoice') && editing?.action === 'recheck') {
    field.form.elements.confirm.checked = false
    previewReview()
  }
  if (field.name === 'phase' && editing?.action === 'start') field.form.elements.setup.value = ''
  if (field.name === 'filter')
    for (const card of document.querySelectorAll('[data-match]'))
      card.hidden = !card.dataset.match.includes(field.value.trim().toLowerCase())
  if (field.name === 'lookup') searchRecords(field.value)
  if (field.matches('[data-replace], [name=candidateId]')) {
    updateSelection()
    const order = field.form.elements.order
    order.value = ''
    order.dispatchEvent(new Event('input', { bubbles: true }))
  }
  if (field.name === 'condition') {
    const concern = field.value === 'concern'
    $('#readings').hidden = concern
    const notes = field.form.elements.notes
    notes.required = concern
    notes.parentElement.firstChild.textContent = concern ? 'Describe the concern · required' : 'Notes'
    if (editing.action === 'screen') {
      for (const key of ['v', 'ir', 'temp', 'group', 'location'])
        field.form.elements[key].required = field.value === 'clear'
      field.form.querySelector('.saveBar .primary').textContent = concern ? 'Save hold' : 'Save record'
    }
    field.form.querySelector('[data-next]')?.toggleAttribute('hidden', concern)
  }
  if (
    $('#preview') &&
    (field.name === 'order' || field.name === 'slotSerial' || /^slot\d+$/.test(field.name))
  ) {
    if (editing.action === 'actual') {
      showScanSlot(field.form)
      $('#scanResult').textContent = ''
    }
    $('#entry #error').textContent = ''
    $('#preview').innerHTML = ''
    $('#entry [name=confirm]').checked = false
  }
})
document.addEventListener('input', (event) => {
  if (event.target.form?.id === 'newjob') {
    tab.setItem(jobDraftKey(), JSON.stringify(Object.fromEntries(new FormData(event.target.form))))
    return
  }
  if (event.target.form?.id !== 'entry' || !editing?.action) return
  tab.setItem(draftKey(editing), JSON.stringify(Object.fromEntries(new FormData($('#entry')))))
})

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' || event.isComposing) return
  const field = event.target
  if (field.form?.id === 'entry') {
    const next = { screen: { v: 'ir', ir: 'temp', temp: 'group' }, recheck: { v: 'temp' } }[
      editing?.action
    ]?.[field.name]
    if (next) {
      event.preventDefault()
      if (field.reportValidity()) field.form.elements[next].focus()
      return
    }
  }
  if (field.name === 'slotSerial') {
    event.preventDefault()
    if (!saving) addSerial(event.target.form)
  }
})
let saving = false
document.addEventListener('submit', async (e) => {
  e.preventDefault()
  if (saving) return
  const f = e.target,
    data = Object.fromEntries(new FormData(f))
  for (const box of f.querySelectorAll('input[type=checkbox]')) data[box.name] = box.checked
  const creating = f.id === 'newjob'
  const edit = creating ? { action: 'job', version: s.version, token: crypto.randomUUID() } : editing
  saving = true
  try {
    if (f.id === 'unlock') {
      sessionStorage.setItem('bench-key', data.key)
      await refresh(true)
      return
    }
    if (!edit?.action) {
      if (data.lookup) {
        const hit = s.modules.filter(
          (x) => x.serial && x.serial.toLowerCase() === data.lookup.trim().toLowerCase(),
        )
        if (hit.length === 1) go('module', hit[0].id)
      }
      return
    }
    if (modal.open) modal.querySelector('#error').textContent = ''
    const command = { ...data, action: edit.action, job: j?.id, id: edit.id || undefined }
    if (edit.action === 'linkStock') {
      command.ids = new FormData(f).getAll('stockId')
      delete command.stockId
    }
    if (edit.action === 'newPack') command.action = 'pack'
    if (edit.action === 'assign')
      Object.assign(command, { action: 'place', packId: packFocus, slot: edit.id, id: data.moduleId })
    if (edit.action === 'singleJob')
      Object.assign(command, { action: 'job', start: 'single', moduleId: edit.id, id: undefined })
    if (edit.action === 'linkTo') Object.assign(command, { action: 'link', job: data.targetJob })
    if (['deleteJob', 'restoreJob'].includes(edit.action))
      Object.assign(command, { job: edit.id, id: undefined })
    if (data.at) {
      const time = observationTime(data.at)
      if (!time) throw Error('Check the local time and choose its occurrence.')
      command.at = time.toISOString()
    }
    if (edit.action === 'single') {
      command.action = 'add'
      command.rows = [data]
    }
    if (edit.action === 'add') {
      command.rows = data.lines
        .split('\n')
        .filter((t) => t.trim())
        .map((t) => {
          const fields = t.split(',').map((x) => x.trim())
          if (fields.length > 3) throw Error('Use at most three columns per line.')
          const [label, serial = '', origin = ''] = fields
          return { label, serial, origin, source: data.source, location: data.location }
        })
      delete command.lines
    }
    if (['plan', 'actual'].includes(edit.action)) {
      command.ids = orderIds(data, edit.action === 'actual')
      delete command.slotSerial
      delete command.candidateId
      for (const name of Object.keys(command)) if (/^slot\d+$/.test(name)) delete command[name]
    }
    if (['vehicle', 'diagnostic'].includes(edit.action))
      command.volts = data.series.split(/[,\s]+/).filter(Boolean)
    const response = await (
      await api('action', {
        method: 'POST',
        body: JSON.stringify({ practice: practiceId, version: edit.version, token: edit.token, command }),
      })
    ).json()
    tab.removeItem(creating ? jobDraftKey() : draftKey(edit))
    s = response.state
    j = context(s, command.action === 'job' ? response.focus : j?.id)
    if (modal.open) modal.close()
    // A retry returns the current workshop, which may include later registrations or moves.
    if (response.duplicate) {
      go(command.action === 'add' && j ? 'inventory' : 'home')
      toast('Already saved. Check the latest record before continuing.')
      return
    }
    if (edit.action === 'add' && e.submitter?.dataset.first) {
      const first = s.modules.at(-command.rows.length)
      if (quickAction(first)?.[1] === 'screen') {
        go('module', first.id)
        form('screen', first.id)
        return
      }
    }
    if (['deleteJob', 'restoreJob'].includes(edit.action)) go('home')
    else if (edit.action === 'newPack') go('slots', response.focus)
    else if (edit.action === 'singleJob') go('job', response.focus)
    else if (edit.action === 'assign' || (edit.action === 'place' && page === 'slots')) go('slots', packFocus)
    else if (['profile', 'path', 'reuseProfile'].includes(edit.action) && page === 'module')
      go('module', m.id)
    else if (edit.action === 'single') go('module', s.modules.at(-1).id)
    else if (edit.id) go('module', edit.id)
    else
      go(
        {
          job: 'today',
          add: 'inventory',
          linkStock: 'inventory',
          plan: 'pack',
          actual: 'checks',
          profile: 'bench',
          reuseProfile: 'bench',
          qa: 'checks',
          vehicle: 'checks',
          review: 'today',
        }[command.action] || page,
      )
    if (edit.action === 'decision' && e.submitter?.dataset.decide && nextDecision(m)) {
      form('decision', nextDecision(m).id)
      return
    }
    if (edit.action === 'screen' && e.submitter?.dataset.next && !m.hold && nextScreen(m)) {
      const last = m.label
      form('screen', nextScreen(m).id, m.screen.group)
      $('#entry').insertAdjacentHTML(
        'afterbegin',
        notice('Saved ' + last + '. Verify the new label before entering readings.'),
      )
      return
    }
    toast('Saved ' + (m ? m.label + ' · ' : '') + 'revision ' + s.version)
  } catch (error) {
    if (error.status === 409 && creating) {
      tab.setItem(jobDraftKey(), JSON.stringify(data))
      errors(Error('Workshop changed. Refresh and restore the unsaved fields to review the latest pack.'))
    } else if (error.status === 409) {
      tab.setItem(draftKey(edit), JSON.stringify(data))
      errors(
        Error(
          'Another tab saved first. Close this form, refresh, then reopen and restore the draft. Check the latest evidence before confirming.',
        ),
      )
    } else errors(error)
  } finally {
    saving = false
  }
})
refresh(true).catch(errors)

function firstSteps() {
  return details(
    'First time here? Start with these checks',
    stack(
      h('1 · Identify what you have'),
      muted(
        'Use the shelf for loose modules. Packs have numbered slots. Pairs are shown in slot order. Check each vehicle diagram for the actual monitored blocks.',
      ),
      h('2 · Choose the right starting point'),
      muted(
        'For a warning light, preserve the codes, detail codes and operating conditions first. For loose stock, label items and record their source and location. For a built pack, use its build sheet and the independent test record.',
      ),
      h('3 · Decide what is still unknown'),
      muted(
        'Fast screen prioritises obvious differences and records uncertainty. Full characterisation adds comparable discharge, charged-rest retention and a measured load response. A return visit may be needed if you skip tests.',
      ),
      h('4 · Work in passes'),
      muted(
        'Screen each comparable module first. Then compare outliers and record a decision for each. Recheck questionable contacts, unexpected results and incomplete phases before using them in a plan.',
      ),
      h('5 · Save and resume'),
      muted(
        'Select Today to find holds and readings due. Save each observation before leaving the page. The channel stays occupied until you confirm it is vacant. Back up from Records after a session.',
      ),
    ),
  )
}
function gradeText(x) {
  if (x.grade !== 'candidate') return x.grade
  const missing = gaps(x, j)
  if (j.hold) missing.push('pack hold review')
  if (pendingPlacement(s, x)) missing.push('placement confirmation')
  if (isFitted(s, x) && fittedIn(s, x.id).id !== j.packId)
    missing.push('recorded removal from the other pack')
  return missing.length ? 'Candidate unavailable · needs ' + missing.join(', ') : 'Candidate for planning'
}
const signed = (n, places) => (n > 0 ? '+' : '') + n.toFixed(places)
function deltaText(match) {
  return (
    signed(match.deltaMilliOhms, 3) + ' mΩ · ' + signed(match.deltaMv, 0) + ' mV vs median of ' + match.count
  )
}
function savedComparison(x) {
  if (x.grade === 'pending') return ''
  const basis = x.history.findLast((event) => event.action === 'decision')?.details.basis
  if (!basis?.screen) return ''
  return 'At decision · ' + (basis.comparison ? deltaText(basis.comparison) : 'No comparison available')
}
function decisionReason(x) {
  if (x.grade === 'pending') return ''
  const entry = x.history.findLast((event) => event.action === 'decision')?.details
  if (!entry) return ''
  return (
    (entry.basis?.path && entry.basis.path !== j?.path ? paths[entry.basis.path] + ' · ' : '') + entry.reason
  )
}
function comparison(x) {
  if (!x.screen) return ''
  const match = screenComparison(members(s, j), x)
  if (!match)
    return stack(
      muted(
        x.hold ? 'Excluded from comparisons during hold.' : 'No other module has a screen in this group.',
      ),
      savedComparison(x) ? muted(savedComparison(x)) : '',
    )
  const { medianV: v, medianMilliOhms: ir } = match
  const saved = savedComparison(x)
  return stack(
    notice(deltaText(match)),
    saved && saved !== 'At decision · ' + deltaText(match) ? muted(saved) : '',
    muted(x.screen.group + ' · median ' + ir.toFixed(3) + ' mΩ / ' + v.toFixed(3) + ' V'),
    details(
      'Comparison readings and exclusions',
      stack(
        muted(
          'Range · ' +
            match.rangeMilliOhms.join('–') +
            ' mΩ / ' +
            match.rangeV.join('–') +
            ' V. Repeat unexpected readings under matched conditions.',
        ),
        ...members(s, j).map((t) => {
          const r = t.screen
          const excluded = t.hold
            ? 'Hold · ' + t.hold.reason
            : !r
              ? 'Screen missing'
              : screenKey(r) !== screenKey(x.screen)
                ? 'Different comparison group'
                : ''
          const reading = r ? r.ir + ' mΩ / ' + r.v + ' V' : ''
          const delta = excluded
            ? excluded
            : signed(r.ir - ir, 3) + ' mΩ / ' + signed(Math.round((r.v - v) * 1000), 0) + ' mV from median'
          return task(t.label, [reading, delta, decisionReason(t)].filter(Boolean).join(' · '), openM(t))
        }),
      ),
    ),
  )
}
function batchPeers(x) {
  if (!x.batchId || j.hold) return []
  return members(s, j).filter((other) => other.id !== x.id && other.batchId === x.batchId)
}
function nextDecision(x) {
  return batchPeers(x).find(
    (other) =>
      other.grade === 'pending' &&
      !gaps(other, j).length &&
      x.screen &&
      screenKey(other.screen) === screenKey(x.screen),
  )
}
function nextScreen(x) {
  return batchPeers(x).find((other) => quickAction(other)?.[1] === 'screen')
}
function faultPair(record, vehicle = false) {
  const positions = faultPositions(j, record.block, vehicle ? record : null)
  const heading = vehicle ? 'Vehicle fault · block ' + record.block : 'Initial fault · block ' + record.block
  if (!positions.length)
    return notice(
      heading +
        (vehicle
          ? ' · No current verified layout at the time of this record.'
          : ' · Confirm the slot direction and block map first.'),
      'warn',
    )
  const voltage = record.volts?.[record.block - 1]
  const slots = physical(s, j)
  return stack(
    h(heading + (voltage == null ? '' : ' · ' + voltage + ' V')),
    muted(
      vehicle
        ? 'Build revision ' + record.layout
        : j.openingSlots
          ? 'Positions at job opening · current labels'
          : 'Opening positions unavailable',
    ),
    ...positions.map(({ slot, id }) => {
      const x = byId(s, id)
      const current = byId(s, slots[slot - 1])
      const change =
        (current?.id || null) !== id
          ? 'Now · ' + (current ? current.label + ' · ' + current.id : 'empty')
          : ''
      return task(
        'Slot ' + slot + ' · ' + (x ? x.label + ' · ' + x.id : 'Identity unknown'),
        [x?.serial, change].filter(Boolean).join(' · '),
        x ? btn('View ' + x.label, 'module', '', id) : '',
      )
    }),
    muted('Check both module histories and the sense circuit. The block alone cannot identify the cause.'),
  )
}
function originalBlocks(print = false) {
  const d = j.diagnostic
  if (!d) return ''
  const positions = faultPositions(j, d.block)
  const sourceMatches = members(s, j).filter(
    (x) =>
      x.source === d.source && positions.some(({ slot, id }) => slot === Number(x.origin) && id !== x.id),
  )
  return stack(
    d.block ? faultPair(d) : muted('No confirmed fault block'),
    sourceMatches.length
      ? details('Other source label matches · check identity', row(...sourceMatches.map(openM)))
      : '',
    details('Initial fault record · ' + d.codes, info(d), print || (!j.review && !d.mapping)),
  )
}
