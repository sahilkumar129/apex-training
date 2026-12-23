import { describe, expect, it } from 'vitest'
import { KNEE, L_SHOULDER } from '../seed/body'
import { checkIn, makeWorld, session } from '../test/world'
import { addDays } from './dates'
import {
  areaSummary, compare, consistency, covered, exerciseTrends, highlights, keyExercises, periodOf, siteTrends, stepsEarned, testArea, testTrends, weeklyMinutes,
  type Trends,
} from './progress'
import type { TestResult } from './types'

const TODAY = '2026-03-22' // a Sunday
const P = periodOf('4w', TODAY)
const ago = (n: number) => addDays(TODAY, -n)
const pts = (...v: [number, number][]) => v.map(([n, value]) => ({ date: ago(n), value }))
const row = (n: number, loadKg: number, reps = 8, extra = {}) => session(ago(n), ['row'], { area: 'strength' }, { dose: { sets: 2, reps, loadKg }, ...extra })
const trend = (...s: ReturnType<typeof session>[]) => exerciseTrends(s, P, makeWorld())[0]

describe('periods', () => {
  it('compares equal lengths that touch', () => {
    expect(P).toEqual({ from: '2026-02-23', to: TODAY, prev: { from: '2026-01-26', to: '2026-02-22' } })
    expect(periodOf('all', TODAY, '2025-01-01')).toEqual({ from: '2025-01-01', to: TODAY })
  })
  it('needs records for half of the earlier period', () => {
    expect(covered(P.prev, '2026-02-09')).toBe(true)
    expect(covered(P.prev, '2026-02-10')).toBe(false)
    expect(covered(P.prev, undefined)).toBe(false)
  })
})

describe('exercise trends', () => {
  it('compares with the period before', () => {
    expect(compare(pts([40, 20], [35, 20], [30, 21], [10, 22], [5, 23], [1, 23]), P, 0.02)).toMatchObject({ change: 'better', before: 20, now: 23 })
  })
  it('is not moved by one odd day', () => {
    expect(compare(pts([40, 20], [35, 20], [30, 20], [10, 20], [5, 20], [1, 30]), P, 0.02).change).toBe('steady')
  })
  it('compares inside the period when there is no earlier one, from four sessions', () => {
    expect(compare(pts([20, 20], [15, 20], [10, 22]), P, 0.02).change).toBe('early')
    expect(compare(pts([20, 20], [15, 20], [10, 22], [5, 22]), P, 0.02)).toMatchObject({ change: 'better', before: 20, now: 22 })
    expect(compare(pts([20, 22], [15, 22], [10, 20], [5, 20]), P, 0.02).change).toBe('slipping')
  })
  it('uses weight at equal reps and the estimated max when reps change', () => {
    expect(trend(row(20, 20), row(15, 20), row(10, 22), row(5, 22))).toMatchObject({ metric: 'load', change: 'better', before: 20, now: 22 })
    expect(trend(row(20, 20, 6), row(15, 20, 6), row(10, 20, 10), row(5, 20, 10))).toMatchObject({ metric: 'e1rm', change: 'better' })
  })
  it('leaves out work that was reduced for the body, unless the plan was kept', () => {
    const t = trend(row(20, 20), row(15, 20), row(10, 20), row(5, 20), row(2, 10, 8, { call: 'change' }), row(1, 10, 8, { call: 'change' }))
    expect(t).toMatchObject({ change: 'steady', eased: 2, now: 20 })
    expect(trend(row(20, 20), row(15, 20), row(10, 10, 8, { call: 'change', overridden: true }), row(5, 10, 8, { call: 'change', overridden: true })).change).toBe('slipping')
  })
  it('does not mix a warm-up walk with a recovery walk', () => {
    const walk = (n: number, min: number, section: string) => session(ago(n), ['walk'], { area: 'engine' }, { section, dose: { sets: 1, timeSec: min * 60 } })
    const t = trend(walk(22, 10, 'Warm-up'), walk(21, 25, 'Recovery'), walk(14, 25, 'Recovery'), walk(8, 10, 'Warm-up'), walk(7, 25, 'Recovery'), walk(1, 25, 'Recovery'))
    expect(t).toMatchObject({ change: 'steady', now: 25, planLed: true })
  })
  it('follows main lifts, engine work and paths, and lets a star decide', () => {
    const w = makeWorld()
    const key = keyExercises(w)
    for (const id of ['row', 'steep-walk', 'raised-pike', 'calf-raise']) expect(key.has(id)).toBe(true)
    for (const id of ['walk', 'chin-nod', 'pallof', 'prep-holds']) expect(key.has(id)).toBe(false)
    w.exercises.set('row', { ...w.exercises.get('row')!, key: false })
    w.exercises.set('pallof', { ...w.exercises.get('pallof')!, key: true })
    expect(keyExercises(w).has('row')).toBe(false)
    expect(keyExercises(w).has('pallof')).toBe(true)
  })
})

describe('test trends', () => {
  const r = (testId: string, n: number, v: Partial<TestResult>): TestResult => ({ id: `${testId}${n}`, testId, date: ago(n), ...v })
  const of = (id: string, ...results: TestResult[]) => testTrends(P, makeWorld({ results }), TODAY).find((t) => t.test.id === id)!
  it('compares the weaker side with the result before the period', () => {
    expect(of('leg-raise-passive', r('leg-raise-passive', 60, { left: 70, right: 70 }), r('leg-raise-passive', 30, { left: 78, right: 80 }), r('leg-raise-passive', 2, { left: 90, right: 86 })))
      .toMatchObject({ change: 'better', before: 78, now: 86, due: false })
  })
  it('respects the margin of error and tests where lower is better', () => {
    expect(of('leg-raise-passive', r('leg-raise-passive', 30, { left: 78, right: 78 }), r('leg-raise-passive', 2, { left: 82, right: 82 })).change).toBe('steady')
    expect(of('wall-gap', r('wall-gap', 30, { value: 8 }), r('wall-gap', 2, { value: 5 })).change).toBe('better')
  })
  it('has nothing to say about one result, or none in this period', () => {
    expect(of('wall-gap', r('wall-gap', 2, { value: 5 }))).toMatchObject({ change: 'early', isNew: true })
    expect(of('wall-gap', r('wall-gap', 70, { value: 8 }), r('wall-gap', 40, { value: 5 }))).toMatchObject({ change: 'early', isNew: false, due: true })
  })
  it('finds the area from the path that uses the test', () => {
    const w = makeWorld()
    const area = (id: string) => testArea(w.tests.find((t) => t.id === id)!, w.paths)
    expect([area('pike-trunk'), area('step-down'), area('back-hold'), area('wall-gap')]).toEqual(['movement', 'athletic', 'strength', 'movement'])
  })
})

describe('body trends', () => {
  const days = (from: number, n: number, over: number) => Array.from({ length: n }, (_, i) => checkIn(ago(from + i), { [L_SHOULDER]: i < over ? 4 : 3 }))
  const shoulder = (...list: ReturnType<typeof days>) => siteTrends(list, P, makeWorld().sites).find((s) => s.site.id === L_SHOULDER)!
  it('counts mornings above the site’s own limit against the period before', () => {
    expect(shoulder(...days(0, 27, 6), ...days(28, 28, 1))).toMatchObject({ change: 'slipping', now: { over: 6, days: 27 }, before: { over: 1, days: 28 }, worst: 4, high: false })
    expect(shoulder(...days(0, 28, 0), ...days(28, 28, 5)).change).toBe('better')
    expect(shoulder(...days(0, 28, 2), ...days(28, 28, 1)).change).toBe('steady')
  })
  it('compares only from a week of scores, but still shows a site that is often high', () => {
    expect(shoulder(...days(0, 14, 5), ...days(28, 6, 0))).toMatchObject({ change: 'early', before: undefined, high: true })
  })
})

describe('consistency', () => {
  const w = makeWorld()
  const week = { from: '2026-03-16', to: TODAY }
  const planned = w.plan.days.flat().length
  const done = (date: string, planSessionId?: string) => session(date, ['row'], { planSessionId })
  it('separates missed sessions from those not done on a sore morning, and skips the rest of today', () => {
    const c = consistency([done('2026-03-16', 'strength-1'), done('2026-03-17')], [checkIn('2026-03-17', { [KNEE]: 4 })], week, w, TODAY)
    const [mon, tue, sun] = [0, 1, 6].map((d) => w.plan.days[d].length)
    expect(c).toEqual({ planned: planned - sun, done: 1, sore: tue, missed: planned - sun - tue - 1, extra: 1 })
    expect(mon).toBe(2)
  })
  it('counts a session moved to another day of the week', () => {
    expect(consistency([done('2026-03-19', 'strength-1')], [], week, w, TODAY).done).toBe(1)
    expect(consistency([done('2026-03-12', 'strength-1')], [], week, w, TODAY).done).toBe(0)
  })
  it('counts from the first plan only', () => {
    expect(consistency([], [], { from: '2025-12-01', to: '2026-01-11' }, w, TODAY).planned).toBe(13)
  })
  it('averages time from the first record', () => {
    const s = [session('2026-03-10', ['row'], { minutes: 60 }), session('2026-03-20', ['row'], { minutes: 80, filmMin: 20 })]
    expect(weeklyMinutes(s, P, '2026-03-09')).toBe(80)
  })
})

describe('summary', () => {
  const base = (): Trends => ({ period: P, comparable: true, exercises: [], key: new Set(['row']), tests: [], sites: [], steps: [] })
  it('counts steps that are still held, once', () => {
    const w = makeWorld()
    const path = w.paths.find((p) => p.id === 'coordination')!
    const move = (i: number, n: number, back = false) => ({ id: `m${n}`, pathId: path.id, stepId: path.steps[i].id, date: ago(n), at: `${ago(n)}T06:00:00.000Z`, back })
    expect(stepsEarned(P, w.paths, [...w.moves, move(1, 10), move(0, 8, true), move(1, 5), move(2, 4), move(1, 2, true)]).map((s) => [s.step.id, s.date])).toEqual([[path.steps[1].id, ago(10)]])
  })
  it('puts attention first and keeps room for two improvements', () => {
    const w = makeWorld()
    const sites = siteTrends(Array.from({ length: 14 }, (_, i) => checkIn(ago(i), Object.fromEntries(w.sites.map((s) => [s.id, 5])))), P, w.sites)
    const exercises = exerciseTrends([row(20, 20), row(15, 20), row(10, 22), row(5, 22)], P, w)
    const steps = [{ path: w.paths[0], step: w.paths[0].steps[1], date: ago(3) }]
    const t = { ...base(), sites, exercises, steps }
    expect(highlights(t).map((h) => [h.kind, h.good])).toEqual([['site', false], ['site', false], ['site', false], ['step', true], ['exercise', true]])
    expect(areaSummary(t, 'strength')).toEqual({ better: 1, steady: 0, slipping: 0, early: 0, due: 0 })
    const more = [0, 0, 1, 2].map((i) => ({ path: w.paths[i], step: w.paths[i].steps[1], date: ago(3) }))
    expect(highlights({ ...t, sites: [], steps: more }).filter((h) => h.kind === 'step')).toHaveLength(2)
    expect(highlights({ ...t, key: new Set() }).some((h) => h.kind === 'exercise')).toBe(false)
  })
})
