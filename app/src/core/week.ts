import { doneEntries } from './body'
import { isCleared } from './clearance'
import { DAY_LONG, addDays, localDate, weekStart } from './dates'
import type { Clearance, Exercise, IsoDate, Limits, Plan, PlanSession, Session, StressId } from './types'

export const STRESSES: { id: StressId; name: string; short: string; hint: string }[] = [
  { id: 'impact', name: 'Impact', short: 'Impact', hint: 'Rope, jumps, landings, sprints' },
  { id: 'hamstring', name: 'Hamstrings', short: 'Hamstrings', hint: 'Hinges, curls and pike work' },
  { id: 'hands', name: 'Weight on hands', short: 'Hands', hint: 'Weight on the hands loads wrists and shoulders' },
  { id: 'shoulder', name: 'Loaded shoulder', short: 'Shoulders', hint: 'Presses, pulls and rotation work' },
  { id: 'hard', name: 'Hard session', short: 'Hard day', hint: 'The demanding days of the week' },
]

export function planStresses(s: PlanSession, exercises: Map<string, Exercise>): Set<StressId> {
  const out = new Set<StressId>()
  if (s.hard) out.add('hard')
  for (const i of s.items) for (const x of exercises.get(i.exerciseId)?.stress ?? []) if (x !== 'hard') out.add(x)
  return out
}
export function doneStresses(s: Session, exercises: Map<string, Exercise>): Set<StressId> {
  const out = new Set<StressId>()
  const done = doneEntries(s)
  if (s.hard && done.length) out.add('hard')
  for (const e of done) for (const x of exercises.get(e.exerciseId)?.stress ?? []) if (x !== 'hard') out.add(x)
  return out
}

export interface Issue {
  text: string
  /** Blocking issues stop a plan from being saved. */
  blocking: boolean
}

type RuleLimits = Pick<Limits, 'impactGapDays' | 'hamstringGapDays' | 'hardPerWeek'>

/** Is this week template sound? The week repeats, so Sunday is followed by Monday. */
export function checkPlan(
  plan: Pick<Plan, 'days'>,
  exercises: Map<string, Exercise>,
  clearances: Map<string, Clearance>,
  limits: RuleLimits,
): Issue[] {
  const issues: Issue[] = []
  const daysWith = (stress: StressId) =>
    plan.days.flatMap((sessions, d) => (sessions.some((s) => planStresses(s, exercises).has(stress)) ? [d] : []))

  const spacing = (stress: StressId, gap: number, name: string) => {
    const days = daysWith(stress)
    if (days.length < 2) return
    days.forEach((d, i) => {
      const next = days[(i + 1) % days.length]
      const between = (next - d + 7) % 7 || 7
      if (between < gap)
        issues.push({
          text: `${name} on ${DAY_LONG[d]} and ${DAY_LONG[next]}: leave ${gap} days between them`,
          blocking: false,
        })
    })
  }
  spacing('impact', limits.impactGapDays, 'Impact')
  spacing('hamstring', limits.hamstringGapDays, 'Hamstring work')

  plan.days.forEach((sessions, d) => {
    if (sessions.filter((s) => planStresses(s, exercises).has('impact')).length > 1)
      issues.push({ text: `Two impact sessions on ${DAY_LONG[d]}`, blocking: false })
  })
  const hard = plan.days.flat().filter((s) => s.hard).length
  if (hard > limits.hardPerWeek)
    issues.push({ text: `${hard} hard sessions; the limit is ${limits.hardPerWeek}`, blocking: false })
  if (!plan.days.some((d) => d.every((s) => s.area === 'recovery')))
    issues.push({ text: 'No recovery day in the week', blocking: false })

  const uncleared = new Set<string>()
  for (const s of plan.days.flat())
    for (const i of s.items) {
      const ex = exercises.get(i.exerciseId)
      if (ex?.clearanceId && !isCleared(clearances.get(ex.clearanceId))) uncleared.add(ex.name)
    }
  for (const name of uncleared) issues.push({ text: `${name} is not cleared yet`, blocking: true })
  return issues
}

/** The plan that was in force on a date, or undefined before the first one. */
export function planOn(date: IsoDate, plans: Plan[]): Plan | undefined {
  return plans.filter((p) => localDate(new Date(p.createdAt)) <= date).at(-1)
}

export interface DayCell {
  date: IsoDate
  planned: PlanSession[]
  logged: Session[]
  /** Planned for a past day and not logged. Missed work is never carried over. */
  missed: PlanSession[]
}
export function weekCells(anchor: IsoDate, today: IsoDate, plans: Plan[], sessions: Session[]): DayCell[] {
  const start = weekStart(anchor)
  const current = plans.at(-1)
  return Array.from({ length: 7 }, (_, d) => {
    const date = addDays(start, d)
    const logged = sessions.filter((s) => s.date === date)
    const plan = date < today ? planOn(date, plans) : current
    const ids = new Set(logged.map((s) => s.planSessionId))
    const open = (plan?.days[d] ?? []).filter((s) => !ids.has(s.id))
    return { date, logged, planned: date >= today ? open : [], missed: date < today ? open : [] }
  })
}
