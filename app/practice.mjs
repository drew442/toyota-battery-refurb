// Only the in-memory practice service loads these fictional event sequences.
// Record each through the same validation and event history as a manual entry.
import { randomUUID } from 'node:crypto'
import { openStore } from './store.mjs'

export function exerciseStore(exercise) {
  if (!['slots', 'missed'].includes(exercise)) throw Error('Choose a practice exercise.')
  const store = openStore(':memory:')
  const now = Date.now()
  const earlier = (minutes) => new Date(now - minutes * 60000).toISOString()
  let version = 0
  function record(command, minutes = 0) {
    store.save({ version, token: randomUUID(), command }, earlier(minutes))
    version++
  }
  try {
    if (exercise === 'slots') {
      record({ action: 'job', start: 'built', name: 'Trial A', size: 20, path: 'fast' })
      record({
        action: 'add',
        job: 'j1',
        rows: Array.from({ length: 20 }, (_, i) => {
          const number = String(i + 1).padStart(2, '0')
          return {
            label: 'Demo ' + number,
            serial: '000SIM-' + number,
            source: 'Fictional register',
            location: 'Trial A · position unknown',
          }
        }),
      })
      record({
        action: 'review',
        job: 'j1',
        ref: 'Trial A',
        direction: 'Slot 1 at marker A, count towards B',
      })
    } else {
      const module = { job: 'shelf', id: 'm1' }
      const mock = 'Fictional history only'
      record(
        {
          action: 'add',
          job: 'shelf',
          rows: [{ label: 'Demo 01', serial: '000SIM-01', source: 'Fictional trial', location: 'Rack A' }],
        },
        260,
      )
      record(
        {
          ...module,
          action: 'screen',
          at: earlier(255),
          condition: 'clear',
          location: 'Rack A',
          group: 'Trial',
          v: 7.6,
          ir: 8,
          temp: 22,
        },
        255,
      )
      record(
        {
          action: 'profile',
          job: 'shelf',
          ref: mock,
          firmware: mock,
          setup: mock,
          sequence: mock,
          charge: mock,
          discharge: mock,
          limits: mock,
          stops: mock,
          criteria: mock,
          order: 'C',
          cycles: 1,
          reviewMin: 30,
          reviewMax: 60,
        },
        250,
      )
      record(
        {
          ...module,
          action: 'start',
          at: earlier(240),
          channel: 'B3',
          phase: 'charge',
          cycle: 1,
          setA: 1,
          observedA: 1,
          setup: mock,
        },
        240,
      )
      record(
        {
          ...module,
          action: 'end',
          at: earlier(120),
          stop: 'normal',
          message: mock,
          v: 7.7,
          temp: 23,
          actualA: 1,
          mah: 2000,
        },
        120,
      )
    }
    return store
  } catch (error) {
    store.close()
    throw error
  }
}
