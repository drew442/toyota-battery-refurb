import {
  byId,
  members,
  selected,
  starts,
  paths,
  channels,
  inUse,
  isFitted,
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
const dt = (v) =>
  new Date(v).toLocaleString('en-AU', {
    timeZone: 'Australia/Sydney',
    dateStyle: 'medium',
    timeStyle: 'short',
  })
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
const clock = () =>
  input(
    'at',
    'When observed · device local time',
    new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16),
    'datetime-local',
  )
const qrPhoto = (target) =>
  window.isSecureContext && 'BarcodeDetector' in window
    ? '<label>Read a QR from a photo on this device<input type="file" accept="image/*" data-qr="' +
      target +
      '"></label>'
    : muted(
        'Type or paste the exact module code, or use a keyboard scanner. Check it matches the module label.',
      )
const caution =
  'Manual record only. For HV work use a qualified technician and the applicable Toyota procedure. A tick cannot establish isolation. Stop work on damage, leakage, abnormal heat, swelling, venting, uncertain identity or a protection trip. Follow the workshop emergency procedure. This app cannot stop equipment.'
const skipped =
  'Fast screening can miss low capacity, poor retention and excessive sag. Skipped tests stay unknown. An AC reading cannot establish traction-current performance.'
let s,
  j,
  m,
  page = 'home',
  toastTimer
const key = () => sessionStorage.getItem('bench-key') || ''
function toast(msg) {
  const t = $('#toast')
  t.textContent = msg
  t.hidden = false
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (t.hidden = true), 4400)
}
async function api(url, opts = {}) {
  const res = await fetch('/api/' + url, {
    ...opts,
    headers: { 'X-Bench-Key': key(), 'X-Workshop': '1', 'Content-Type': 'application/json' },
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
async function refresh(initial = false) {
  const data = await (await api('state')).json()
  s = data.state
  j = s.jobs.find((x) => x.id === (initial ? localStorage.getItem('current') : j?.id))
  m = byId(s, m?.id)
  if (initial) page = j ? 'today' : 'home'
  if (m && j && m.job !== j.id) {
    m = null
    page = 'inventory'
  }
  render()
}
function go(to, id) {
  if (modal.open) modal.close()
  if (to === 'job') {
    j = s.jobs.find((x) => x.id === id)
    to = 'today'
  }
  if (to === 'module') {
    m = byId(s, id)
    j = s.jobs.find((x) => x.id === m.job)
  } else m = null
  if (to === 'home') j = null
  if (j) localStorage.setItem('current', j.id)
  page = to
  render()
  window.scrollTo(0, 0)
}
function render() {
  $('#userbar').innerHTML = row(
    j ? btn('Jobs', 'home', 'line') : '',
    btn('Refresh', 'refresh', 'line'),
    j ? hold() : '',
  )
  if (!j) {
    root.innerHTML = home()
    return
  }
  const sections = {
    today: 'Today',
    inventory: 'Modules',
    bench: 'F6 bench',
    pack: 'Pack',
    checks: 'Checks',
    data: 'Records',
  }
  const views = { today, inventory, bench, pack, checks: quality, data: records, module: moduleView }
  root.innerHTML = `<div class="split"><div>${k('NHW20 · ' + starts[j.start] + ' · ' + paths[j.path])}<h1>${esc(j.name)}</h1>
    ${muted([j.vehicle, j.operator, j.fault].filter(Boolean).join(' · '))}</div>${row(btn('Add modules', 'add'), primary('Find serial', 'find'))}</div>
    <nav>${Object.entries(sections)
      .map(([v, t]) => btn(t, v, (page === 'module' ? 'inventory' : page) === v ? 'on' : ''))
      .join('')}</nav>
    ${j.hold ? '<section>' + task('Pack on hold · ' + j.hold.reason, caution, btn('Record review', 'resolve'), 'bad') + '</section>' : ''}
    ${views[page]()}`
}
function home() {
  const jobs = s.jobs
    .slice()
    .reverse()
    .map((x) =>
      task(
        x.name,
        starts[x.start] +
          ' · ' +
          paths[x.path] +
          ' · ' +
          members(s, x).length +
          ' modules' +
          (x.hold ? ' · HOLD' : ''),
        primary('Open', 'job', x.id),
      ),
    )
    .join('')
  return stack(
    jobs ? `<div class="split"><h1>Workshop jobs</h1>${btn('Find serial', 'find')}</div>` + stack(jobs) : '',
    `<div class="grid"><form class="card stack" id="newjob">${k('New job · Gen 2 Prius')}${choice(
      'start',
      [
        [
          'fault',
          'I have a fault and replacement modules',
          'Record the codes, check the affected block and review the donors.',
        ],
        [
          'stock',
          'I have loose modules to assess',
          'Label, screen, compare and queue individual modules for testing.',
        ],
        [
          'built',
          'The pack is already assembled',
          'Reconcile the build sheet and record pre-install checks without starting a bench cycle.',
        ],
      ],
      'Where are you starting?',
    )}
    ${choice(
      'path',
      [
        [
          'fast',
          'Fast screen',
          'Use existing evidence and a fresh comparison. Capacity, retention or load response can remain unknown.',
        ],
        [
          'full',
          'Full characterisation',
          'Document comparable discharge, retention and load evidence. Allow multiple sessions.',
        ],
      ],
      'How much evidence do you want?',
    )}
    ${cols(input('name', 'Job name'), input('operator', 'Operator'))}${input('vehicle', 'NHW20 year or pack reference')}
    ${opt('fault', 'Codes or symptoms · required for a fault job')}
    ${tick('concern', 'Suspected isolation issue, damage or other hazard', false)}
    <div id="error" role="alert"></div><button class="primary">Create job</button></form>
    ${stack(
      `<div class="hero">${k('Toyota · NiMH')}<h1>One module<br>at a time.</h1><p>Track the physical label, the last reading and the next check across the whole pack.</p>
      <div class="marks" aria-hidden="true">${'<i></i>'.repeat(28)}</div><b>28 modules &nbsp; / &nbsp; 14 monitored blocks</b></div>`,
      notice(caution, 'warn'),
      firstSteps(),
      deviceNotes(),
    )}
    </div>`,
  )
}
function mark(m) {
  return pill(
    m.hold ? 'Hold' : m.grade,
    m.hold || m.grade === 'reject' ? 'bad' : m.grade === 'candidate' ? 'ok' : '',
  )
}
const openM = (x) => btn(x.label, 'module', '', x.id)
function today() {
  const ms = members(s, j),
    stock = selected(s, j),
    built = j.start === 'built'
  const due = ms.filter((x) => x.wait && !x.hold).sort((a, b) => a.wait.due.localeCompare(b.wait.due))
  const pending = ms.filter(
    (x) => !built && !x.hold && !x.run && !x.wait && ['pending', 'retest'].includes(x.grade),
  )
  const holds = ms.filter((x) => x.hold)
  const first = pending.find((x) => !x.screen) || pending[0]
  const next =
    j.start === 'fault' && !j.diagnostic
      ? [
          'Save the fault evidence',
          'Keep the original codes and scan conditions. Record observations only while on hold.',
          'Record diagnostics',
          'diagnostic',
        ]
      : j.hold
        ? [
            'Review the pack hold',
            'Follow the applicable incident procedure. Keep all observations.',
            'Record findings',
            'note',
          ]
        : j.start === 'stock' && !ms.length
          ? ['Identify the loose stock', 'Record labels, source and shelf location. Pack orientation can wait.', 'Add modules', 'add']
        : !j.review
          ? [
              'Confirm the job scope',
              j.start === 'fault'
                ? 'Review the diagnostic record. A block reading cannot identify which of its two modules is weak.'
                : built ? 'Confirm the build sheet, orientation and applicable service reference.' : 'Record the qualified scope for screening. Confirm pack orientation before planning.',
              'Record review',
              'review',
            ]
          : due[0] && Date.parse(due[0].wait.due) <= Date.now()
            ? [
                'Reading due · ' + due[0].label,
                due[0].location + ' · ' + due[0].wait.kind + ' · ' + dt(due[0].wait.due),
                'Review reading',
                'module',
                due[0].id,
              ]
            : !ms.length
              ? [
                  'Identify the modules',
                  built
                    ? 'Use the existing build record. Never open a pack just to scan a label.'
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
                  : j.actual && !j.actual.stale
                    ? [
                        'Review the assembled pack',
                        'Record the qualified inspection against the actual slot map.',
                        'Pre-install checks',
                        'checks',
                      ]
                    : built
                      ? [
                          'Reconcile the build sheet',
                          'Enter all 28 labels in the verified physical order. Record unknowns or concerns before sign-off.',
                          'Open pack',
                          'pack',
                        ]
                      : j.plan && !j.plan.stale
                        ? [
                            'Reconcile the physical build',
                            'Record actual labels separately after qualified verification.',
                            'Open plan',
                            'pack',
                          ]
                        : stock.length >= 28
                          ? !j.review.direction
                            ? ['Confirm the pack layout', 'Record the verified block 1 reference before ordering candidates.', 'Record review', 'review']
                            : [
                              'Compare your 28 candidates',
                              'Check missing evidence and differences before saving an order.',
                              'Review pack',
                              'pack',
                            ]
                          : first
                            ? [
                                'Next · ' + first.label,
                                first.location + ' · ' + advice(first, j),
                                'Open module',
                                'module',
                                first.id,
                              ]
                            : [
                                'Review the shortfall',
                                Math.max(28 - stock.length, 0) +
                                  ' more candidates needed. Review pending work or add donors.',
                                'View modules',
                                'inventory',
                              ]
  return stack(
    `<div class="stats">${[
      [ms.length, 'In this job'],
      [built ? (j.actual ? '28 / 28' : '—') : stock.length + ' / 28', built ? 'Mapped' : 'Candidates'],
      [inUse(s).length + ' / 8', 'F6 slots in use'],
      [holds.length, 'Module holds'],
    ]
      .map(([n, t]) => `<div class="stat"><b>${n}</b><small>${t}</small></div>`)
      .join('')}</div>`,
    !built && !j.hold && j.review && ms.some((x) => x.grade === 'retest' && !x.hold)
      ? details('Retest queue', stack(...ms.filter((x) => x.grade === 'retest' && !x.hold).map(
          (x) => task(x.label, decisionReason(x) || x.location, openM(x)),
        )))
      : '',
    j.actual?.stale || j.plan?.stale
      ? notice('Layout needs review · ' + (j.actual?.stale || j.plan.stale), 'bad')
      : '',
    `<div class="grid">${stack(
      `<div class="hero">${k('Next action')}<h2 class="big">${esc(next[0])}</h2><p>${esc(next[1])}</p>${btn(next[2], next[3], '', next[4])}</div>`,
      ...holds.map((x) => task('Hold · ' + x.label, x.hold.reason, openM(x), 'bad')),
      ...due.map((x) =>
        task(
          x.label + ' · ' + x.wait.kind,
          x.location + ' · ' + dt(x.wait.due),
          btn('Record', 'module', '', x.id),
          Date.parse(x.wait.due) <= Date.now() ? 'warn' : '',
        ),
      ),
      ...ms
        .filter((x) => x.run && !x.hold)
        .map((x) => task(x.run.channel + ' · ' + x.label, advice(x, j), openM(x))),
      ms.length && pending.length > 1 ? h('Up next') : '',
      ...pending
        .filter((x) => x !== first)
        .slice(0, 5)
        .map((x) => task(x.label + ' · ' + x.location, advice(x, j), openM(x))),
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
      originalBlocks(),
      j.start === 'fault'
        ? notice(
            'Keep the original DTC and freeze frame. For isolation faults use the exact fault tree before considering donors. Review wiring, voltage sense connections, cooling and other causes.',
            'warn',
          )
        : '',
      firstSteps(),
      deviceNotes(),
      notice(caution, 'warn'),
    )}</div>`,
  )
}
function deviceNotes() {
  return details(
    'Instrument guide',
    stack(
      h('RC3563 · loose module only'),
      muted(
        'Use a verified isolated 6-cell NiMH module under the bench procedure. Use four-wire Kelvin contacts at consistent clean points, DC voltage and 1 kHz AC resistance in mΩ. Match rest, temperature, range and contact placement. Repeat unstable readings and retain both. Never use across the pack.',
      ),
      h('HOTA F6 · A1–A4 and B1–B4'),
      muted(
        'Check the exact firmware. Select the individual channel and confirm NiMH, six cells and the reviewed task. For discharge use internal mode only. Compare displayed current, termination, units, time, temperature, cooling and capacity limits to the signed method. No automatic starts. Keep the equipment attended.',
      ),
      muted(
        'For example, at 0.5 A a 5 Ah discharge takes about 10 h. A 4 h discharge limit would only allow about 2 Ah. Investigate differences and never override protection. The D-500C has two reported 240 W rails. Verify each input budget and isolation separately.',
      ),
      h('ZT-1000R · insulation evidence'),
      muted(
        'Record only an independently verified procedure and results. Insulation mode injects voltage. Its manual requires a de-energised test object without external voltage. Do not apply it to a live battery or connected electronics. Never short a module. Never choose the test voltage from the pack rating.',
      ),
      h('Load evidence'),
      muted(
        'No pulse rig is needed for the fast screen. A validated external constant-current load test or comparable documented professional result can support the full path. Record actual A and timed loaded V. A low-rate F6 discharge only shows behaviour at that rate.',
      ),
    ),
  )
}

function inventory() {
  const ms = members(s, j)
  const readings = ms.filter((x) => x.screen && !x.hold)
  const peer = (x) => {
    if (!x.screen) return 'No current screen'
    const same = readings
      .filter((v) => v.screen.group === x.screen.group)
      .map((v) => v.screen.ir)
      .sort((a, b) => a - b)
    const i = Math.floor(same.length / 2),
      median = same.length % 2 ? same[i] : (same[i - 1] + same[i]) / 2
    return (
      x.screen.v +
      ' V · ' +
      x.screen.ir +
      ' mΩ' +
      (same.length >= 2
        ? ' · ' + (x.screen.ir - median).toFixed(3) + ' mΩ vs median (' + same.length + ')'
        : '')
    )
  }
  return stack(
    row(primary('Single module or QR', 'single'), btn('Paste labels', 'add'), btn('Global lookup', 'find')),
    input('filter', 'Filter this job by name, serial, status or location', '', 'search', false),
    ms.length
      ? `<div class="pack">${ms
          .map(
            (
              x,
            ) => `<article class="tile" data-match="${esc([x.label, x.serial, x.location, x.source, x.hold ? 'hold' : x.grade].join(' ').toLowerCase())}">
      <div class="split"><h2>${esc(x.label)}</h2>${mark(x)}</div>
      ${muted((x.serial || 'No serial') + ' · ' + x.location)}
      <b>${esc(advice(x, j))}</b>${muted(peer(x))}
      ${row(btn('History', 'module', '', x.id), !x.hold && !x.run && !x.wait && !isFitted(s, x) && j.review && !j.hold ? primary('Screen', 'screen', x.id) : '')}
    </article>`,
          )
          .join('')}</div>`
      : notice('Add a module or a set of labels to get started.'),
  )
}
function trend(x) {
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
        h('Reported phases'),
        muted(
          'Raw attempts, including partial and superseded results. Only current reviewed evidence counts.',
        ),
        ...rows.reverse(),
      )
    : ''
}
function moduleView() {
  const run = m.run,
    w = m.wait,
    blocked = m.hold || j.hold,
    fitted = j.start === 'built' || isFitted(s, m)
  const evidence = [
    ['RC3563 screen', m.screen ? m.screen.v + ' V · ' + m.screen.ir + ' mΩ · ' + m.screen.group : 'Unknown'],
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
    `<div class="split">${row(btn('‹ Modules', 'inventory'), mark(m), pill(m.id))}${row(btn('Note', 'note', '', m.id), hold(m.id))}</div>`,
    `<div class="grid">${stack(
      card(
        k('Physical module'),
        `<h1>${esc(m.label)}</h1>`,
        muted((m.serial || 'No serial yet') + ' · ' + m.location),
        muted('Origin · ' + m.source + (m.origin ? ' / ' + m.origin : '')),
        h(j.start === 'built' && !m.hold ? 'Check the existing build record' : advice(m, j)),
        j.hold
          ? notice('Pack on hold. Restrict entries to observations and incident reconciliation.', 'bad')
          : '',
        m.hold ? stack(notice(caution, 'bad'), btn('Document hold review', 'resolve', '', m.id)) : '',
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
              details('Frozen settings', info(run.profile)),
              row(
                !run.finished ? primary('Record phase end', 'end', m.id) : '',
                run.finished || blocked ? btn('Confirm vacancy', 'release', '', m.id) : '',
              ),
            )
          : '',
        w && !blocked
          ? stack(
              notice(
                w.kind + ' due ' + dt(w.due) + ' · elapsed ' + diff(w.start, new Date().toISOString()),
                'warn',
              ),
              row(primary('Record reading', 'recheck', m.id), btn('Cancel check', 'cancelWait', '', m.id)),
            )
          : '',
        !j.review && !j.hold
          ? j.start === 'fault' && !j.diagnostic
            ? primary('Record diagnostics', 'diagnostic')
            : primary('Service review', 'review')
          : '',
        free && j.review
          ? row(
              primary(
                fitted || j.start === 'built' ? 'Transcribe prior screen' : m.screen ? 'Repeat screen' : 'Record screen',
                fitted || j.start === 'built' ? 'externalScreen' : 'screen',
                m.id,
              ),
              btn('Disposition', 'decision', '', m.id),
            )
          : '',
        free && m.screen && !fitted && nextScreen(m) && j.review
          ? primary('Screen next · ' + nextScreen(m).label, 'screen', nextScreen(m).id)
          : '',
        free && m.screen && !fitted && j.review
          ? row(
              j.profile ? btn('Log F6 start', 'start', '', m.id) : btn('Set bench method', 'profile'),
              btn('Retention', 'retention', '', m.id),
              btn('Load result', 'load', '', m.id),
            )
          : '',
        row(
          btn('Insulation record', 'isolation', '', m.id),
          btn('Edit identity', 'rename', '', m.id),
          m.history.length ? btn('Correction', 'correct', '', m.id) : '',
        ),
        fitted
          ? notice('Assembled pack. Use existing records only. Do not connect bench equipment.', 'warn')
          : '',
      ),
      trend(m),
      card(
        h('History'),
        ...m.history
          .map((e, i) =>
            details(i + 1 + ' · ' + e.action + ' · ' + e.label + ' · ' + dt(e.time), info(e.details)),
          )
          .reverse(),
      ),
    )}
    ${stack(
      card(
        k('Current evidence'),
        info(Object.fromEntries(evidence)),
        comparison(m),
        free && !fitted && j.review && j.start !== 'built' && !j.hold
          ? btn('Record external RC3563 evidence', 'externalScreen', '', m.id)
          : '',
        j.path === 'fast' && unknowns(m).length
          ? notice('Unverified · ' + unknowns(m).join(', '), 'warn')
          : '',
        m.screen ? muted('Measured ' + dt(m.screen.at) + ' · ' + m.screen.temp + ' °C') : '',
        m.screen?.external ? details('External evidence', info(m.screen.external)) : '',
      ),
      firstSteps(),
      deviceNotes(),
      notice(caution, 'warn'),
    )}</div>`,
  )
}
function bench() {
  const live = inUse(s)
  return stack(
    h('Charger assignments'),
    muted(
      'All jobs · last reported by the operator. A timer never completes a phase. Check the physical display after any interruption.',
    ),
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
    j.profile
      ? details('Reviewed method · ' + j.profile.ref, info(j.profile), true)
      : notice(
          'No confirmed operating method. Store an independently reviewed bench procedure before logging live runs.',
          'warn',
        ),
    row(
      btn(j.profile ? 'New method revision' : 'Record reviewed method', 'profile'),
      btn('Choose module', 'inventory'),
    ),
    deviceNotes(),
    notice(caution, 'warn'),
  )
}
const nameList = (ids) => ids.map((id) => byId(s, id).label).join(', ')
function mapView(map) {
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
    map.changedBlocks?.length ? notice('Changed blocks · ' + map.changedBlocks.join(', ') + '. Review the new actual revision.') : '',
    `<div class="pack">${Array.from({ length: 14 }, (_, i) => {
      const [a, b] = map.ids.slice(i * 2, i * 2 + 2).map((id) => byId(s, id)),
        r = pair(a, b)
      return `<article class="tile">${k('Block ' + (i + 1) + ' · slots ' + (2 * i + 1) + ' / ' + (2 * i + 2))}
      ${row(openM(a), openM(b), a.hold || b.hold ? pill('Hold', 'bad') : '')}
      ${muted(a.id + ' / ' + b.id)}
      ${muted('Limiting mAh ' + (r.weak ?? '—') + ' · gap ' + (r.gap ?? '—'))}
      ${muted('Sum mΩ ' + (r.ir ?? '—') + ' · ΔmV ' + (r.spread ?? '—') + ' · sag mV ' + (r.sag ?? '—'))}</article>`
    }).join('')}</div>`,
  )
}
function pack() {
  const stock = selected(s, j),
    built = j.start === 'built'
  return stack(
    h(built ? 'Assembled pack' : 'Pack planning'),
    notice(
      'NHW20 · 28 positions in 14 pairs. ' +
        (j.review?.direction ||
          'Confirm orientation and diagnostic numbering against the service reference.') +
        ' Pair values use current comparable evidence. A dash means unknown.',
    ),
    originalBlocks(),
    !built
      ? row(
          pill(stock.length + ' candidates'),
          pill(Math.max(0, 28 - stock.length) + ' short', stock.length < 28 ? 'warn' : 'ok'),
          btn('Review order', 'plan'),
        )
      : '',
    row(btn('Record actual order', 'actual'), btn('Service review', 'review'), btn('Print', 'print')),
    j.actual ? stack(h('As built'), mapView(j.actual)) : '',
    j.plan ? stack(h('Proposed order'), mapView(j.plan)) : '',
    !built && stock.length
      ? details(
          'Candidates and unknowns',
          stack(
            ...stock.map((x) =>
              task(
                x.label,
                (x.screen?.ir ?? '—') +
                  ' mΩ · ' +
                  (x.capacity?.mah ?? '—') +
                  ' mAh · ' +
                  (unknowns(x).join(', ') || 'No omitted categories'),
                openM(x),
              ),
            ),
          ),
          true,
        )
      : '',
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
  return stack(
    h('Verification record'),
    !j.review
      ? notice('Record the exact procedure, scope and verified mapping first.', 'warn')
      : details('Service review', info(j.review), true),
    row(btn('Record diagnostics', 'diagnostic'), btn('Service review', 'review'), btn('Actual map', 'pack')),
    originalBlocks(),
    notice(
      'Stop for any unresolved hazard. Follow the vehicle-specific repair and commissioning procedure. This log provides no installation clearance.',
      'warn',
    ),
    j.qa
      ? details('Pre-install record', info(j.qa), true)
      : task(
          'Pre-install evidence',
          'Actual order, assembly, cooling, sense and pack insulation records.',
          primary('Record checks', 'qa'),
        ),
    vehicleEvidence(),
    row(btn('Record vehicle result or fault', 'vehicle'), btn('Print report', 'report')),
    deviceNotes(),
  )
}
function records() {
  return stack(
    card(
      h('Back up the workshop'),
      muted(
        'The SQLite file includes every job, event and occupied channel. Save it outside Docker. JSON and CSV are reading copies.',
      ),
      row(
        primary('SQLite backup', 'backup'),
        btn('JSON', 'export'),
        btn('CSV', 'csv'),
        btn('Print report', 'report'),
      ),
      muted(
        'Last backup download requested here · ' +
          (localStorage.getItem('backup') ? dt(localStorage.getItem('backup')) : 'none'),
      ),
    ),
    row(btn('Add job note', 'note'), btn('Find or move module', 'find'), btn('Change path', 'path')),
    h('Job events'),
    ...j.events
      .slice()
      .reverse()
      .map((e) => details(e.action + ' · ' + dt(e.time), info(e))),
  )
}

let editing
const draftKey = (edit) => JSON.stringify(['bench-draft', j?.id, edit.action, edit.id])
function restoreDraft(edit) {
  const entry = $('#entry')
  const draft = JSON.parse(sessionStorage.getItem(draftKey(edit)) || 'null')
  if (!draft) return
  entry.insertAdjacentHTML('afterbegin', row(
    btn('Restore unsaved fields', 'restoreDraft'),
    btn('Discard draft', 'discardDraft'),
  ))
}
function dialog(title, fields, action = '', id = '', submit = 'Save record') {
  editing = { action, id, version: s.version, token: crypto.randomUUID() }
  modal.innerHTML = `<div class="split dialoghead"><h2 id="heading">${esc(title)}</h2>${btn('Close', 'close', 'text')}</div>
  <form class="stack" id="entry">${fields}<div id="error" role="alert"></div>${action ? `<button class="primary">${esc(submit)}</button>` : ''}</form>`
  if (action) restoreDraft(editing)
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
function form(a, id) {
  const x = byId(s, id),
    label = x ? ' · ' + x.label : ''
  const show = (t, ...fields) => dialog(t + label, fields.join(''), a, id)
  const ref = input('ref', 'Procedure, revision and applicable section')
  const reviewer = input('reviewer', 'Qualified reviewer')
  const reason = area('reason', 'Reason')
  switch (a) {
    case 'single':
      return show(
        'Register one module',
        input('label', 'Friendly name'),
        opt('serial', 'Module serial or QR text'),
        qrPhoto('serial'),
        input('source', 'Source pack or donor lot', j.diagnostic?.source || j.name),
        opt('origin', 'Original slot'),
        input('location', 'Current rack or location'),
        opt('concern', 'Any concern · automatically places a hold'),
        tick('confirm', 'I checked the physical identity and source.'),
      )
    case 'add':
      return dialog(
        'Register modules',
        stack(
          input('source', 'Source pack or donor lot', j.diagnostic?.source || j.name),
          input('location', 'Current rack or location'),
          area('lines', 'One per line · friendly name, serial, original slot'),
          muted(
            'Only the friendly name is required per line. Preserve leading zeroes. Example: N8,QR00123,16. Use a keyboard scanner, paste or type. No automatic merging.',
          ),
          row(btn('Fill 01–28', 'fill'), btn('Single module or QR', 'single')),
          tick('confirm', 'I checked these labels and their source. I will record any concerns immediately.'),
        ),
        a,
        '',
        'Register modules',
      )
    case 'transfer':
      return show(
        'Move existing module',
        notice(
          'History and serial stay with the module. Current results need a new review in this job.',
          'warn',
        ),
        input('label', 'Friendly name in this job', x.label),
        input('location', 'Current location'),
        reason,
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
      return show('Record hold', notice(caution, 'bad'), reason)
    case 'resolve':
      return show(
        'Review hold',
        notice((x || j).hold?.reason || 'No hold', 'bad'),
        ref,
        reviewer,
        area('resolution', 'Investigation, recheck and disposition'),
        tick('confirm', 'The authorised review resolved the concern. Previous screening must be repeated.'),
      )
    case 'diagnostic':
      return show(
        'Original fault evidence',
        notice(
          'Preserve the scan before clearing codes. Only use readings already obtained under a qualified procedure. This log cannot diagnose a module. An isolation fault puts the job on hold.',
          'warn',
        ),
        input('source', 'Original pack label · use the same source at intake', j.name),
        input('codes', 'Exact DTC and detail code, or symptoms', j.fault),
        num('block', 'Confirmed suspect block · 1–14 if known', false),
        area('series', 'Optional 14 block voltages in V · same scan, block 1 first', '', false),
        area('context', 'Scan conditions, freeze frame, fault tree or missing evidence'),
        tick('concern', 'Additional safety concern', false),
      )
    case 'review':
      return show(
        'Service and fault review',
        notice(caution, 'warn'),
        j.start === 'fault'
          ? notice(
              'Save DTCs and INF codes, freeze frame, conditions and block readings before losing the evidence. P0AA6 needs the correct isolation diagnostic path. Check the sense circuit, connectors and cooling before assigning a weak module.',
            )
          : '',
        input('ref', 'Procedure, revision and applicable section', j.review?.ref),
        input('reviewer', 'Qualified reviewer', j.review?.reviewer),
        input('direction', 'Physical start of block 1 and direction toward block 14' + (j.start === 'stock' ? ' · optional until planning' : ''), j.review?.direction || '', 'text', j.start !== 'stock'),
        area('outcome', 'Fault findings, scope, configuration and safety verification reference', j.review?.outcome),
        tick(
          'confirm',
          'A qualified reviewer checked the applicable procedure and prerequisites for this scope.',
        ),
      )
    case 'path':
      return show(
        'Evidence path',
        pick('path', 'Path', paths, j.path),
        notice(skipped + ' Changing path reopens decisions.', 'warn'),
        reason,
      )
    case 'screen':
    case 'externalScreen':
      return show(
        a === 'externalScreen' ? 'Record external RC3563 evidence' : 'RC3563 screen',
        a === 'externalScreen' ? stack(
          input('source', 'Traceable measurement report and record reference'),
          input('instrument', 'Reported instrument identity and range'),
          input('method', 'Documented preparation, rest and contact method'),
          area('uncertainty', 'Reported uncertainty or limitations'),
          pick('status', 'Reported result status', { comparable: 'Completed and reviewed as comparable', observation: 'Incomplete or comparability unverified' }),
        ) : '',
        notice(
          j.start === 'built' || isFitted(s, x)
            ? 'Existing record only. No connection to an assembled pack.'
            : 'Confirm module identity and condition first. Match the preparation, temperature and four-wire contact points. Repeat unstable readings. Record a hold for concerns.',
        ),
        deviceNotes(),
        a === 'externalScreen' ? input('at', 'Actual observation time · device local time', '', 'datetime-local') : clock(),
        pick('condition', 'Condition', {
          clear: 'Inspected · no concern observed',
          concern: 'Concern · place on hold',
        }),
        '<div id="readings" class="stack">' +
          cols(num('v', 'Rested DC voltage · V', false), num('ir', 'AC resistance · mΩ', false)) +
          cols(num('temp', 'Temperature · °C', false), opt('location', 'Current location', x.location)) +
          opt(
            'group',
            'Comparison group · prep, rest, temperature band, meter and range',
            x.screen?.group || localStorage.getItem('group-' + j.id) || '',
          ) +
          tick(
            'compatible',
            'Identity, condition, compatibility and comparable measurement method reviewed',
            false,
          ) +
          '</div>',
        opt('notes', 'Observations · required for concern'),
        a === 'screen' && j.start !== 'built' && nextScreen(x)
          ? '<button type="submit" data-next="1">Save and screen next · ' +
              esc(nextScreen(x).label) +
              '</button>'
          : '',
      )
    case 'decision':
      return show(
        'Review disposition',
        comparison(x),
        notice(
          'Current evidence · ' +
            (x.screen ? x.screen.v + ' V / ' + x.screen.ir + ' mΩ' : 'No current screen') +
            ' · ' +
            (x.capacity ? x.capacity.mah + ' mAh discharge' : 'Capacity unknown'),
        ),
        gaps(x, j).length ? notice('Before planning · ' + gaps(x, j).join(', '), 'warn') : '',
        unknowns(x).length ? notice('Unknown · ' + unknowns(x).join(', ') + '. ' + skipped, 'warn') : '',
        pick('grade', 'Decision', {
          candidate: 'Candidate for planning',
          retest: 'Retest',
          spare: 'Spare',
          reject: 'Reject',
        }),
        area('reason', 'Evidence, exclusions or limitations accepted'),
        tick(
          'confirm',
          'I reviewed the individual evidence, including applicable safety checks and unknowns, for planning only.',
          false,
        ),
      )
    case 'isolation':
      return show(
        'Insulation evidence',
        notice(
          'Log an existing result only. The ZT-1000R generates a test voltage. Never apply it to a live module or connected electronics. No default voltage or automatic pass. Use the applicable service method.',
          'warn',
        ),
        clock(),
        input('points', 'Object, terminal sides and reference point'),
        input('method', 'Instrument, test configuration, duration and procedure'),
        num('testV', 'Reported test voltage · V'),
        cols(input('sense', 'Sense side · MΩ'), input('fuse', 'Service fuse side · MΩ')),
        muted(
          'Use OL, <, > or unknown for qualified readings. Include range, limit and comments below. Unresolved and unreviewed results trigger a hold. No universal pass threshold is applied.',
        ),
        opt('notes', 'Range, limit, humidity or notes'),
        tick('reviewed', 'A qualified reviewer checked these results against the applicable method', false),
        tick('concern', 'Unresolved concern or method unclear', false),
      )
    case 'profile':
      return show(
        'Reviewed bench method',
        notice(
          'Transcribe a qualified independent method for isolated 6-cell NiMH modules. No unverified defaults or changes to protection. A new revision applies only to future starts.',
          'warn',
        ),
        ref,
        reviewer,
        input('firmware', 'F6 units, firmware and instruments'),
        area('setup', 'Approved channels, input limits by D-500C rail, isolation, protection and restraint'),
        area('sequence', 'Starting state, phase order, cycle count, rests and check windows'),
        area('charge', 'Charge A, peak termination and units, input cap and trickle state'),
        area('discharge', 'Internal discharge A and module endpoint V'),
        area('limits', 'Time and temperature limits per phase, monitoring and cooling'),
        area('stops', 'Stop conditions and applicable emergency procedure'),
        area('criteria', 'Review criteria and comparison rules'),
        tick(
          'confirm',
          'Qualified review complete. Method and equipment limits checked for this application.',
        ),
      )
    case 'start':
      return show(
        'Record manual start',
        notice(
          'Confirm the physical label and channel. This entry does not operate the F6. Do not use shared connections on a series pack.',
        ),
        details('Reviewed settings', info(j.profile), true),
        cols(
          pick(
            'channel',
            'Free channel',
            Object.fromEntries(
              channels.filter((c) => !inUse(s).some((v) => v.run.channel === c)).map((c) => [c, c]),
            ),
          ),
          pick('phase', 'Task', { charge: 'NiMH charge', discharge: 'NiMH internal discharge' }),
        ),
        cols(num('cycle', 'Cycle number'), clock()),
        cols(num('setA', 'Set · A'), num('observedA', 'Observed · A')),
        input('setup', 'Displayed settings, applicable limits and preparation'),
        tick(
          'confirm',
          'I checked the actual start, identity, channel, separation, restraint, protection, cooling, supervision and supply allocation against this method.',
        ),
      )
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
        x.run.phase === 'discharge'
          ? stack(
              tick(
                'comparable',
                'Controlled charge, rest, current and endpoint verified. Exclude as-found and partial discharges.',
                false,
              ),
              opt('group', 'Discharge comparison method · required if comparable'),
            )
          : '',
        num(
          'hours',
          'Optional next ' + (x.run.phase === 'charge' ? 'cooling' : 'rebound') + ' check · hours',
          false,
        ),
      )
    case 'release':
      return show(
        'Channel ' + x.run.channel,
        input('location', 'New physical location'),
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
        notice('Start ' + dt(x.wait.start) + ' · due ' + dt(x.wait.due)),
        clock(),
        cols(num('v', 'Observed · V'), num('temp', 'Temperature · °C')),
        tick(
          'confirm',
          'Within the reviewed window with no intervening work. Leave unchecked to record an exception.',
          false,
        ),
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
      const actual = a === 'actual',
        ids = actual ? [] : j.plan?.ids || selected(s, j).map((x) => x.id)
      return show(
        actual ? 'Record actual order' : 'Propose an order',
        notice(
          'Physical slot 1 first, then slot 2, in verified block order. ' +
            (j.review?.direction || 'Confirm service mapping first.'),
        ),
        muted(
          actual
            ? 'Re-enter physical labels independently from the build sheet. Any substitution needs review.'
            : 'Starting list in inventory order. No automatic matching. Compare the two members of each pair and confirm the proposed order.',
        ),
        actual
          ? details('Enter actual slots individually',
              stack(...Array.from({ length: 14 }, (_, i) =>
                cols(...[2 * i + 1, 2 * i + 2].map((slot) =>
                  opt('slot' + slot, 'Block ' + (i + 1) + ' · slot ' + slot + ' · label or serial'))))))
          : '',
        area('order', actual ? 'Or paste 28 actual labels or serials in order' : '28 friendly names · separate with commas or new lines', nameList(ids), !actual),
        actual && j.actual ? opt('removedLocation', 'Confirmed location for removed modules · required for substitutions') : '',
        '<div id="preview"></div>',
        btn('Compare pairs', 'preview'),
        actual
          ? input('source', 'Physical verification or build sheet reference')
          : stack(
              opt('lockedSlots', 'Lock planned slot numbers · separate with commas', j.plan?.lockedSlots?.join(', ')),
              j.plan?.lockedSlots?.length ? tick('approveLocks', 'I approve any changes to the previously locked positions.', false) : '',
              area('reason', 'Comparison review, outliers and limitations'),
            ),
        tick(
          'confirm',
          actual
            ? 'I independently reconciled all 28 actual positions and the mapping.'
            : 'I reviewed individual results, method consistency, pair spreads and unknowns.',
        ),
      )
    }
    case 'qa':
      return show(
        'Pre-install record',
        notice(caution, 'warn'),
        ref,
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
        tick('concern', 'Other unresolved concern', false),
        area('conditions', 'Operating conditions, cooling, temperature, findings and follow-up'),
        area('series', 'Optional 14 comparable block readings in V · block 1 first', '', false),
        tick('confirm', 'Qualified vehicle checks documented with no unresolved concerns', false),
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
          s.jobs.find((v) => v.id === x.job).name + ' · ' + x.location,
          row(
            btn('View', 'module', '', x.id),
            j && x.job !== j.id ? btn('Move here', 'transfer', '', x.id) : '',
          ),
        ),
      ),
    ) || ''
  if (!matches.length) $('#matches').textContent = 'No matching modules.'
}
function orderIds(data, actual) {
  const slots = actual ? Array.from({ length: 28 }, (_, i) => data['slot' + (i + 1)].trim()) : []
  if (slots.some(Boolean)) {
    if (data.order.trim() || slots.some((slot) => !slot))
      throw Error('Fill all 28 individual slots or use the pasted order field.')
    return slots.map((slot) => resolveModule(slot, true))
  }
  return data.order.split(/[,\n]/).map((v) => v.trim()).filter(Boolean).map((v) => resolveModule(v, actual))
}
function resolveModule(value, serials) {
  const available = members(s, j)
  const v = value.toLowerCase()
  const matches = available.filter((m) => m.label.toLowerCase() === v || (serials && m.serial?.toLowerCase() === v))
  if (matches.length !== 1) throw Error('Unknown or ambiguous module · ' + value)
  return matches[0].id
}
function vehicleEvidence() {
  const latest = j.events.findLast((event) => event.action === 'vehicle')
  return latest ? details('Latest vehicle evidence', info(latest), true) : ''
}
function report() {
  const list = j.actual?.ids || j.plan?.ids || members(s, j).map((x) => x.id)
  root.innerHTML = stack(
    row(btn('Back', 'checks'), btn('Print', 'print')),
    h(j.name + ' · ' + paths[j.path]),
    muted(j.vehicle + ' · ' + j.operator + ' · ' + dt(new Date()) + ' · revision ' + s.version),
    notice('Record only. No safety certification. ' + (j.path === 'fast' ? skipped : ''), 'warn'),
    info({
      fault: j.fault,
      diagnostic: j.diagnostic,
      hold: j.hold,
      review: j.review,
      preinstall: j.qa,
    }),
    vehicleEvidence(),
    h(j.actual ? 'As built' : j.plan ? 'Proposed plan only' : 'Inventory only'),
    (j.actual || j.plan)?.stale ? notice('Review required · ' + (j.actual || j.plan).stale, 'bad') : '',
    ...list.map((id, i) => {
      const x = byId(s, id)
      return task(
        (j.actual || j.plan ? 'Slot ' + (i + 1) + ' / block ' + (1 + Math.floor(i / 2)) + ' · ' : '') +
          x.label +
          ' · ' +
          (x.serial || x.id),
        [
          x.hold?.reason || [x.grade, decisionReason(x)].filter(Boolean).join(' · '),
          x.screen
            ? x.screen.v + ' V / ' + x.screen.ir + ' mΩ · ' + x.screen.group + ' · ' + dt(x.screen.at)
            : 'No current AC reading',
          x.screen?.external ? 'External source · ' + x.screen.external.source +
            ' · limitations · ' + x.screen.external.uncertainty : '',
          x.capacity ? x.capacity.mah + ' mAh' : '',
          unknowns(x).length ? 'Unknown · ' + unknowns(x).join(', ') : '',
        ]
          .filter(Boolean)
          .join(' · '),
        '',
      )
    }),
    h('Other holds and exclusions'),
    ...members(s, j)
      .filter((x) => !list.includes(x.id))
      .map((x) => task(x.label, x.hold?.reason || x.grade, '')),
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
    if (a === 'restoreDraft') {
      const fields = JSON.parse(sessionStorage.getItem(draftKey(editing)) || '{}')
      for (const field of $('#entry').elements) {
        if (field.type === 'radio') field.checked = fields[field.name] === field.value
        else if (field.type === 'checkbox') field.checked = false
        else if (field.name && field.type !== 'file' && Object.hasOwn(fields, field.name))
          field.value = fields[field.name]
      }
      toast('Draft fields restored. Confirm the current record and review before saving.')
      return
    }
    if (a === 'discardDraft') {
      sessionStorage.removeItem(draftKey(editing))
      button.parentElement.remove()
      return
    }
    if (['today', 'inventory', 'home', 'module', 'bench', 'pack', 'checks', 'data', 'job'].includes(a)) {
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
      f.value = Array.from({ length: 28 }, (_, i) => String(i + 1).padStart(2, '0') + ',,' + (i + 1)).join(
        '\n',
      )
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
    if (a === 'preview') {
      const ids = orderIds(Object.fromEntries(new FormData($('#entry'))), editing.action === 'actual')
      if (ids.length !== 28 || new Set(ids).size !== 28) throw Error('Enter 28 unique labels.')
      $('#preview').innerHTML = mapView({ ids, rev: 'preview', at: new Date() })
      return
    }
    if (['backup', 'csv', 'export'].includes(a)) {
      const file = await (await api(a)).blob()
      const link = document.createElement('a')
      link.href = URL.createObjectURL(file)
      link.download =
        'module-bench-' +
        s.version +
        '-' +
        Date.now() +
        '.' +
        { backup: 'sqlite', csv: 'csv', export: 'json' }[a]
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
      if (a === 'backup') localStorage.setItem('backup', new Date().toISOString())
      render()
      return
    }
    form(a, id)
  } catch (error) {
    errors(error)
  }
})
document.addEventListener('change', async (e) => {
  const picker = e.target,
    target = picker.dataset.qr
  if (!target || !picker.files?.length) return
  const serial = picker.form.elements.namedItem(target)
  const initial = serial.value
  let picture
  try {
    const detector = new BarcodeDetector({ formats: ['qr_code'] })
    picture = await createImageBitmap(picker.files[0])
    const results = await detector.detect(picture)
    if (!serial.isConnected || serial.value !== initial) return
    if (results.length !== 1 || !results[0].rawValue || /[\r\n]/.test(results[0].rawValue))
      throw Error('Choose a photo showing exactly one module QR, or enter the text manually.')
    serial.value = results[0].rawValue
    serial.dispatchEvent(new Event('input', { bubbles: true }))
    serial.focus()
    modal.querySelector('#error').textContent =
      'Check the decoded text against the physical label before continuing.'
  } catch (error) {
    if (picker.isConnected) errors(new Error('Could not read one QR code. Type or paste the serial instead.'))
  } finally {
    picture?.close()
    picker.value = ''
  }
})
document.addEventListener('input', (e) => {
  const field = e.target
  if (field.name === 'filter')
    for (const card of document.querySelectorAll('[data-match]'))
      card.hidden = !card.dataset.match.includes(field.value.trim().toLowerCase())
  if (field.name === 'lookup') searchRecords(field.value)
  if (field.name === 'condition') $('#readings').hidden = field.value === 'concern'
  if (field.name === 'order') $('#preview').innerHTML = ''
})
document.addEventListener('input', (event) => {
  if (event.target.form?.id !== 'entry' || !editing?.action) return
  sessionStorage.setItem(draftKey(editing), JSON.stringify(Object.fromEntries(new FormData($('#entry')))))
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
    const command = { ...data, action: edit.action, job: j?.id, id: edit.id || undefined }
    if (data.at) command.at = new Date(data.at).toISOString()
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
      for (const name of Object.keys(command)) if (/^slot\d+$/.test(name)) delete command[name]
    }
    if (['vehicle', 'diagnostic'].includes(edit.action))
      command.volts = data.series.split(/[,\s]+/).filter(Boolean)
    const response = await (
      await api('action', {
        method: 'POST',
        body: JSON.stringify({ version: edit.version, token: edit.token, command }),
      })
    ).json()
    if (!creating) sessionStorage.removeItem(draftKey(edit))
    s = response.state
    j = s.jobs.find((x) => x.id === (creating ? response.focus : j.id))
    if (modal.open) modal.close()
    if (edit.action === 'screen' && data.group && !byId(s, edit.id).hold)
      localStorage.setItem('group-' + j.id, data.group)
    if (edit.action === 'single') go('module', s.modules.at(-1).id)
    else if (edit.id) go('module', edit.id)
    else
      go(
        {
          job: 'today',
          add: 'inventory',
          plan: 'pack',
          actual: 'checks',
          profile: 'bench',
          qa: 'checks',
          vehicle: 'checks',
          review: 'today',
        }[command.action] || page,
      )
    if (edit.action === 'screen' && e.submitter?.dataset.next && !m.hold && nextScreen(m)) {
      const last = m.label
      form('screen', nextScreen(m).id)
      $('#entry').insertAdjacentHTML(
        'afterbegin',
        notice('Saved ' + last + '. Verify the new label before entering readings.'),
      )
      return
    }
    toast('Saved ' + (m ? m.label + ' · ' : '') + 'revision ' + s.version)
  } catch (error) {
    if (error.status === 409 && !creating) {
      sessionStorage.setItem(draftKey(edit), JSON.stringify(data))
      errors(Error('Another tab saved first. Close this form, refresh, then reopen and restore the draft. Check the latest evidence before confirming.'))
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
        'This profile covers a second-generation Prius NHW20 NiMH pack only. One module contains six cells. Two series modules make one monitored block. Keep a donor pack label separate from each module serial. Verify chemistry and compatibility independently.',
      ),
      h('2 · Choose the right starting point'),
      muted(
        'For a warning light, preserve the codes, detail codes and operating conditions first. For loose stock, label items and record their source and location. For a built pack, use its build sheet and the independent test record.',
      ),
      h('3 · Decide what is still unknown'),
      muted(
        'Fast screen prioritises obvious differences and records uncertainty. Full characterisation adds comparable discharge, charged-rest retention and a measured load response. A return visit may be needed if you skip tests. Neither path replaces qualified high-voltage work.',
      ),
      h('4 · Work in passes'),
      muted(
        'Confirm the applicable procedure with the reviewer. Screen each comparable module first. Then compare outliers and record a decision for each. Recheck questionable contacts, unexpected results and incomplete phases before using them in a plan.',
      ),
      h('5 · Save and resume'),
      muted(
        'Select Today to find holds and readings due. Save each observation before leaving the page. The channel stays occupied until you confirm it is vacant. Back up from Records after a session.',
      ),
    ),
  )
}
function decisionReason(x) {
  if (x.grade === 'pending') return ''
  return x.history.findLast((event) => event.action === 'decision')?.details.reason || ''
}
function comparison(x) {
  if (!x.screen) return ''
  const pool = members(s, j).filter((t) => t.screen && !t.hold && t.screen.group === x.screen.group)
  if (pool.length < 2)
    return notice('No comparable peers yet. Screen the other modules before deciding.', 'warn')
  const median = (key) => {
    const a = pool.map((t) => t.screen[key]).sort((a, b) => a - b),
      i = Math.floor(a.length / 2)
    return (a[i] + a[a.length - 1 - i]) / 2
  }
  const ir = median('ir'),
    v = median('v')
  const range = (key) => {
    const values = pool.map((t) => t.screen[key])
    return Math.min(...values).toFixed(3) + '–' + Math.max(...values).toFixed(3)
  }
  const signed = (n, places) => (n > 0 ? '+' : '') + n.toFixed(places)
  return stack(
    notice('Group of ' + pool.length + ' · median ' + ir.toFixed(3) + ' mΩ / ' + v.toFixed(3) +
      ' V · range ' + range('ir') + ' mΩ / ' + range('v') + ' V. Repeat unexpected readings under matched conditions.'),
    details('Comparison readings and exclusions', stack(...members(s, j).map((t) => {
      const r = t.screen
      const excluded = t.hold ? 'Hold · ' + t.hold.reason : !r ? 'Screen missing' :
        r.group !== x.screen.group ? 'Different comparison group' : ''
      const reading = r ? r.ir + ' mΩ / ' + r.v + ' V' : ''
      const delta = excluded ? excluded : signed(r.ir - ir, 3) + ' mΩ / ' +
        signed(Math.round((r.v - v) * 1000), 0) + ' mV from median'
      return task(t.label, [reading, delta, decisionReason(t)].filter(Boolean).join(' · '), openM(t))
    }))),
  )
}
function nextScreen(x) {
  return members(s, j).find(
    (t) =>
      t.id !== x.id && !isFitted(s, t) && !t.hold && !t.screen && !t.run && !t.wait && t.grade === 'pending',
  )
}
function originalBlocks() {
  if (!j.diagnostic) return ''
  const d = j.diagnostic
  const pairNumbers = d.block ? [d.block * 2 - 1, d.block * 2] : []
  const original = members(s, j).filter(
    (x) => x.source === d.source && pairNumbers.includes(Number(x.origin)),
  )
  return details(
    'Initial fault record · ' + (d.block ? 'block ' + d.block : 'no confirmed block'),
    stack(
      info(d),
      d.block
        ? muted(
            'For a verified consecutive map, compare original slots ' +
              pairNumbers.join(' and ') +
              '. Check the whole block and sense circuit. This does not identify the cause.',
          )
        : '',
      row(...original.map(openM)),
    ),
    true,
  )
}
