import type { IsoDate } from './types'

const pad = (n: number) => String(n).padStart(2, '0')

/** The calendar date where the person is. "Next morning" is a local idea. */
export function localDate(d: Date = new Date()): IsoDate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function timeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone
}

// Date strings are handled as UTC midnights, so daylight saving cannot shift them.
const toUtc = (iso: IsoDate) => {
  const [y, m, d] = iso.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}
const fromUtc = (ms: number): IsoDate => new Date(ms).toISOString().slice(0, 10)

export const addDays = (iso: IsoDate, days: number): IsoDate => fromUtc(toUtc(iso) + days * 86_400_000)
/** Days from a to b; positive when b is later. */
export const daysBetween = (a: IsoDate, b: IsoDate): number =>
  Math.round((toUtc(b) - toUtc(a)) / 86_400_000)
/** 0 = Monday … 6 = Sunday. */
export const dayIndex = (iso: IsoDate): number => (new Date(toUtc(iso)).getUTCDay() + 6) % 7
export const weekStart = (iso: IsoDate): IsoDate => addDays(iso, -dayIndex(iso))
export const monthStart = (iso: IsoDate): IsoDate => `${iso.slice(0, 7)}-01`
export function addMonths(iso: IsoDate, n: number): IsoDate {
  const [y, m] = iso.split('-').map(Number)
  return fromUtc(Date.UTC(y, m - 1 + n, 1))
}

export const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const
export const DAY_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const

const format = (iso: IsoDate, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-CA', { ...o, timeZone: 'UTC' }).format(new Date(toUtc(iso)))
export const fmtDay = (iso: IsoDate) => format(iso, { day: 'numeric', month: 'short' })
export const fmtFull = (iso: IsoDate) => format(iso, { weekday: 'long', day: 'numeric', month: 'long' })
export const fmtDated = (iso: IsoDate) => format(iso, { day: 'numeric', month: 'short', year: 'numeric' })
export const fmtMonth = (iso: IsoDate) => format(iso, { month: 'long', year: 'numeric' })
export const fmtMonthShort = (iso: IsoDate) => format(iso, { month: 'short' })

export function relativeDay(iso: IsoDate, today: IsoDate): string {
  const n = daysBetween(iso, today)
  if (n === 0) return 'today'
  if (n === 1) return 'yesterday'
  if (n === -1) return 'tomorrow'
  return n > 0 ? `${n} days ago` : `in ${-n} days`
}
