import Dexie, { type Table } from 'dexie'
import type { Entry, Kind, KindMap } from '../core/types'

/** One row per record. Deleted records stay as markers so the deletion can sync. */
export interface Row<K extends Kind = Kind> {
  kind: K
  id: string
  data: KindMap[K]
  updatedAt: number
  deleted: 0 | 1
  /** 1 = not on the server yet. */
  dirty: 0 | 1
  /** Copied out of data so ranges can be read without loading everything. */
  date?: string
  /** Exercises done in a session. */
  ex?: string[]
}

class ApexDb extends Dexie {
  records!: Table<Row, [Kind, string]>
  meta!: Table<{ key: string; value: unknown }, string>
  constructor() {
    super('apex')
    this.version(1).stores({
      records: '[kind+id], kind, [kind+date], dirty, *ex',
      meta: 'key',
    })
  }
}
export const db = new ApexDb()

export function toRow<K extends Kind>(
  kind: K,
  data: KindMap[K],
  opts: { updatedAt: number; deleted?: 0 | 1; dirty: 0 | 1 },
): Row<K> {
  const row: Row<K> = { kind, id: data.id, data, updatedAt: opts.updatedAt, deleted: opts.deleted ?? 0, dirty: opts.dirty }
  if ('date' in data && typeof data.date === 'string') row.date = data.date
  if (kind === 'session') {
    const entries = (data as { entries?: Entry[] }).entries ?? []
    row.ex = [...new Set(entries.filter((e) => e.state === 'done').map((e) => e.exerciseId))]
  }
  return row
}

export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await db.meta.get(key))?.value as T | undefined
}
export async function setMeta(key: string, value: unknown): Promise<void> {
  await db.meta.put({ key, value })
}
