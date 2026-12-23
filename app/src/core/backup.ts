import type { Kind } from './types'

export interface BackupRow {
  kind: Kind
  id: string
  data: unknown
  updatedAt: number
  deleted: 0 | 1
}
export interface Backup {
  app: 'apex'
  version: 2
  exportedAt: string
  rows: BackupRow[]
}

const KINDS: Record<Kind, true> = {
  site: true, exercise: true, plan: true, session: true, checkin: true, clearance: true, path: true,
  move: true, tick: true, test: true, result: true, note: true, setting: true,
}

interface WeeklyRow {
  kind: Kind
  id: string
  data: unknown
  updated_at: number
  deleted: boolean
}
/** The weekly job (api/export-weekly.ts) saves database rows; turn them into the app's own layout. */
function fromWeekly(raw: unknown): unknown {
  const w = raw as { exportedAt?: string; userIds?: string[]; tables?: { records?: WeeklyRow[] } } | null
  const records = w?.tables?.records
  if (!Array.isArray(records)) return raw
  if ((w?.userIds?.length ?? 0) > 1) throw new Error('This backup holds more than one account, so it cannot be restored here.')
  const rows = records.map((r) => r && { kind: r.kind, id: r.id, data: r.data, updatedAt: r.updated_at, deleted: r.deleted ? 1 : 0 })
  return { app: 'apex', version: 2, exportedAt: w?.exportedAt, rows }
}

/** Reads a backup file, or explains why it cannot be used. */
export function parseBackup(text: string): Backup {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('This file is not valid JSON.')
  }
  const b = fromWeekly(raw) as Partial<Backup>
  if (b?.app !== 'apex' || b.version !== 2 || !Array.isArray(b.rows)) throw new Error('This is not an Apex backup file.')
  for (const r of b.rows)
    if (!r || !(r.kind in KINDS) || typeof r.id !== 'string' || typeof r.data !== 'object' || r.data === null || typeof r.updatedAt !== 'number')
      throw new Error('The backup file contains a damaged record. Nothing was imported.')
  return b as Backup
}
