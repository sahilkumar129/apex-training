import { beforeEach, describe, expect, it } from 'vitest'
import { parseBackup } from '../core/backup'
import { session } from '../test/world'
import { lastLoads } from './actions'
import { db, getMeta } from './db'
import { all, between, ensureSeeded, exportBackup, get, importBackup, put, remove, sessionsWith, update } from './records'
import { pullNew, pushDirty, type Remote, type RemoteRow } from './sync'

/** Behaves like the table in the migration: the newest edit wins, every write gets the next number. */
function server() {
  const rows = new Map<string, RemoteRow>()
  let seq = 0
  const remote: Remote = {
    async push(list) {
      for (const r of list) {
        const key = `${r.kind}/${r.id}`
        const old = rows.get(key)
        if (old && r.updated_at <= old.updated_at) continue
        rows.set(key, { ...structuredClone(r), seq: ++seq })
      }
    },
    async pull(after, limit) {
      return [...rows.values()].filter((r) => r.seq > after).sort((a, b) => a.seq - b.seq).slice(0, limit)
    },
  }
  return { rows, remote }
}
const wipe = async () => {
  await db.records.clear()
  await db.meta.clear()
}
const note = (id: string, title: string) => ({ id, kind: 'learning' as const, title, body: '', tags: [], date: '2026-01-01' })
const dirty = () => db.records.where('dirty').equals(1).count()

beforeEach(wipe)

describe('records', () => {
  it('reads, updates and deletes', async () => {
    await put('note', note('a', 'one'), note('b', 'two'))
    await update('note', 'a', (n) => ({ ...n, title: 'changed' }))
    await remove('note', 'b')
    expect((await all('note')).map((n) => n.title)).toEqual(['changed'])
    expect(await get('note', 'b')).toBeUndefined()
    expect(await db.records.count()).toBe(2)
  })
  it('finds sessions by date and by exercise', async () => {
    await put('session', session('2026-03-01', ['row']), session('2026-03-05', ['row', 'rdl']), session('2026-03-09', ['walk']))
    expect(await between('session', '2026-03-02', '2026-03-08')).toHaveLength(1)
    expect((await sessionsWith('row')).map((s) => s.date)).toEqual(['2026-03-01', '2026-03-05'])
  })
  it('finds the last weight used', async () => {
    await put('session', session('2026-03-01', ['row'], {}, { dose: { sets: 2, reps: 8, loadKg: 20 } }), session('2026-03-05', ['row']))
    expect(await lastLoads(['row', 'rdl'])).toEqual(new Map([['row', 20]]))
  })
  it('seeds once and never replaces edits or deletions', async () => {
    await ensureSeeded()
    const n = (await all('exercise')).length
    expect(n).toBeGreaterThan(90)
    await remove('exercise', 'row')
    await db.meta.delete('seeded')
    await ensureSeeded()
    expect((await all('exercise')).length).toBe(n - 1)
  })
  it('restores a backup and rejects a damaged one', async () => {
    await put('note', note('a', 'one'))
    const text = JSON.stringify(await exportBackup())
    await wipe()
    await put('note', note('a', 'other'), note('new', 'stays'))
    await importBackup(parseBackup(text))
    expect((await all('note')).map((x) => x.title).sort()).toEqual(['one', 'stays'])
    expect(() => parseBackup('{')).toThrow('not valid JSON')
    expect(() => parseBackup('{"app":"other"}')).toThrow('not an Apex backup')
    expect(() => parseBackup('{"app":"apex","version":2,"rows":[{"kind":"x"}]}')).toThrow('damaged')
  })

  it('restores the file the weekly job saves', async () => {
    const row = (id: string, deleted: boolean) => ({ user_id: 'u', kind: 'note', id, data: { id, text: id }, updated_at: 5, deleted, seq: 1 })
    const file = (userIds: string[], records: unknown[]) => JSON.stringify({ exportedAt: '2026-01-04T06:00:00.000Z', userIds, tables: { records } })
    const backup = parseBackup(file(['u'], [row('kept', false), row('gone', true)]))
    expect(await importBackup(backup)).toBe(2)
    expect(await get('note', 'kept')).toMatchObject({ text: 'kept' })
    expect(await get('note', 'gone')).toBeUndefined()
    expect(() => parseBackup(file(['u'], [{ kind: 'x' }]))).toThrow('damaged')
    expect(() => parseBackup(file(['u', 'v'], []))).toThrow('more than one account')
  })
})

describe('sync', () => {
  it('moves data to a second device, including deletions', async () => {
    const { remote, rows } = server()
    await put('note', note('a', 'one'), note('b', 'two'))
    await remove('note', 'b')
    await pushDirty(remote)
    expect(await dirty()).toBe(0)
    expect(rows.get('note/b')!.deleted).toBe(true)
    await wipe()
    await pullNew(remote)
    expect((await all('note')).map((n) => n.title)).toEqual(['one'])
    expect(await getMeta('cursor')).toBe(2)
  })
  it('keeps the newest edit from either side', async () => {
    const { remote } = server()
    await put('note', note('a', 'local'))
    const at = (await db.records.get(['note', 'a']))!.updatedAt
    await remote.push([{ kind: 'note', id: 'a', data: note('a', 'older'), updated_at: at - 10, deleted: false }])
    await pullNew(remote)
    expect((await get('note', 'a'))!.title).toBe('local')
    await pushDirty(remote)
    await remote.push([{ kind: 'note', id: 'a', data: note('a', 'newer'), updated_at: at + 10, deleted: false }])
    await pullNew(remote)
    expect((await get('note', 'a'))!.title).toBe('newer')
  })
  it('sends an edit made while the earlier version was on its way', async () => {
    const { remote, rows } = server()
    await put('note', note('a', 'first'))
    let edited = false
    await pushDirty({
      ...remote,
      async push(list) {
        await remote.push(list)
        if (!edited) {
          edited = true
          await put('note', note('a', 'second'))
        }
      },
    })
    expect((rows.get('note/a')!.data as { title: string }).title).toBe('second')
    expect(await dirty()).toBe(0)
  })
  it('keeps changes for later when sending fails', async () => {
    await put('note', note('a', 'one'))
    await expect(pushDirty({ push: () => Promise.reject(new Error('offline')), pull: async () => [] })).rejects.toThrow('offline')
    expect(await dirty()).toBe(1)
  })
  it('lets server data win over starting content on a new device', async () => {
    const { remote } = server()
    await ensureSeeded()
    await put('setting', { id: 'program', week: 4 })
    await pushDirty(remote)
    await wipe()
    await ensureSeeded()
    await pushDirty(remote)
    await pullNew(remote)
    expect(await get('setting', 'program')).toEqual({ id: 'program', week: 4 })
  })
})
