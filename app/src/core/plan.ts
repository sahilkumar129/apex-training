import { greenWeek } from './body'
import { DAY_LONG, daysBetween, localDate } from './dates'
import { compareDose, doseFor, fmtDose } from './dose'
import type { Exercise, IsoDate, Plan, PlanItem, PlanSession, World } from './types'

export interface PlanChange {
  text: string
  more: boolean
}

interface Placed {
  item: PlanItem
  session: PlanSession
}
const place = (plan: Pick<Plan, 'days'>) => {
  const map = new Map<string, Placed>()
  for (const day of plan.days)
    for (const session of day) for (const item of session.items) map.set(`${session.id}/${item.id}`, { item, session })
  return map
}
const sessionDay = (plan: Pick<Plan, 'days'>) => {
  const map = new Map<string, { day: number; session: PlanSession }>()
  plan.days.forEach((d, day) => d.forEach((session) => map.set(session.id, { day, session })))
  return map
}

/** Plain-language list of what changed, and which changes add load. */
export function diffPlans(
  a: Pick<Plan, 'days'>,
  b: Pick<Plan, 'days'>,
  exercises: Map<string, Exercise>,
  programWeek: number,
): PlanChange[] {
  const out: PlanChange[] = []
  const before = sessionDay(a)
  const after = sessionDay(b)
  for (const [id, { day, session }] of after) {
    const old = before.get(id)
    if (!old) out.push({ text: `${session.title} added on ${DAY_LONG[day]}`, more: session.area !== 'recovery' })
    else {
      if (old.day !== day)
        out.push({ text: `${session.title} moved from ${DAY_LONG[old.day]} to ${DAY_LONG[day]}`, more: false })
      if (old.session.title !== session.title)
        out.push({ text: `${old.session.title} renamed to ${session.title}`, more: false })
      if (old.session.slot !== session.slot)
        out.push({ text: `${session.title} moved to ${session.slot}`, more: false })
      if (old.session.minutes !== session.minutes)
        out.push({
          text: `${session.title}: ${old.session.minutes} → ${session.minutes} min`,
          more: session.minutes > old.session.minutes,
        })
      if (!old.session.hard && session.hard) out.push({ text: `${session.title} is now a hard session`, more: true })
    }
  }
  for (const [id, { day, session }] of before)
    if (!after.has(id)) out.push({ text: `${session.title} removed from ${DAY_LONG[day]}`, more: false })

  const oldItems = place(a)
  const newItems = place(b)
  for (const [key, { item, session }] of newItems) {
    if (!before.has(session.id)) continue
    const ex = exercises.get(item.exerciseId)
    const name = ex?.name ?? item.exerciseId
    const old = oldItems.get(key)
    if (!old) {
      out.push({ text: `${name} added to ${session.title}`, more: true })
      continue
    }
    if (old.item.exerciseId !== item.exerciseId) {
      const oldName = exercises.get(old.item.exerciseId)?.name ?? old.item.exerciseId
      out.push({ text: `${oldName} swapped for ${name}`, more: false })
    }
    const from = doseFor(old.item, programWeek)
    const to = doseFor(item, programWeek)
    const dir = compareDose(from, to)
    if (dir !== 'same')
      out.push({ text: `${name}: ${fmtDose(from, ex)} → ${fmtDose(to, ex)}`, more: dir !== 'less' })
  }
  for (const [key, { item, session }] of oldItems)
    if (!newItems.has(key) && after.has(session.id))
      out.push({ text: `${exercises.get(item.exerciseId)?.name ?? item.exerciseId} removed from ${session.title}`, more: false })
  return out
}

/** "One change at a time": warnings, never a block. */
export function increaseWarnings(changes: PlanChange[], w: World, today: IsoDate): string[] {
  const more = changes.filter((c) => c.more)
  if (!more.length) return []
  const out: string[] = []
  if (more.length > 1) out.push(`${more.length} things go up at once. The rule is one change at a time.`)
  const last = w.plans.filter((p) => p.increases.length).at(-1)
  if (last) {
    const n = daysBetween(localDate(new Date(last.createdAt)), today)
    if (n < w.limits.changeGapDays)
      out.push(`The last increase was ${n === 0 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`}. Wait ${w.limits.changeGapDays} days.`)
  }
  const green = greenWeek(w, today)
  if (green === 'no') out.push('Pain went above green in the last seven days.')
  if (green === 'unknown') out.push('Fewer than five check-ins in the last seven days, so the response is unknown.')
  return out
}

// ---- Edits. Each returns a new week and leaves the old one alone. ----

type Days = Plan['days']
const mapSession = (days: Days, id: string, f: (s: PlanSession) => PlanSession): Days =>
  days.map((d) => d.map((s) => (s.id === id ? f(s) : s)))

export const updateSession = (days: Days, id: string, patch: Partial<PlanSession>): Days =>
  mapSession(days, id, (s) => ({ ...s, ...patch }))
export const removeSession = (days: Days, id: string): Days => days.map((d) => d.filter((s) => s.id !== id))
export function addSession(days: Days, day: number, session: PlanSession): Days {
  return days.map((d, i) => (i === day ? sortSlots([...d, session]) : d))
}
export function moveSession(days: Days, id: string, day: number): Days {
  const session = days.flat().find((s) => s.id === id)
  return session ? addSession(removeSession(days, id), day, session) : days
}
export const sortSlots = (list: PlanSession[]) => [...list].sort((a, b) => a.slot.localeCompare(b.slot))

export const addItem = (days: Days, sessionId: string, item: PlanItem): Days =>
  mapSession(days, sessionId, (s) => ({ ...s, items: [...s.items, item] }))
export const removeItem = (days: Days, sessionId: string, itemId: string): Days =>
  mapSession(days, sessionId, (s) => ({ ...s, items: s.items.filter((i) => i.id !== itemId) }))
export const updateItem = (days: Days, sessionId: string, itemId: string, patch: Partial<PlanItem>): Days =>
  mapSession(days, sessionId, (s) => ({ ...s, items: s.items.map((i) => (i.id === itemId ? { ...i, ...patch } : i)) }))
/** Move one place up or down; joining a neighbour's section when it crosses into one. */
export function shiftItem(days: Days, sessionId: string, itemId: string, by: -1 | 1): Days {
  return mapSession(days, sessionId, (s) => {
    const i = s.items.findIndex((x) => x.id === itemId)
    const j = i + by
    if (i < 0 || j < 0 || j >= s.items.length) return s
    const items = [...s.items]
    if (items[i].section !== items[j].section) {
      items[i] = { ...items[i], section: items[j].section }
      return { ...s, items }
    }
    ;[items[i], items[j]] = [items[j], items[i]]
    return { ...s, items }
  })
}
