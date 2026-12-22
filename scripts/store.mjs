import { DatabaseSync, backup } from 'node:sqlite'
import { mkdirSync, copyFileSync, existsSync, constants } from 'node:fs'
import { dirname } from 'node:path'
import { location, verify } from '../app/store.mjs'
export async function snapshot(from, target) {
  if (!existsSync(from) || existsSync(target)) throw Error('Check source or use a new destination.')
  mkdirSync(dirname(target), { recursive: true })
  const db = new DatabaseSync(from, { readOnly: true })
  try {
    await backup(db, target)
  } finally {
    db.close()
  }
  return verify(target)
}
export function restore(from, path) {
  const info = verify(from)
  if (['', '-wal', '-shm', '-journal'].some((ext) => existsSync(path + ext)))
    throw Error('Restore requires a clean destination.')
  mkdirSync(dirname(path), { recursive: true })
  copyFileSync(from, path, constants.COPYFILE_EXCL)
  if (verify(path).digest !== info.digest) throw Error('Restore verification failed.')
  return info
}
if (import.meta.main) {
  const [, , op, file] = process.argv
  if (op === 'backup') {
    const dest = file || 'backups/bench-' + Date.now() + '.sqlite'
    const info = await snapshot(location(), dest)
    console.log(dest, info)
  } else if (op === 'verify') console.log(verify(file || location()))
  else if (op === 'restore' && file) console.log(restore(file, location()))
  else throw Error('Use backup [new.sqlite], verify [copy.sqlite] or restore copy.sqlite')
}
