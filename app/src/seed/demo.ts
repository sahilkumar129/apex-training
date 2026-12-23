import { addDays, dayIndex, localDate } from '../core/dates'
import type { CheckIn, Clearance, Entry, PlanItem, Session } from '../core/types'
import { sites } from './body'
import { firstPlan } from './plan'
import type { SeedRow } from './index'

/** Invented working weights at the start of the block, in kg. */
const START: Record<string, number> = { 'goblet-squat': 16, row: 12, 'db-bench': 14, rdl: 32, pulldown: 32, 'half-kneel-press': 8, 'hip-thrust-hold': 20, 'leg-curl': 20, 'low-high-press': 8, 'good-morning': 16 }

/**
 * Ten weeks of invented training, so every screen has something to show.
 * Only used by `pnpm demo`. No real person's data.
 */
export function demoRows(now: Date): SeedRow[] {
  const today = localDate(now)
  const plan = firstPlan(now.toISOString())
  const rows: SeedRow[] = []
  for (let back = 70; back >= 0; back--) {
    const date = addDays(today, -back)
    const week = Math.floor((70 - back) / 7)
    // A small repeating pattern keeps the numbers varied but the same on every run.
    const wobble = (70 - back) * 7 % 5
    const scores = Object.fromEntries(sites.map((s, i) => [s.id, (wobble + i) % 4 === 0 && week < 8 ? 1 : 0]))
    const checkin: CheckIn = { id: date, date, scores, red: [], soreHamstrings: wobble === 3, heavyLegs: false, poorSleep: false }
    rows.push({ kind: 'checkin', data: checkin })
    if (back === 0) break
    for (const ps of plan.days[dayIndex(date)]) {
      if (ps.slot === 'PM' && (70 - back) % 9 === 4) continue // life happens
      const entry = (i: PlanItem): Entry => {
        const dose = { ...i.dose }
        const start = START[i.exerciseId]
        if (start) dose.loadKg = Math.round(start * (1 + week * 0.025) * 2) / 2
        else if (dose.holdSec && i.section !== 'Neck and foot') dose.holdSec += week
        return { id: i.id, exerciseId: i.exerciseId, section: i.section, dose, state: 'done', setsDone: dose.sets }
      }
      const session: Session = {
        id: `demo-${date}-${ps.id}`, date, tz: 'UTC', planId: plan.id, planSessionId: ps.id, title: ps.title, slot: ps.slot, area: ps.area,
        hard: ps.hard, place: 'gym', status: 'done', minutes: ps.minutes, tickSections: ps.tickSections, entries: ps.items.map(entry), peak: {},
      }
      rows.push({ kind: 'session', data: session })
    }
  }
  const at = (days: number) => addDays(today, -days)
  rows.push(
    { kind: 'result', data: { id: 'demo-leg-raise', testId: 'leg-raise-passive', date: at(5), left: 82, right: 83 } },
    { kind: 'result', data: { id: 'demo-calf', testId: 'calf-raise', date: at(5), left: 21, right: 22 } },
    { kind: 'result', data: { id: 'demo-squat', testId: 'deep-squat', date: at(5), value: 90 } },
    { kind: 'move', data: { id: 'demo-rope', pathId: 'rope', stepId: 'running-man', at: `${at(30)}T08:00:00.000Z`, date: at(30) } },
    { kind: 'move', data: { id: 'demo-coord', pathId: 'coordination', stepId: 'one-hand', at: `${at(24)}T08:00:00.000Z`, date: at(24) } },
    { kind: 'move', data: { id: 'demo-loco', pathId: 'locomotion', stepId: 'hand-walks', at: `${at(20)}T08:00:00.000Z`, date: at(20) } },
  )
  return rows
}

/** What is already in the sample week, and the hand walks, has been approved. */
export const demoClearances = (list: Clearance[], start: Date): Clearance[] =>
  list.map((c) => (c.ongoing || c.id === 'hand-walks' ? { ...c, answers: [{ status: 'approved', by: 'Coach', date: localDate(start) }] } : c))
