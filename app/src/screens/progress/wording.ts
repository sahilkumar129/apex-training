import { changeText, NEEDED, type Change, type Consistency, type ExerciseTrend, type SiteTrend, type TestTrend } from '../../core/progress'
import { fmtMinutes, METRICS, type RangeId } from '../../core/trends'

const LONG: Record<RangeId, string> = { '4w': '4 weeks', '3m': '3 months', '1y': 'year', all: '' }
/** What the changes on the screen are measured against. */
export function basisText(range: RangeId, comparable: boolean): string {
  if (range === 'all') return 'Exercises and tests are compared with where you started.'
  return comparable ? `Compared with the ${LONG[range]} before.` : 'Not enough earlier history yet, so changes are measured inside this period.'
}

export const WORDS: Record<Change, string> = { better: 'Better', steady: 'Steady', slipping: 'Slipping', early: 'Too early' }
/** For time and distance, which follow the plan. */
export const PLAN_WORDS: Record<Change, string> = { better: 'More', steady: 'Same', slipping: 'Less', early: 'Too early' }

export function exerciseDetail(t: ExerciseTrend): string {
  const n = t.points.length
  const eased = t.eased ? ` · reduced ${t.eased} ${t.eased === 1 ? 'time' : 'times'}` : ''
  return t.change === 'early' ? `${METRICS[t.metric].name} · ${Math.min(n, NEEDED)} of ${NEEDED} sessions${eased}` : `${METRICS[t.metric].name} · ${n} ${n === 1 ? 'session' : 'sessions'}${eased}`
}
/** Small differences are not shown as a change. */
export const exerciseValue = (t: ExerciseTrend) => changeText(t.change === 'steady' ? undefined : t.before, t.now, METRICS[t.metric].unit)
export const testValue = (t: TestTrend) => (t.now == null ? undefined : changeText(t.change === 'steady' ? undefined : t.before, t.now, t.test.unit))

export const ofDays = (m: { over: number; days: number }) => `${m.over} of ${m.days}`
export function siteDetail(s: SiteTrend): string {
  const was = s.before ? `, was ${ofDays(s.before)}` : ''
  const what = s.change === 'slipping' ? 'Above its limit on more mornings' : s.change === 'better' ? 'Above its limit on fewer mornings' : 'Often above its limit'
  return what + was
}

export function restText(c: Consistency): string {
  return [
    c.sore ? `${c.sore} not done on a sore morning` : '',
    c.missed ? `${c.missed} missed` : '',
    c.extra ? `${c.extra} extra` : '',
  ].filter(Boolean).join(' · ')
}
export const perWeek = (now: number, before?: number) =>
  !now && !before ? 'No training in this period' : `${fmtMinutes(now)} a week${before != null ? `, was ${fmtMinutes(before)}` : ''}`
