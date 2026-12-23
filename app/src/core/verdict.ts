import { doneEntries, light, responses } from './body'
import { isCleared, latestAnswer } from './clearance'
import { addDays, daysBetween } from './dates'
import { doseFor, halve, noteFor } from './dose'
import type { Dose, Entry, Exercise, IsoDate, PlanItem, PlanSession, Session, StressId, World } from './types'

export type Call = 'go' | 'change' | 'hold'
export type Adapt = 'halve' | 'easy' | 'skip'

export interface Reason {
  text: string
  /** Where the rule lives, when it can be opened. */
  rule?: string
}
export interface Verdict {
  call: Call
  reasons: Reason[]
  /** Advice that does not change the dose. */
  notes: Reason[]
  adapt?: Adapt
}

/** The last earlier day this stress was trained. */
export function lastStress(
  stress: StressId,
  date: IsoDate,
  sessions: Session[],
  exercises: Map<string, Exercise>,
  exceptId?: string,
): IsoDate | undefined {
  let last: IsoDate | undefined
  for (const s of sessions) {
    if (s.id === exceptId || s.status === 'skipped' || s.date > date) continue
    if (last && s.date <= last) continue
    if (doneEntries(s).some((e) => exercises.get(e.exerciseId)?.stress.includes(stress))) last = s.date
  }
  return last
}

const STRENGTH: Record<Adapt, number> = { halve: 1, easy: 2, skip: 3 }

/**
 * May this exercise be done on this date? The rules are plain and editable.
 * Hold = red symptom or no clearance, and cannot be overridden.
 */
export function verdictFor(ex: Exercise, date: IsoDate, w: World, exceptSessionId?: string): Verdict {
  const holds: Reason[] = []
  const changes: Reason[] = []
  const notes: Reason[] = []
  let adapt: Adapt | undefined
  const change = (a: Adapt, r: Reason) => {
    changes.push(r)
    if (!adapt || STRENGTH[a] > STRENGTH[adapt]) adapt = a
  }

  if (ex.clearanceId) {
    const c = w.clearances.get(ex.clearanceId)
    if (!isCleared(c)) {
      holds.push({ text: `${c?.name ?? ex.name}: not cleared yet`, rule: 'Clearances' })
    } else if (c && latestAnswer(c).status === 'modified' && latestAnswer(c).conditions) {
      notes.push({ text: `Cleared with changes: ${latestAnswer(c).conditions}`, rule: 'Clearances' })
    }
  }

  const checkIn = w.checkIns.get(date)
  for (const siteId of ex.sites) {
    const site = w.sites.find((s) => s.id === siteId)
    if (!site?.active || !checkIn) continue
    const score = checkIn.scores[siteId]
    if (checkIn.red.includes(siteId)) {
      holds.push({ text: `${site.name}: sharp pain, numbness or giving way this morning` })
      continue
    }
    if (score == null) continue
    if (light(score, w.limits) === 'red') {
      holds.push({ text: `${site.name} is ${score}/10 this morning` })
      continue
    }
    if (score > site.okUpTo) {
      change('halve', { text: `${site.name} is ${score}/10: reduce load, range or volume` })
    } else if (score > w.limits.greenMax) {
      notes.push({ text: `${site.name} is ${score}/10: no added load, reps or hold time` })
    }
    // The next morning decides: compare with the morning of the last session that loaded this site.
    const last = responses(siteId, w.sessions, w.checkIns, w.exercises)
      .filter((r) => r.session.date === addDays(date, -1))
      .at(-1)
    if (last?.rise != null && last.rise > 0) {
      const text = `${site.name} went from ${last.before} to ${last.after} after the last session`
      if (last.rise >= 2 || score > w.limits.greenMax) change('halve', { text })
      else notes.push({ text: `${text}: add nothing today` })
    }
  }

  if (ex.stress.includes('impact')) {
    const last = lastStress('impact', date, w.sessions, w.exercises, exceptSessionId)
    if (last && daysBetween(last, date) < w.limits.impactGapDays) {
      const n = daysBetween(last, date)
      change('skip', {
        text: `Impact was trained ${n === 0 ? 'earlier today' : n === 1 ? 'yesterday' : `${n} days ago`}; leave ${w.limits.impactGapDays} days`,
      })
    }
  }
  if (ex.stress.includes('hamstring')) {
    const last = lastStress('hamstring', addDays(date, -1), w.sessions, w.exercises, exceptSessionId)
    if (last && daysBetween(last, date) < w.limits.hamstringGapDays) {
      change('halve', { text: 'Hamstrings were trained yesterday: do half' })
    }
    if (checkIn?.soreHamstrings) {
      change('halve', { text: 'Hamstrings are still sore: do half' })
    }
  }
  if (ex.stress.includes('hard') && checkIn?.poorSleep && checkIn.heavyLegs) {
    change('easy', { text: 'Poor sleep and heavy legs: make it an easy session' })
  }

  if (holds.length) return { call: 'hold', reasons: holds, notes }
  if (changes.length) return { call: 'change', reasons: changes, notes, adapt }
  return { call: 'go', reasons: [], notes }
}

export function adaptDose(dose: Dose, adapt: Adapt): Dose {
  if (adapt === 'halve') return halve(dose)
  if (adapt === 'easy') return { sets: 1, timeSec: 30 * 60, effort: 3 }
  return dose
}

export interface ItemView {
  item: PlanItem
  exercise: Exercise
  planned: Dose
  dose: Dose
  note?: string
  verdict: Verdict
}

export function itemViews(session: PlanSession, date: IsoDate, w: World, exceptSessionId?: string): ItemView[] {
  return session.items.flatMap((item) => {
    const exercise = w.exercises.get(item.exerciseId)
    if (!exercise) return []
    const planned = doseFor(item, w.programWeek)
    const verdict = verdictFor(exercise, date, w, exceptSessionId)
    const dose = verdict.adapt ? adaptDose(planned, verdict.adapt) : planned
    return [{ item, exercise, planned, dose, note: noteFor(item, w.programWeek), verdict }]
  })
}

export interface SessionVerdict {
  go: number
  change: number
  hold: number
  /** Distinct reasons, worst first. */
  reasons: Reason[]
  notes: Reason[]
}
export function sessionVerdict(views: ItemView[]): SessionVerdict {
  const count = (c: Call) => views.filter((v) => v.verdict.call === c).length
  const unique = (list: Reason[]) => [...new Map(list.map((r) => [r.text, r])).values()]
  return {
    go: count('go'),
    change: count('change'),
    hold: count('hold'),
    reasons: unique([
      ...views.filter((v) => v.verdict.call === 'hold').flatMap((v) => v.verdict.reasons),
      ...views.filter((v) => v.verdict.call === 'change').flatMap((v) => v.verdict.reasons),
    ]),
    notes: unique(views.flatMap((v) => v.verdict.notes)),
  }
}

/** The log entry an item starts as, with its verdict applied. */
export function entryFrom(v: ItemView, lastLoadKg?: number): Entry {
  const withLoad = (d: Dose): Dose =>
    v.exercise.loadable && d.loadKg == null && lastLoadKg ? { ...d, loadKg: lastLoadKg } : d
  const { call, reasons, notes, adapt } = v.verdict
  const base: Entry = {
    id: v.item.id,
    exerciseId: v.exercise.id,
    section: v.item.section,
    dose: withLoad(v.dose),
    state: 'open',
  }
  const note = [v.note, ...notes.map((n) => n.text)].filter(Boolean).join(' ')
  if (note) base.note = note
  if (call === 'go') return base
  base.call = call
  base.reason = reasons.map((r) => r.text).join('. ')
  if (call === 'hold' || adapt === 'skip') base.state = 'held'
  if (adapt && adapt !== 'skip') base.planned = withLoad(v.planned)
  return base
}

/** Follow the original plan after a "change". A hold stays a hold. */
export function overrideEntry(e: Entry): Entry {
  if (e.call !== 'change') return e
  const { planned, ...rest } = e
  return { ...rest, dose: planned ?? e.dose, state: 'open', overridden: true }
}
