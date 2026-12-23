import { doneEntries } from './body'
import { addDays, dayIndex, daysBetween, localDate, weekStart } from './dates'
import { performed } from './dose'
import { dueTests, position, resultsFor, worstSide } from './gates'
import { measure, metricsFor, type MetricId, type RangeId } from './trends'
import type { AreaId, CheckIn, Entry, Exercise, IsoDate, Path, PathMove, Plan, Session, Site, Step, Test, World } from './types'

/**
 * What changed between two equal periods. These rules state facts and never
 * causes: pain is shown beside training, not explained by it.
 */
export interface Span {
  from: IsoDate
  to: IsoDate
}
export interface Period extends Span {
  /** The equal period before. "All" has none and compares with the start. */
  prev?: Span
}
const DAYS: Record<Exclude<RangeId, 'all'>, number> = { '4w': 28, '3m': 91, '1y': 364 }
export function periodOf(range: RangeId, today: IsoDate, first?: IsoDate): Period {
  if (range === 'all') return { from: first ?? today, to: today }
  const from = addDays(today, 1 - DAYS[range])
  return { from, to: today, prev: { from: addDays(from, -DAYS[range]), to: addDays(from, -1) } }
}
const within = (d: IsoDate, s: Span) => d >= s.from && d <= s.to
/** Enough history to compare totals: records cover at least half of the earlier period. */
export const covered = (prev: Span | undefined, first?: IsoDate): prev is Span =>
  !!prev && !!first && daysBetween(first, prev.to) + 1 >= (daysBetween(prev.from, prev.to) + 1) / 2

/** "early" means there is not enough to compare yet. */
export type Change = 'better' | 'steady' | 'slipping' | 'early'

// ---- Exercises ----

export interface Point {
  date: IsoDate
  value: number
}
export interface ExerciseTrend {
  exercise: Exercise
  area: AreaId
  metric: MetricId
  points: Point[]
  change: Change
  /** Typical value before and now. */
  before?: number
  now: number
  /** Relative change; positive is up. */
  shift: number
  /** Time and distance follow the plan, so they are shown but not judged. */
  planLed: boolean
  /** Times it was reduced for the body; these are not compared. */
  eased: number
}
export const NEEDED = 4
/** Changes smaller than this count as steady. */
const NOISE: Record<MetricId, number> = { load: 0.02, e1rm: 0.03, volume: 0.05, reps: 0.05, hold: 0.05, minutes: 0.05, metres: 0.05 }

const round = (v: number) => Math.round(v * 10) / 10
export function median(values: number[]): number {
  const s = values.toSorted((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

/** Weight when the reps or holds stay the same; otherwise the number that covers both. */
function mainMetric(ex: Exercise, entries: Entry[]): MetricId {
  const all = metricsFor(ex, entries)
  if (!all.includes('load')) return all[0]
  const key = ex.log === 'hold' ? 'holdSec' : 'reps'
  const amounts = new Set(entries.map((e) => Math.max(0, ...performed(e).map((s) => s[key] ?? 0))))
  if (amounts.size === 1) return 'load'
  return ex.log === 'hold' ? 'hold' : 'e1rm'
}

/** Compares the typical recent sessions with the typical ones before; one odd day does not decide. */
export function compare(points: Point[], period: Period, noise: number): Pick<ExerciseTrend, 'change' | 'before' | 'now' | 'shift'> {
  const cur = points.filter((p) => within(p.date, period)).map((p) => p.value)
  const old = period.prev ? points.filter((p) => within(p.date, period.prev!)).map((p) => p.value) : []
  let base: number[]
  let recent: number[]
  if (old.length >= 2 && cur.length >= 2) {
    base = old.slice(-3)
    recent = cur.slice(-3)
  } else if (cur.length >= NEEDED) {
    const n = Math.min(3, cur.length >> 1)
    base = cur.slice(0, n)
    recent = cur.slice(-n)
  } else return { change: 'early', now: cur.at(-1) ?? 0, shift: 0 }
  const [a, b] = [median(base), median(recent)]
  const shift = a ? (b - a) / a : 0
  return { change: Math.abs(shift) < noise ? 'steady' : shift > 0 ? 'better' : 'slipping', before: round(a), now: round(b), shift }
}

const easedEntry = (e: Entry) => e.call === 'change' && !e.overridden

export function exerciseTrends(sessions: Session[], period: Period, w: Pick<World, 'exercises' | 'paths' | 'plan'>): ExerciseTrend[] {
  const from = period.prev?.from ?? period.from
  const logs = new Map<string, { date: IsoDate; area: AreaId; entry: Entry }[]>()
  for (const s of sessions) {
    if (s.status !== 'done' || s.date < from || s.date > period.to) continue
    for (const entry of doneEntries(s)) {
      const list = logs.get(entry.exerciseId)
      const log = { date: s.date, area: s.area, entry }
      if (list) list.push(log)
      else logs.set(entry.exerciseId, [log])
    }
  }
  const planned = plannedAreas(w.plan)
  const out: ExerciseTrend[] = []
  for (const [id, all] of logs) {
    const exercise = w.exercises.get(id)
    if (!exercise || exercise.log === 'tick') continue
    let used = all.filter((l) => !easedEntry(l.entry))
    const metric = mainMetric(exercise, used.map((l) => l.entry))
    // Totals depend on the job: a warm-up walk is not a recovery walk.
    if (metric === 'reps' || metric === 'minutes' || metric === 'metres') {
      const main = commonest(used.map((l) => l.entry.section))
      used = used.filter((l) => l.entry.section === main)
    }
    const byDay = new Map<IsoDate, number>()
    for (const l of used) {
      const v = measure(l.entry, metric)
      if (v != null) byDay.set(l.date, Math.max(byDay.get(l.date) ?? 0, v))
    }
    const points = [...byDay].map(([date, value]) => ({ date, value })).sort((a, b) => a.date.localeCompare(b.date))
    const cur = points.filter((p) => within(p.date, period))
    if (!cur.length) continue
    out.push({
      exercise,
      area: w.paths.find((p) => p.id === exercise.pathId)?.area ?? planned.get(id) ?? all.at(-1)!.area,
      metric,
      points: cur,
      ...compare(points, period, NOISE[metric]),
      planLed: exercise.log === 'time' || exercise.log === 'distance',
      eased: all.filter((l) => easedEntry(l.entry) && within(l.date, period)).length,
    })
  }
  return out.sort((a, b) => a.exercise.name.localeCompare(b.exercise.name))
}
function commonest(list: string[]): string | undefined {
  const n = new Map<string, number>()
  for (const x of list) n.set(x, (n.get(x) ?? 0) + 1)
  return [...n].sort((a, b) => b[1] - a[1])[0]?.[0]
}
function plannedAreas(plan: Plan): Map<string, AreaId> {
  const out = new Map<string, AreaId>()
  for (const s of plan.days.flat()) for (const i of s.items) if (!out.has(i.exerciseId)) out.set(i.exerciseId, s.area)
  return out
}

/** Main lifts and engine work of the current plan, planned path work, and anything starred. A star always wins. */
export function keyExercises(w: Pick<World, 'exercises' | 'plan'>): Set<string> {
  const out = new Set<string>()
  for (const s of w.plan.days.flat())
    for (const i of s.items) {
      const ex = w.exercises.get(i.exerciseId)
      const main = i.section === 'Main' || (s.area === 'engine' && !/^(warm-up|cool-down)$/i.test(i.section))
      if (ex && ex.log !== 'tick' && (main || ex.pathId)) out.add(ex.id)
    }
  for (const ex of w.exercises.values()) {
    if (ex.key === true) out.add(ex.id)
    if (ex.key === false) out.delete(ex.id)
  }
  return out
}

// ---- Tests ----

export interface TestTrend {
  test: Test
  area: AreaId
  /** "early" also covers a test without a new result in this period. */
  change: Change
  before?: number
  now?: number
  results: number
  isNew: boolean
  due: boolean
}
export function testArea(t: Test, paths: Path[]): AreaId {
  if (t.area) return t.area
  return paths.find((p) => p.steps.some((s) => s.gate.some((r) => r.type === 'test' && r.testId === t.id)))?.area ?? 'movement'
}
export function testTrends(period: Period, w: Pick<World, 'tests' | 'results' | 'paths'>, today: IsoDate): TestTrend[] {
  const due = new Set(dueTests(w, today).map((d) => d.test.id))
  return w.tests.map((test) => {
    const all = resultsFor(test.id, w.results).filter((r) => r.date <= period.to && [r.value, r.left, r.right].some((v) => v != null))
    const last = all.at(-1)
    const isNew = !!last && last.date >= period.from
    const row = { test, area: testArea(test, w.paths), results: all.length, isNew, due: due.has(test.id), now: last && worstSide(last, test.better) }
    // The result in force when the period began, or the first one in it.
    const base = all.filter((r) => r.date < period.from).at(-1) ?? all[0]
    if (!last || !base || base === last || !isNew) return { ...row, change: 'early' }
    const before = worstSide(base, test.better)
    const gain = round((row.now! - before) * (test.better === 'higher' ? 1 : -1))
    return { ...row, before, change: gain === 0 || Math.abs(gain) < test.noise ? 'steady' : gain > 0 ? 'better' : 'slipping' }
  })
}

// ---- Body ----

export interface Mornings {
  over: number
  days: number
}
export interface SiteTrend {
  site: Site
  now: Mornings
  before?: Mornings
  worst?: number
  change: Change
  /** Above the limit on at least a quarter of the mornings, whatever happened before. */
  high: boolean
}
const overLimit = (c: CheckIn, s: Site) => c.red.includes(s.id) || (c.scores[s.id] ?? 0) > s.okUpTo
/** A week of scores on both sides is the least that can be compared. */
const WEEK = 7
export function siteTrends(checkIns: CheckIn[], period: Period, sites: Site[]): SiteTrend[] {
  return sites.filter((s) => s.active).map((site) => {
    const count = (span: Span): Mornings => {
      const list = checkIns.filter((c) => within(c.date, span) && (c.scores[site.id] != null || c.red.includes(site.id)))
      return { days: list.length, over: list.filter((c) => overLimit(c, site)).length }
    }
    const now = count(period)
    const old = period.prev && count(period.prev)
    const before = old && old.days >= WEEK ? old : undefined
    const scores = checkIns.filter((c) => within(c.date, period)).map((c) => c.scores[site.id]).filter((v) => v != null)
    let change: Change = 'early'
    if (now.days >= WEEK && before) {
      const diff = now.over / now.days - before.over / before.days
      change = Math.abs(diff) < 0.1 || Math.abs(now.over - before.over) < 2 ? 'steady' : diff > 0 ? 'slipping' : 'better'
    }
    return { site, now, before, worst: scores.length ? Math.max(...scores) : undefined, change, high: now.days >= WEEK && now.over / now.days >= 0.25 }
  })
}

// ---- Consistency and time ----

export interface Consistency {
  planned: number
  done: number
  /** Not done on a morning with a site above its limit. */
  sore: number
  missed: number
  /** Sessions outside the plan. */
  extra: number
}
export function consistency(sessions: Session[], checkIns: CheckIn[], span: Span, w: Pick<World, 'plans' | 'sites'>, today: IsoDate): Consistency {
  const out: Consistency = { planned: 0, done: 0, sore: 0, missed: 0, extra: 0 }
  const sites = w.sites.filter((s) => s.active)
  const soreDays = new Set(checkIns.filter((c) => sites.some((s) => overLimit(c, s))).map((c) => c.date))
  const done = new Map<string, IsoDate[]>()
  for (const s of sessions) {
    if (s.status !== 'done') continue
    if (!s.planSessionId) {
      if (within(s.date, span)) out.extra += 1
      continue
    }
    const key = `${s.planSessionId} ${weekStart(s.date)}`
    done.set(key, [...(done.get(key) ?? []), s.date])
  }
  const starts = w.plans.map((plan) => ({ plan, from: localDate(new Date(plan.createdAt)) }))
  if (!starts.length) return out
  let i = 0
  for (let d = span.from > starts[0].from ? span.from : starts[0].from; d <= span.to; d = addDays(d, 1)) {
    while (starts[i + 1] && starts[i + 1].from <= d) i += 1
    const { days } = starts[i].plan
    for (const ps of days[dayIndex(d)]) {
      // The same day, or moved to a day of the week that did not plan it.
      const isDone = (done.get(`${ps.id} ${weekStart(d)}`) ?? []).some((x) => x === d || !days[dayIndex(x)].some((p) => p.id === ps.id))
      // Today is not over yet.
      if (!isDone && d >= today) continue
      out.planned += 1
      if (isDone) out.done += 1
      else if (soreDays.has(d)) out.sore += 1
      else out.missed += 1
    }
  }
  return out
}

/** Average training minutes a week, counted from the first record. */
export function weeklyMinutes(sessions: Session[], span: Span, first?: IsoDate, area?: AreaId): number {
  const from = first && first > span.from ? first : span.from
  const days = Math.max(7, daysBetween(from, span.to) + 1)
  const total = sessions
    .filter((s) => s.status === 'done' && within(s.date, span) && (!area || s.area === area))
    .reduce((n, s) => n + s.minutes + (s.filmMin ?? 0), 0)
  return (total / days) * 7
}

// ---- Steps ----

export interface EarnedStep {
  path: Path
  step: Step
  date: IsoDate
}
/** Steps moved up to in the period and still held, newest first. */
export function stepsEarned(period: Span, paths: Path[], moves: PathMove[]): EarnedStep[] {
  return paths
    .flatMap((path) => {
      const at = position(path, moves).index
      const seen = new Map<string, EarnedStep>()
      for (const m of moves) {
        const i = path.steps.findIndex((s) => s.id === m.stepId)
        if (m.pathId !== path.id || m.back || m.id.startsWith('start-') || !within(m.date, period) || i < 1 || i > at) continue
        const old = seen.get(m.stepId)
        if (!old || old.date > m.date) seen.set(m.stepId, { path, step: path.steps[i], date: m.date })
      }
      return [...seen.values()]
    })
    .sort((a, b) => b.date.localeCompare(a.date))
}

// ---- The summary ----

export interface Trends {
  period: Period
  /** Totals can be compared with the earlier period. */
  comparable: boolean
  exercises: ExerciseTrend[]
  key: Set<string>
  tests: TestTrend[]
  sites: SiteTrend[]
  steps: EarnedStep[]
}
export type Highlight = { good: boolean } & (
  | { kind: 'site'; trend: SiteTrend }
  | { kind: 'test'; trend: TestTrend }
  | { kind: 'exercise'; trend: ExerciseTrend }
  | { kind: 'step'; trend: EarnedStep }
)
const MOST = 5
/** What moved, attention first. Improvements always keep two places. */
export function highlights(t: Trends): Highlight[] {
  const judged = t.exercises.filter((e) => t.key.has(e.exercise.id) && !e.planLed).toSorted((a, b) => Math.abs(b.shift) - Math.abs(a.shift))
  const bad: Highlight[] = [
    ...t.sites.filter((s) => s.change === 'slipping' || (s.high && s.change !== 'better')).toSorted((a, b) => b.now.over - a.now.over).map((trend): Highlight => ({ good: false, kind: 'site', trend })),
    ...t.tests.filter((x) => x.change === 'slipping').map((trend): Highlight => ({ good: false, kind: 'test', trend })),
    ...judged.filter((e) => e.change === 'slipping').map((trend): Highlight => ({ good: false, kind: 'exercise', trend })),
  ]
  // The latest step of each path; the area pages list the others.
  const steps = t.steps.filter((s, i) => t.steps.findIndex((x) => x.path.id === s.path.id) === i).slice(0, 2)
  const good: Highlight[] = [
    ...steps.map((trend): Highlight => ({ good: true, kind: 'step', trend })),
    ...t.tests.filter((x) => x.change === 'better').map((trend): Highlight => ({ good: true, kind: 'test', trend })),
    ...t.sites.filter((s) => s.change === 'better').map((trend): Highlight => ({ good: true, kind: 'site', trend })),
    ...judged.filter((e) => e.change === 'better').map((trend): Highlight => ({ good: true, kind: 'exercise', trend })),
  ]
  const shown = bad.slice(0, MOST - Math.min(2, good.length))
  return [...shown, ...good.slice(0, MOST - shown.length)]
}

export interface AreaSummary {
  better: number
  steady: number
  slipping: number
  early: number
  due: number
}
export function areaSummary(t: Trends, area: AreaId): AreaSummary {
  const out: AreaSummary = { better: 0, steady: 0, slipping: 0, early: 0, due: 0 }
  for (const e of t.exercises) if (e.area === area && !e.planLed && t.key.has(e.exercise.id)) out[e.change] += 1
  for (const x of t.tests) {
    if (x.area !== area) continue
    if (x.isNew && x.change !== 'early') out[x.change] += 1
    if (x.due) out.due += 1
  }
  return out
}

/** "19 → 21 kg", or one number when it did not move. */
export function changeText(before: number | undefined, now: number, unit: string): string {
  const u = unit === '°' ? '°' : ` ${unit}`
  return before == null || before === now ? `${now}${u}` : `${before} → ${now}${u}`
}
