import type { Dose, Entry, Exercise, PlanItem, SetLog } from './types'

/** The dose for a program week; weeks past the last one repeat it. */
export function doseFor(item: PlanItem, programWeek: number): Dose {
  if (!item.byWeek?.length) return item.dose
  const i = Math.min(Math.max(programWeek, 1), item.byWeek.length) - 1
  return { ...item.dose, ...item.byWeek[i] }
}

export function noteFor(item: PlanItem, programWeek: number): string | undefined {
  if (!item.noteByWeek?.length) return undefined
  return item.noteByWeek[Math.min(Math.max(programWeek, 1), item.noteByWeek.length) - 1] || undefined
}

export function fmtSec(sec: number): string {
  if (sec < 60) return `${sec} s`
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return s ? `${m}:${String(s).padStart(2, '0')} min` : `${m} min`
}

export const fmtKg = (kg: number) => `${Math.round(kg * 100) / 100} kg`

export function fmtDose(dose: Dose, ex?: Pick<Exercise, 'log' | 'perSide'>): string {
  const parts: string[] = []
  const amount =
    ex?.log === 'tick' && !dose.reps && !dose.holdSec
      ? dose.timeSec
        ? fmtSec(dose.timeSec)
        : ''
      : dose.reps && dose.holdSec
        ? `${dose.reps} × ${fmtSec(dose.holdSec)}`
        : dose.reps
          ? `${dose.reps}`
          : dose.holdSec
            ? fmtSec(dose.holdSec)
            : dose.distanceM
              ? `${dose.distanceM} m`
              : dose.timeSec
                ? fmtSec(dose.timeSec)
                : ''
  if (amount) parts.push(dose.sets > 1 ? `${dose.sets} × ${amount}` : dose.reps && !dose.holdSec ? `${amount} reps` : amount)
  else if (dose.sets > 1) parts.push(`${dose.sets} sets`)
  if (dose.loadKg) parts.push(fmtKg(dose.loadKg))
  if (dose.effort) parts.push(`effort ${dose.effort}/10`)
  if (ex?.perSide) parts.push('each side')
  return parts.join(' · ')
}

/** Half the work: fewer sets, or a shorter single set. */
export function halve(dose: Dose): Dose {
  if (dose.sets > 1) return { ...dose, sets: Math.ceil(dose.sets / 2) }
  if (dose.timeSec) return { ...dose, timeSec: Math.round(dose.timeSec / 2) }
  if (dose.holdSec) return { ...dose, holdSec: Math.round(dose.holdSec / 2) }
  if (dose.reps) return { ...dose, reps: Math.ceil(dose.reps / 2) }
  return dose
}

/** What was actually done, set by set. */
export function performed(entry: Entry): SetLog[] {
  if (entry.state !== 'done') return []
  if (entry.sets) return entry.sets
  const { reps, loadKg, holdSec } = entry.dose
  return Array.from({ length: entry.dose.sets }, () => ({ reps, loadKg, holdSec }))
}

export type Direction = 'more' | 'less' | 'same' | 'mixed'
const FIELDS = ['sets', 'reps', 'loadKg', 'holdSec', 'timeSec', 'distanceM', 'effort'] as const
export function compareDose(a: Dose, b: Dose): Direction {
  let up = false
  let down = false
  for (const f of FIELDS) {
    const d = (b[f] ?? 0) - (a[f] ?? 0)
    if (d > 0) up = true
    if (d < 0) down = true
  }
  return up && down ? 'mixed' : up ? 'more' : down ? 'less' : 'same'
}

/** What was done, set by set when the sets differed. */
export function doneText(e: Entry, ex: Exercise | undefined): string {
  if (!e.sets) return fmtDose(e.dose, ex)
  return performed(e).map((s) => `${s.holdSec && ex?.log === 'hold' ? fmtSec(s.holdSec) : (s.reps ?? '')}${s.loadKg ? ` × ${fmtKg(s.loadKg)}` : ''}`).join(', ')
}
