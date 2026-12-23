import { timeZone } from './dates'
import type { Entry, IsoDate, PainNote, Place, PlanSession, Session, World } from './types'
import { entryFrom, itemViews } from './verdict'

export function startSession(
  id: string,
  ps: PlanSession,
  date: IsoDate,
  now: Date,
  w: World,
  loads: Map<string, number>,
  place: Place,
): Session {
  return {
    id,
    date,
    tz: timeZone(),
    planId: w.plan.id,
    planSessionId: ps.id,
    title: ps.title,
    slot: ps.slot,
    area: ps.area,
    hard: ps.hard,
    place,
    status: 'live',
    startedAt: now.toISOString(),
    minutes: ps.minutes,
    tickSections: ps.tickSections,
    entries: itemViews(ps, date, w).map((v) => entryFrom(v, loads.get(v.exercise.id))),
    peak: {},
  }
}

/** One tick for a whole section; held and skipped entries stay as they are. */
export function tickSection(s: Session, section: string, done: boolean): Session {
  return {
    ...s,
    entries: s.entries.map((e) =>
      e.section !== section || e.state === 'held' || e.state === 'skipped' ? e : { ...e, state: done ? 'done' : 'open' },
    ),
  }
}

export function addPain(e: Entry, note: PainNote): Entry {
  const rest = (e.pain ?? []).filter((p) => p.siteId !== note.siteId)
  return { ...e, pain: [...rest, note] }
}

/** Highest score already noted per site, to start the finish screen with. */
export function notedPeaks(s: Session): Record<string, number> {
  const out: Record<string, number> = {}
  for (const e of s.entries) for (const p of e.pain ?? []) out[p.siteId] = Math.max(out[p.siteId] ?? 0, p.score)
  return out
}

export function finishSession(
  s: Session,
  end: { minutes: number; peak: Record<string, number>; filmMin?: number; note?: string },
  now: Date,
): Session {
  return {
    ...s,
    ...end,
    status: 'done',
    endedAt: s.endedAt ?? now.toISOString(),
    entries: s.entries.map((e) => (e.state === 'open' ? { ...e, state: 'skipped' } : e)),
  }
}

export interface Section {
  name: string
  tick: boolean
  entries: Entry[]
}
export function sections(s: Pick<Session, 'entries' | 'tickSections'>): Section[] {
  const out: Section[] = []
  for (const e of s.entries) {
    const found = out.find((x) => x.name === e.section)
    if (found) found.entries.push(e)
    else out.push({ name: e.section, tick: s.tickSections.includes(e.section), entries: [e] })
  }
  return out
}
