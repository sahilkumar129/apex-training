import { addDays } from './dates'
import type { CheckIn, Exercise, IsoDate, Limits, Session, Site, World } from './types'

export type Light = 'green' | 'yellow' | 'red'
export function light(score: number, limits: Pick<Limits, 'greenMax' | 'redFrom'>): Light {
  return score <= limits.greenMax ? 'green' : score < limits.redFrom ? 'yellow' : 'red'
}

/** Entries that were actually done. */
export const doneEntries = (s: Session) => s.entries.filter((e) => e.state === 'done')

export function sitesLoaded(s: Session, exercises: Map<string, Exercise>): Set<string> {
  const out = new Set<string>()
  for (const e of doneEntries(s)) for (const id of exercises.get(e.exerciseId)?.sites ?? []) out.add(id)
  return out
}

export interface Response {
  session: Session
  /** Score on the morning of the session: the baseline. */
  before?: number
  after?: number
  rise?: number
}

/**
 * The 24-hour response of one site to each session that loaded it. Baseline is
 * the score on the morning of the session. Two sessions on a day share a response.
 */
export function responses(
  siteId: string,
  sessions: Session[],
  checkIns: Map<IsoDate, CheckIn>,
  exercises: Map<string, Exercise>,
): Response[] {
  return sessions
    .filter((s) => s.status === 'done' && sitesLoaded(s, exercises).has(siteId))
    .map((session) => {
      const before = checkIns.get(session.date)?.scores[siteId]
      const after = checkIns.get(addDays(session.date, 1))?.scores[siteId]
      return { session, before, after, rise: before != null && after != null ? after - before : undefined }
    })
}

export interface Trigger {
  exerciseId: string
  times: number
  worst: number
  last: IsoDate
}
/** Exercises where pain was noted at this site, most frequent first. */
export function triggers(siteId: string, sessions: Session[]): Trigger[] {
  const map = new Map<string, Trigger>()
  for (const s of sessions)
    for (const e of s.entries)
      for (const p of e.pain ?? []) {
        if (p.siteId !== siteId || p.score === 0) continue
        const t = map.get(e.exerciseId) ?? { exerciseId: e.exerciseId, times: 0, worst: 0, last: s.date }
        t.times += 1
        t.worst = Math.max(t.worst, p.score)
        if (s.date > t.last) t.last = s.date
        map.set(e.exerciseId, t)
      }
  return [...map.values()].sort((a, b) => b.times - a.times || b.worst - a.worst)
}

export interface Mornings {
  recorded: number
  days: number
  worst?: number
  needed: number
}
export function mornings(
  sites: string[],
  days: number,
  today: IsoDate,
  checkIns: Map<IsoDate, CheckIn>,
  limits: Pick<Limits, 'recordedPct'>,
): Mornings {
  let recorded = 0
  let worst: number | undefined
  for (let i = 0; i < days; i++) {
    const c = checkIns.get(addDays(today, -i))
    if (!c) continue
    const scores = sites.map((id) => c.scores[id])
    if (scores.some((v) => v == null)) continue
    recorded += 1
    worst = Math.max(worst ?? 0, ...(scores as number[]))
  }
  // Rounded to a whole day: 12 of 14 with the default 85%.
  return { recorded, days, worst, needed: Math.round((days * limits.recordedPct) / 100) }
}

/** A green week: recorded, and no site above its green limit. */
export function greenWeek(world: Pick<World, 'sites' | 'checkIns' | 'limits'>, today: IsoDate): 'yes' | 'no' | 'unknown' {
  const sites = world.sites.filter((s) => s.active).map((s) => s.id)
  let recorded = 0
  for (let i = 0; i < 7; i++) {
    const c = world.checkIns.get(addDays(today, -i))
    if (!c) continue
    recorded += 1
    if (c.red.length || sites.some((id) => (c.scores[id] ?? 0) > world.limits.greenMax)) return 'no'
  }
  return recorded >= 5 ? 'yes' : 'unknown'
}

export const activeSites = (sites: Site[]) => sites.filter((s) => s.active).sort((a, b) => a.order - b.order)
