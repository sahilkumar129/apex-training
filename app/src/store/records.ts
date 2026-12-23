import type { Backup, BackupRow } from '../core/backup'
import type { IsoDate, Kind, KindMap, Session } from '../core/types'
import { seedRows } from '../seed'
import { db, getMeta, setMeta, toRow, type Row } from './db'

const changed = new Set<() => void>()
/** Called after every local change, so sync can follow. */
export function onLocalChange(f: () => void): () => void {
  changed.add(f)
  return () => void changed.delete(f)
}
const announce = () => changed.forEach((f) => f())

const live = <K extends Kind>(rows: Row[]) => rows.filter((r) => !r.deleted).map((r) => r.data as KindMap[K])

export async function all<K extends Kind>(kind: K): Promise<KindMap[K][]> {
  return live<K>(await db.records.where('kind').equals(kind).toArray())
}
export async function get<K extends Kind>(kind: K, id: string): Promise<KindMap[K] | undefined> {
  const row = await db.records.get([kind, id])
  return row && !row.deleted ? (row.data as KindMap[K]) : undefined
}
/** Records of a dated kind between two dates, oldest first. */
export async function between<K extends 'session' | 'checkin' | 'result'>(kind: K, from: IsoDate, to = '9999'): Promise<KindMap[K][]> {
  return live<K>(await db.records.where('[kind+date]').between([kind, from], [kind, to], true, true).toArray())
}
export async function firstDate(kind: 'session' | 'checkin'): Promise<IsoDate | undefined> {
  const row = await db.records.where('[kind+date]').between([kind, ''], [kind, '9999']).filter((r) => !r.deleted).first()
  return row?.date
}
/** Every session in which this exercise was done, oldest first. */
export async function sessionsWith(exerciseId: string): Promise<Session[]> {
  const rows = live<'session'>(await db.records.where('ex').equals(exerciseId).toArray())
  return rows.sort((a, b) => a.date.localeCompare(b.date) || a.slot.localeCompare(b.slot))
}

async function write<K extends Kind>(kind: K, data: KindMap[K], deleted: 0 | 1): Promise<void> {
  const old = await db.records.get([kind, data.id])
  // Always later than the version it replaces, even if the device clock moved back.
  const updatedAt = Math.max(Date.now(), (old?.updatedAt ?? 0) + 1)
  await db.records.put(toRow(kind, data, { updatedAt, deleted, dirty: 1 }) as Row)
}
export async function put<K extends Kind>(kind: K, ...list: KindMap[K][]): Promise<void> {
  await db.transaction('rw', db.records, async () => {
    for (const data of list) await write(kind, data, 0)
  })
  announce()
}
export async function remove<K extends Kind>(kind: K, id: string): Promise<void> {
  await db.transaction('rw', db.records, async () => {
    const old = await db.records.get([kind, id])
    if (old) await write(kind, old.data as KindMap[K], 1)
  })
  announce()
}
/** Change one record based on its stored version, without losing a parallel edit. */
export async function update<K extends Kind>(kind: K, id: string, f: (old: KindMap[K]) => KindMap[K]): Promise<void> {
  await db.transaction('rw', db.records, async () => {
    const old = await db.records.get([kind, id])
    if (old && !old.deleted) await write(kind, f(old.data as KindMap[K]), 0)
  })
  announce()
}

/** Seeds carry the oldest possible time, so they never replace an edit. */
export const SEED_TIME = 1
export async function ensureSeeded(now = new Date()): Promise<void> {
  if (await getMeta('seeded')) return
  await db.transaction('rw', db.records, db.meta, async () => {
    for (const { kind, data } of seedRows(now)) {
      const exists = await db.records.get([kind, data.id])
      if (!exists) await db.records.put(toRow(kind, data, { updatedAt: SEED_TIME, dirty: 1 }) as Row)
    }
    await setMeta('seeded', true)
  })
  announce()
}

export async function exportBackup(now = new Date()): Promise<Backup> {
  const rows: BackupRow[] = (await db.records.toArray()).map(({ kind, id, data, updatedAt, deleted }) => ({ kind, id, data, updatedAt, deleted }))
  return { app: 'apex', version: 2, exportedAt: now.toISOString(), rows }
}
/** Records in the file replace the same records here; anything else stays. */
export async function importBackup(backup: Backup): Promise<number> {
  await db.transaction('rw', db.records, db.meta, async () => {
    const now = Date.now()
    for (const r of backup.rows) {
      const old = await db.records.get([r.kind, r.id])
      const data = { ...(r.data as KindMap[Kind]), id: r.id } as KindMap[Kind]
      await db.records.put(toRow(r.kind, data, { updatedAt: Math.max(now, (old?.updatedAt ?? 0) + 1), deleted: r.deleted ? 1 : 0, dirty: 1 }) as Row)
    }
    await setMeta('seeded', true)
  })
  announce()
  return backup.rows.length
}
