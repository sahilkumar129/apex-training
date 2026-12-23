import { addDays, addMonths, daysBetween, fmtDay, fmtMonth, fmtMonthShort, monthStart, weekStart } from './dates'
import { performed } from './dose'
import type { AreaId, Entry, Exercise, IsoDate, Session } from './types'

export const AREAS: { id: AreaId; name: string }[] = [
  { id: 'strength', name: 'Strength' },
  { id: 'movement', name: 'Movement' },
  { id: 'athletic', name: 'Athletic' },
  { id: 'engine', name: 'Engine' },
  { id: 'recovery', name: 'Recovery' },
]

/** Fixed per area, whatever else is shown. */
export const AREA_COLOR: Record<AreaId, string> = {
  strength: 'var(--area-strength)',
  movement: 'var(--area-movement)',
  athletic: 'var(--area-athletic)',
  engine: 'var(--area-engine)',
  recovery: 'var(--area-recovery)',
}

export type RangeId = '4w' | '3m' | '1y' | 'all'
export const RANGES: { id: RangeId; name: string }[] = [
  { id: '4w', name: '4 weeks' },
  { id: '3m', name: '3 months' },
  { id: '1y', name: '1 year' },
  { id: 'all', name: 'All' },
]
/** First day of a range. "All" starts at the first record. */
export function rangeStart(range: RangeId, today: IsoDate, first?: IsoDate): IsoDate {
  if (range === '4w') return addDays(weekStart(today), -21)
  if (range === '3m') return addDays(weekStart(today), -84)
  if (range === '1y') return addMonths(today, -11)
  return first ?? today
}

export interface Bucket {
  start: IsoDate
  label: string
  title: string
  minutes: Record<AreaId, number>
  total: number
}
const empty = (): Record<AreaId, number> => ({ strength: 0, movement: 0, athletic: 0, engine: 0, recovery: 0 })

/** Training minutes per week, month or year, whichever stays readable. */
export function buckets(sessions: Session[], range: RangeId, today: IsoDate, first?: IsoDate): Bucket[] {
  const from = rangeStart(range, today, first)
  const span = daysBetween(from, today)
  const unit = span <= 100 ? 'week' : span <= 800 ? 'month' : 'year'
  const startOf = (d: IsoDate) => (unit === 'week' ? weekStart(d) : unit === 'month' ? monthStart(d) : `${d.slice(0, 4)}-01-01`)
  const next = (d: IsoDate) => (unit === 'week' ? addDays(d, 7) : addMonths(d, unit === 'month' ? 1 : 12))
  const map = new Map<IsoDate, Bucket>()
  for (let d = startOf(from); d <= today; d = next(d))
    map.set(d, {
      start: d,
      label: unit === 'week' ? fmtDay(d) : unit === 'month' ? fmtMonthShort(d) : d.slice(0, 4),
      title: unit === 'week' ? `Week of ${fmtDay(d)}` : unit === 'month' ? fmtMonth(d) : d.slice(0, 4),
      minutes: empty(),
      total: 0,
    })
  for (const s of sessions) {
    if (s.status !== 'done') continue
    const b = map.get(startOf(s.date))
    if (!b) continue
    const min = s.minutes + (s.filmMin ?? 0)
    b.minutes[s.area] += min
    b.total += min
  }
  return [...map.values()]
}

export type MetricId = 'load' | 'e1rm' | 'volume' | 'reps' | 'hold' | 'minutes' | 'metres'
export const METRICS: Record<MetricId, { name: string; unit: string }> = {
  load: { name: 'Top weight', unit: 'kg' },
  e1rm: { name: 'Estimated max', unit: 'kg' },
  volume: { name: 'Volume', unit: 'kg' },
  reps: { name: 'Total reps', unit: 'reps' },
  hold: { name: 'Longest hold', unit: 's' },
  minutes: { name: 'Time', unit: 'min' },
  metres: { name: 'Distance', unit: 'm' },
}

export function metricsFor(ex: Exercise, entries: Entry[]): MetricId[] {
  const loaded = entries.some((e) => performed(e).some((s) => s.loadKg))
  if (ex.log === 'reps') return loaded ? ['load', 'e1rm', 'volume', 'reps'] : ['reps']
  if (ex.log === 'hold') return loaded ? ['hold', 'load'] : ['hold']
  if (ex.log === 'distance') return ['metres']
  return ['minutes']
}

/** One number for one session, or undefined when the entry does not have it. */
export function measure(entry: Entry, metric: MetricId): number | undefined {
  const sets = performed(entry)
  const max = (f: (s: (typeof sets)[number]) => number) => {
    const v = Math.max(0, ...sets.map(f))
    return v > 0 ? v : undefined
  }
  const sum = (f: (s: (typeof sets)[number]) => number) => sets.reduce((n, s) => n + f(s), 0) || undefined
  switch (metric) {
    case 'load':
      return max((s) => s.loadKg ?? 0)
    case 'e1rm': {
      // Epley; a guide only, and less reliable above about 12 reps.
      const v = max((s) => (s.loadKg && s.reps ? s.loadKg * (1 + s.reps / 30) : 0))
      return v && Math.round(v * 10) / 10
    }
    case 'volume':
      return sum((s) => (s.loadKg ?? 0) * (s.reps ?? 0))
    case 'reps':
      return sum((s) => s.reps ?? 0)
    case 'hold':
      return max((s) => s.holdSec ?? 0)
    case 'minutes': {
      const v = ((entry.dose.timeSec ?? 0) * entry.dose.sets) / 60
      return entry.state === 'done' && v ? Math.round(v * 10) / 10 : undefined
    }
    case 'metres':
      return entry.state === 'done' ? (entry.dose.distanceM ?? 0) * entry.dose.sets || undefined : undefined
  }
}

/** Keep long pain series readable: daily up to 100 days, then the weekly or monthly highest. */
export function thin(points: { date: IsoDate; value: number }[], from: IsoDate, today: IsoDate) {
  const span = daysBetween(from, today)
  const inRange = points.filter((p) => p.date >= from && p.date <= today).sort((a, b) => a.date.localeCompare(b.date))
  if (span <= 100) return { points: inRange, unit: 'day' as const }
  const startOf = span <= 800 ? weekStart : monthStart
  const map = new Map<IsoDate, number>()
  for (const p of inRange) map.set(startOf(p.date), Math.max(map.get(startOf(p.date)) ?? 0, p.value))
  return {
    points: [...map].map(([date, value]) => ({ date, value })),
    unit: span <= 800 ? ('week' as const) : ('month' as const),
  }
}

export function fmtMinutes(min: number): string {
  const m = Math.round(min)
  if (m < 60) return `${m} min`
  return m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} h`
}
