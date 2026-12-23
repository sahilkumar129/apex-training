import { describe, expect, it } from 'vitest'
import { L_SHOULDER } from '../seed/body'
import { makeWorld, session } from '../test/world'
import { triggers } from './body'
import { performed } from './dose'
import { addPain, finishSession, notedPeaks, sections, startSession, tickSection } from './session'
import { pauseTimer, resumeTimer, rounds, skipSegment, viewTimer, type Timer } from './timer'
import { buckets, measure, metricsFor, rangeStart, thin } from './trends'

const w = makeWorld()
const NOW = new Date('2026-03-08T23:30:00.000Z') // Monday 05:00 in India

describe('a session', () => {
  const s = startSession('s1', w.plan.days[0][0], '2026-03-09', NOW, w, new Map([['row', 12]]), 'gym')
  it('starts with the plan, the last weights and the time zone', () => {
    expect(s).toMatchObject({ date: '2026-03-09', tz: Intl.DateTimeFormat().resolvedOptions().timeZone, status: 'live', planSessionId: 'strength-1' })
    expect(s.entries.find((e) => e.exerciseId === 'row')!.dose.loadKg).toBe(12)
    expect(sections(s).map((x) => [x.name, x.tick])).toEqual([['Preparation', true], ['Mobility', true], ['Activation', false], ['Main', false], ['Accessory', false]])
  })
  it('ticks a section but leaves held work alone', () => {
    const held = { ...s, entries: s.entries.map((e) => (e.id === 'open-book' ? { ...e, state: 'held' as const } : e)) }
    const t = tickSection(held, 'Mobility', true)
    expect(t.entries.find((e) => e.id === 'open-book')!.state).toBe('held')
    expect(t.entries.filter((e) => e.section === 'Mobility' && e.state === 'done')).toHaveLength(3)
  })
  it('finishes with what was done and keeps its first end time', () => {
    const f = finishSession(tickSection(s, 'Main', true), { minutes: 80, peak: { [L_SHOULDER]: 2 } }, NOW)
    expect(f.entries.filter((e) => e.state === 'done')).toHaveLength(4)
    expect(f.entries.some((e) => e.state === 'open')).toBe(false)
    expect(finishSession(f, { minutes: 70, peak: {} }, new Date()).endedAt).toBe(f.endedAt)
  })
  it('collects pain notes per site', () => {
    const e = addPain(addPain(s.entries[0], { siteId: L_SHOULDER, score: 4 }), { siteId: L_SHOULDER, score: 3 })
    expect(e.pain).toEqual([{ siteId: L_SHOULDER, score: 3 }])
    const x = { ...s, entries: [e] }
    expect(notedPeaks(x)).toEqual({ [L_SHOULDER]: 3 })
    expect(triggers(L_SHOULDER, [x, x])[0]).toMatchObject({ times: 2, worst: 3 })
  })
})

describe('timers', () => {
  const t: Timer = { title: 'Intervals', segments: rounds(2, 60, 30), startedAt: 1000 }
  it('derive everything from the start time', () => {
    expect(t.segments.map((s) => s.sec)).toEqual([60, 30, 60])
    expect(viewTimer(t, 1000)).toMatchObject({ index: 0, left: 60, done: false })
    expect(viewTimer(t, 1000 + 75_000)).toMatchObject({ index: 1, left: 15, label: 'Easy' })
    expect(viewTimer(t, 1000 + 151_000).done).toBe(true)
  })
  it('pause, resume and skip', () => {
    const p = pauseTimer(t, 11_000)
    expect(viewTimer(p, 500_000).left).toBe(50)
    expect(viewTimer(resumeTimer(p, 500_000), 510_000).left).toBe(40)
    expect(viewTimer(skipSegment(t, 11_000), 11_000)).toMatchObject({ index: 1, left: 30 })
  })
})

describe('trends', () => {
  it('group minutes by week, month or year', () => {
    const list = [session('2026-03-09', ['row'], { minutes: 40, filmMin: 5 }), session('2026-03-15', ['walk'], { area: 'engine' }), session('2026-03-16', ['row'], { status: 'skipped' })]
    const weeks = buckets(list, '4w', '2026-03-18')
    expect(weeks).toHaveLength(4)
    expect(weeks[2]).toMatchObject({ start: '2026-03-09', total: 75, minutes: { athletic: 45, engine: 30 } })
    expect(weeks[3].total).toBe(0)
    expect(buckets(list, '1y', '2026-03-18')).toHaveLength(12)
    expect(buckets(list, 'all', '2030-03-18', '2026-03-09').map((b) => b.label)).toEqual(['2026', '2027', '2028', '2029', '2030'])
    expect(rangeStart('all', '2030-01-01', '2026-01-01')).toBe('2026-01-01')
  })
  it('measure exercises', () => {
    const e = session('2026-03-09', ['row'], {}, { dose: { sets: 2, reps: 10, loadKg: 20 }, sets: [{ reps: 10, loadKg: 20 }, { reps: 8, loadKg: 24 }] }).entries[0]
    expect(performed(e)).toHaveLength(2)
    expect(metricsFor(w.exercises.get('row')!, [e])).toEqual(['load', 'e1rm', 'volume', 'reps'])
    expect([measure(e, 'load'), measure(e, 'e1rm'), measure(e, 'volume'), measure(e, 'reps')]).toEqual([24, 30.4, 392, 18])
    expect(measure({ ...e, state: 'skipped' }, 'load')).toBeUndefined()
  })
  it('thin long series by keeping the highest value', () => {
    const points = Array.from({ length: 14 }, (_, i) => ({ date: `2026-03-${String(i + 2).padStart(2, '0')}`, value: i === 3 ? 6 : 1 }))
    expect(thin(points, '2026-01-01', '2026-03-20').points).toHaveLength(14)
    expect(thin(points, '2025-01-01', '2026-03-20').points.map((p) => p.value)).toEqual([6, 1])
  })
})
