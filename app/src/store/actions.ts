import { localDate } from '../core/dates'
import { performed } from '../core/dose'
import { finishSession, startSession } from '../core/session'
import type { Dose, Entry, IsoDate, Place, Plan, PlanSession, Session, World } from '../core/types'
import { put, remove, sessionsWith, update } from './records'

export const newId = () => crypto.randomUUID()

/** The last weight used for each exercise, however long ago that was. */
export async function lastLoads(exerciseIds: string[]): Promise<Map<string, number>> {
  const out = new Map<string, number>()
  await Promise.all(
    [...new Set(exerciseIds)].map(async (id) => {
      const sessions = await sessionsWith(id)
      for (const s of sessions.toReversed()) {
        const loads = s.entries.filter((e) => e.exerciseId === id).flatMap((e) => performed(e)).map((x) => x.loadKg ?? 0)
        const top = Math.max(0, ...loads)
        if (top > 0) {
          out.set(id, top)
          return
        }
      }
    }),
  )
  return out
}

export const liveSession = (w: World): Session | undefined => w.sessions.find((s) => s.status === 'live')

/** Open a planned session for a date. Past dates keep the planned length. */
export async function begin(ps: PlanSession, date: IsoDate, w: World, opts: { allDone?: boolean } = {}): Promise<Session> {
  const loadable = ps.items.map((i) => i.exerciseId).filter((id) => w.exercises.get(id)?.loadable)
  const now = new Date()
  let s = startSession(newId(), ps, date, now, w, await lastLoads(loadable), w.place)
  // Only a session done now has a real clock.
  if (opts.allDone || date !== localDate(now)) delete s.startedAt
  if (opts.allDone) s = { ...s, entries: s.entries.map((e): Entry => (e.state === 'open' ? { ...e, state: 'done' } : e)) }
  await put('session', s)
  return s
}

export async function beginOther(title: string, area: Session['area'], date: IsoDate, w: World): Promise<Session> {
  const now = new Date()
  const blank: PlanSession = { id: '', title, slot: now.getHours() < 14 ? 'AM' : 'PM', minutes: 30, area, hard: false, tickSections: [], items: [] }
  const { planSessionId: _none, ...s } = startSession(newId(), blank, date, now, w, new Map(), w.place)
  if (date !== localDate(now)) delete s.startedAt
  await put('session', s)
  return s
}

export async function skipPlanned(ps: PlanSession, date: IsoDate, w: World): Promise<Session> {
  const s: Session = { ...startSession(newId(), { ...ps, items: [] }, date, new Date(), w, new Map(), w.place), status: 'skipped', minutes: 0 }
  delete s.startedAt
  await put('session', s)
  return s
}

export const editSession = (id: string, f: (s: Session) => Session) => update('session', id, f)
export const endSession = (id: string, end: Parameters<typeof finishSession>[1]) =>
  update('session', id, (s) => finishSession(s, end, new Date()))
export const deleteSession = (id: string) => remove('session', id)

export const setPlace = (place: Place) => put('setting', { id: 'place', place })
export const setProgramWeek = (week: number) => put('setting', { id: 'program', week, since: localDate() })

export async function savePlan(plan: Omit<Plan, 'id' | 'createdAt'>): Promise<void> {
  await put('plan', { ...plan, id: newId(), createdAt: new Date().toISOString() })
}

export async function movePath(pathId: string, stepId: string, back: boolean): Promise<void> {
  const now = new Date()
  await put('move', { id: newId(), pathId, stepId, at: now.toISOString(), date: localDate(now), back })
}

export const defaultDose = (log: string): Dose =>
  log === 'reps'
    ? { sets: 2, reps: 10, restSec: 45 }
    : log === 'hold'
      ? { sets: 2, holdSec: 30, restSec: 45 }
      : log === 'distance'
        ? { sets: 4, distanceM: 10, restSec: 60 }
        : { sets: 1, timeSec: 600 }
