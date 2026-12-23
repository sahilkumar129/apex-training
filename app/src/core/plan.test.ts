import { describe, expect, it } from 'vitest'
import { checkIn, checkIns, makeWorld, session } from '../test/world'
import { L_SHOULDER } from '../seed/body'
import { addDays } from './dates'
import { compareDose, doseFor, fmtDose, halve } from './dose'
import { diffPlans, increaseWarnings, moveSession, removeItem, shiftItem, updateItem } from './plan'
import { checkPlan, weekCells } from './week'

const w = makeWorld()
const check = (days: typeof w.plan.days) => checkPlan({ days }, w.exercises, w.clearances, w.limits)

describe('the starting week', () => {
  it('passes its own rules', () => expect(check(w.plan.days)).toEqual([]))
  it('only refers to things that exist', () => {
    const steps = new Map(w.paths.map((p) => [p.id, new Set(p.steps.map((s) => s.id))]))
    const siteIds = new Set(w.sites.map((s) => s.id))
    for (const s of w.plan.days.flat()) {
      expect(new Set(s.items.map((i) => i.id)).size, s.title).toBe(s.items.length)
      for (const i of s.items) expect(w.exercises.has(i.exerciseId), i.exerciseId).toBe(true)
      for (const t of s.tickSections) expect(s.items.some((i) => i.section === t), `${s.title}: ${t}`).toBe(true)
    }
    for (const e of w.exercises.values()) {
      if (e.clearanceId) expect(w.clearances.has(e.clearanceId), e.id).toBe(true)
      if (e.pathId) expect(steps.has(e.pathId), e.id).toBe(true)
      for (const s of e.sites) expect(siteIds.has(s), e.id).toBe(true)
    }
    for (const p of w.paths)
      for (const s of p.steps) {
        for (const x of s.exerciseIds ?? []) expect(w.exercises.get(x)?.pathId, `${p.id}/${x}`).toBeDefined()
        expect(new Set(s.gate.map((g) => g.id)).size).toBe(s.gate.length)
        for (const g of s.gate) {
          if (g.type === 'clearance') expect(w.clearances.has(g.clearanceId), g.clearanceId).toBe(true)
          if (g.type === 'test') expect(w.tests.some((t) => t.id === g.testId), g.testId).toBe(true)
          if (g.type === 'step') expect(steps.get(g.pathId)?.has(g.stepId), g.stepId).toBe(true)
        }
      }
  })
  it('has the daily prep only on training days without a strength session', () => {
    const daysWith = (id: string) => w.plan.days.flatMap((d, i) => (d.some((s) => s.items.some((x) => x.exerciseId === id)) ? [i] : []))
    expect(daysWith('strength-warm-up')).toEqual([0, 2, 4])
    expect(daysWith('prep-mobility')).toEqual([1, 3, 5])
    expect(daysWith('prep-holds')).toEqual([1, 3, 5])
  })
  it('holds no planned dates', () => {
    expect(JSON.stringify([w.plan.days, w.paths, [...w.clearances.values()]])).not.toMatch(/20\d\d-\d\d/)
  })
})

describe('week rules', () => {
  it('finds impact and hamstring days that are too close, also around the weekend', () => {
    expect(check(moveSession(w.plan.days, 'rope-sat', 3)).map((i) => i.text)).toContain('Impact on Tuesday and Thursday: leave 3 days between them')
    expect(check(moveSession(w.plan.days, 'rope-tue', 0)).map((i) => i.text)).toContain('Impact on Saturday and Monday: leave 3 days between them')
    expect(check(moveSession(w.plan.days, 'strength-3', 3)).some((i) => i.text.startsWith('Hamstring work on Wednesday and Thursday'))).toBe(true)
  })
  it('blocks uncleared exercises', () => {
    const days = updateItem(w.plan.days, 'rope-sat', 'rope-flow', { exerciseId: 'double-unders' })
    expect(check(days)).toContainEqual({ text: 'Double-unders is not cleared yet', blocking: true })
  })
  it('shows past days as missed without moving them on', () => {
    const plans = [{ ...w.plan, createdAt: '2026-03-01T06:00:00.000Z' }]
    const done = session('2026-03-09', ['row'], { planSessionId: 'strength-1' })
    const cells = weekCells('2026-03-11', '2026-03-11', plans, [done])
    expect(cells[0].missed.map((s) => s.id)).toEqual(['pike-mon'])
    expect(cells[1].missed).toHaveLength(2)
    expect(cells[2].planned.map((s) => s.id)).toEqual(['strength-2', 'pike-wed'])
    // Before the first plan nothing was missed.
    expect(weekCells('2026-02-10', '2026-03-11', plans, [])[0].missed).toEqual([])
  })
})

describe('plan changes', () => {
  it('describes them in words and marks increases', () => {
    const item = w.plan.days[1][0].items.find((i) => i.id === 'calf-raise')!
    let days = updateItem(w.plan.days, 'rope-tue', 'calf-raise', { dose: { ...item.dose, reps: 15 } })
    days = removeItem(days, 'rope-tue', 'tib-raise')
    expect(diffPlans(w.plan, { days }, w.exercises, 2)).toEqual([
      { text: 'Standing calf raise: 3 × 12 → 3 × 15', more: true },
      { text: 'Shin raise removed from Rope and lower-leg strength', more: false },
    ])
    expect(w.plan.days[1][0].items.find((i) => i.id === 'calf-raise')!.dose.reps).toBe(12)
  })
  it('reports a moved session once', () => {
    expect(diffPlans(w.plan, { days: moveSession(w.plan.days, 'aerobic-tue', 6) }, w.exercises, 2)).toEqual([
      { text: 'Easy aerobic moved from Tuesday to Sunday', more: false },
    ])
  })
  it('warns about several increases, a recent one, and pain', () => {
    const up = { text: 'x', more: true }
    const today = '2026-03-20'
    const green = checkIns(...[0, 1, 2, 3, 4, 5, 6].map((i) => checkIn(addDays(today, -i))))
    expect(increaseWarnings([up], makeWorld({ checkIns: green }), today)).toEqual([])
    expect(increaseWarnings([{ text: 'x', more: false }], makeWorld(), today)).toEqual([])
    const bad = makeWorld({
      checkIns: new Map([...green, [today, checkIn(today, { [L_SHOULDER]: 3 })]]),
      plans: [{ ...w.plan, createdAt: '2026-03-18T06:00:00.000Z', increases: ['y'] }],
    })
    expect(increaseWarnings([up, up], bad, today)).toHaveLength(3)
  })
  it('moves an item into the neighbouring section at the edge', () => {
    const s = shiftItem(w.plan.days, 'rope-tue', 'calf-raise', -1)[1][0]
    expect(s.items.find((i) => i.id === 'calf-raise')!.section).toBe('Rope')
  })
})

describe('doses', () => {
  const thrust = w.plan.days[2][0].items.find((i) => i.id === 'hip-thrust-hold')!
  it('follow the program week and stay at the last one', () => {
    expect(doseFor(thrust, 2).loadKg).toBe(15)
    expect(doseFor(thrust, 3).loadKg).toBe(20)
    expect(doseFor(thrust, 9).loadKg).toBe(20)
  })
  it('read naturally', () => {
    expect(fmtDose({ sets: 2, reps: 8, loadKg: 12.5 }, { log: 'reps', perSide: true })).toBe('2 × 8 · 12.5 kg · each side')
    expect(fmtDose({ sets: 1, timeSec: 2100, effort: 3 }, { log: 'time' })).toBe('35 min · effort 3/10')
    expect(fmtDose({ sets: 1, reps: 10, holdSec: 5 }, { log: 'reps' })).toBe('10 × 5 s')
  })
  it('compare and halve', () => {
    expect(compareDose({ sets: 2, reps: 8 }, { sets: 3, reps: 6 })).toBe('mixed')
    expect(halve({ sets: 3, reps: 8 }).sets).toBe(2)
    expect(halve({ sets: 1, timeSec: 600 }).timeSec).toBe(300)
  })
})
