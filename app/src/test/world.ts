import { localDate } from '../core/dates'
import type { CheckIn, Entry, IsoDate, Session, World } from '../core/types'
import { clearances, limits, results, sites, tests } from '../seed/body'
import { exercises } from '../seed/exercises'
import { firstMoves, paths } from '../seed/paths'
import { firstPlan } from '../seed/plan'

/** The world as it is on a first start, for rule tests. */
export function makeWorld(patch: Partial<World> = {}): World {
  const plan = firstPlan('2026-01-05T06:00:00.000Z')
  return {
    sites, exercises: new Map(exercises.map((e) => [e.id, e])), plans: [plan], plan,
    clearances: new Map(clearances.map((c) => [c.id, c])),
    paths, moves: firstMoves('2026-01-05T06:00:00.000Z', localDate(new Date('2026-01-05T06:00:00.000Z'))),
    ticks: new Set(), tests, results, checkIns: new Map(), sessions: [], limits, programWeek: 2, place: 'gym', ...patch,
  }
}
export const checkIn = (date: IsoDate, scores: Record<string, number> = {}, patch: Partial<CheckIn> = {}): CheckIn => ({
  id: date, date, red: [], soreHamstrings: false, heavyLegs: false, poorSleep: false,
  scores: { ...Object.fromEntries(sites.map((s) => [s.id, 0])), ...scores }, ...patch,
})
export const checkIns = (...list: CheckIn[]) => new Map(list.map((c) => [c.date, c]))
export const session = (date: IsoDate, exerciseIds: string[], patch: Partial<Session> = {}, entry: Partial<Entry> = {}): Session => ({
  id: `${date}-${exerciseIds[0]}`, date, tz: 'Asia/Kolkata', title: 'Test', slot: 'AM', area: 'athletic', hard: false, place: 'gym',
  status: 'done', minutes: 30, tickSections: [], peak: {},
  entries: exerciseIds.map((exerciseId, i) => ({ id: `e${i}`, exerciseId, section: 'Main', dose: { sets: 2, reps: 8 }, state: 'done', ...entry })),
  ...patch,
})
