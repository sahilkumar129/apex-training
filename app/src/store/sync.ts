import type { Kind, KindMap } from '../core/types'
import { getSupabase } from '../lib/supabase'
import { db, getMeta, setMeta, toRow, type Row } from './db'
import { ensureSeeded, onLocalChange } from './records'

export interface RemoteRow {
  kind: string
  id: string
  data: unknown
  updated_at: number
  deleted: boolean
  seq: number
}
export interface Remote {
  push(rows: Omit<RemoteRow, 'seq'>[]): Promise<void>
  /** Accepted changes after `seq`, in order. */
  pull(after: number, limit: number): Promise<RemoteRow[]>
}

const BATCH = 200
const PAGE = 500

export async function pushDirty(remote: Remote): Promise<void> {
  for (;;) {
    const rows = await db.records.where('dirty').equals(1).limit(BATCH).toArray()
    if (!rows.length) return
    await remote.push(rows.map((r) => ({ kind: r.kind, id: r.id, data: r.data, updated_at: r.updatedAt, deleted: r.deleted === 1 })))
    await db.transaction('rw', db.records, async () => {
      for (const sent of rows) {
        const now = await db.records.get([sent.kind, sent.id])
        // Edited again while it was on its way: it stays marked for the next round.
        if (now && now.updatedAt === sent.updatedAt) await db.records.update([sent.kind, sent.id], { dirty: 0 })
      }
    })
  }
}

export async function pullNew(remote: Remote): Promise<void> {
  const cursor = (await getMeta<number>('cursor')) ?? 0
  let after = cursor
  for (;;) {
    const rows = await remote.pull(after, PAGE)
    if (!rows.length) return
    await db.transaction('rw', db.records, db.meta, async () => {
      for (const r of rows) {
        const local = await db.records.get([r.kind as Kind, r.id])
        const updatedAt = Number(r.updated_at)
        if (local && local.updatedAt > updatedAt) continue
        await db.records.put(toRow(r.kind as Kind, r.data as KindMap[Kind], { updatedAt, deleted: r.deleted ? 1 : 0, dirty: 0 }) as Row)
      }
      after = Math.max(...rows.map((r) => Number(r.seq)))
      await setMeta('cursor', Math.max(cursor, after))
    })
    if (rows.length < PAGE) return
  }
}

function supabaseRemote(): Remote | null {
  const supabase = getSupabase()
  if (!supabase) return null
  return {
    async push(rows) {
      const { error } = await supabase.from('records').upsert(rows, { onConflict: 'user_id,kind,id' })
      if (error) throw new Error(error.message)
    },
    async pull(after, limit) {
      const { data, error } = await supabase
        .from('records')
        .select('kind,id,data,updated_at,deleted,seq')
        .gt('seq', after)
        .order('seq')
        .limit(limit)
      if (error) throw new Error(error.message)
      return data as RemoteRow[]
    },
  }
}

export interface SyncStatus {
  enabled: boolean
  running: boolean
  error?: string
  lastOk?: number
}
let status: SyncStatus = { enabled: false, running: false }
const listeners = new Set<() => void>()
export const getSyncStatus = () => status
export function subscribeSync(f: () => void): () => void {
  listeners.add(f)
  return () => void listeners.delete(f)
}
function setStatus(patch: Partial<SyncStatus>) {
  status = { ...status, ...patch }
  listeners.forEach((f) => f())
}

let current: Promise<void> | null = null
let again = false
/** Send local changes, then fetch new ones. Overlapping calls join the running one. */
export function syncNow(): Promise<void> {
  if (!status.enabled) return Promise.resolve()
  if (current) {
    again = true
    return current
  }
  const remote = supabaseRemote()
  if (!remote) return Promise.resolve()
  current = (async () => {
    setStatus({ running: true })
    try {
      do {
        again = false
        await pushDirty(remote)
        await pullNew(remote)
      } while (again)
      const lastOk = Date.now()
      await setMeta('lastOk', lastOk)
      setStatus({ running: false, error: undefined, lastOk })
    } catch (e) {
      setStatus({ running: false, error: e instanceof Error ? e.message : String(e) })
    } finally {
      current = null
    }
  })()
  return current
}

/** Prepare the local data for this person, then keep it in sync. Returns a stop function. */
export async function startStore(userId: string | null): Promise<() => void> {
  // The previous app's local database. Its training data is not carried over.
  void indexedDB.deleteDatabase('apex-v1')
  void navigator.storage?.persist?.()

  const owner = await getMeta<string>('user')
  if (userId && owner && owner !== userId) {
    await db.transaction('rw', db.records, db.meta, async () => {
      await db.records.clear()
      await db.meta.clear()
    })
  }
  if (userId) await setMeta('user', userId)
  setStatus({ enabled: userId != null, lastOk: await getMeta<number>('lastOk') })

  // A new device fetches the existing data first, so starting content cannot appear beside it.
  const seeded = await getMeta('seeded')
  if (!seeded && userId && navigator.onLine) await syncNow()
  await ensureSeeded()

  let timer: ReturnType<typeof setTimeout> | undefined
  const soon = () => {
    clearTimeout(timer)
    timer = setTimeout(() => void syncNow(), 2500)
  }
  const onVisible = () => void syncNow()
  const off = onLocalChange(soon)
  window.addEventListener('online', onVisible)
  document.addEventListener('visibilitychange', onVisible)
  const retry = setInterval(() => {
    if (status.error && navigator.onLine) void syncNow()
  }, 60_000)
  void syncNow()

  return () => {
    off()
    clearTimeout(timer)
    clearInterval(retry)
    window.removeEventListener('online', onVisible)
    document.removeEventListener('visibilitychange', onVisible)
    setStatus({ enabled: false })
  }
}
