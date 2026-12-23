import { describe, expect, it } from 'vitest'
import { KNEE, L_SHOULDER, R_SHOULDER, WRISTS } from '../seed/body'
import { checkIn, checkIns, makeWorld, session } from '../test/world'
import type { World } from './types'
import { entryFrom, itemViews, overrideEntry, sessionVerdict, verdictFor } from './verdict'

const DAY = '2026-03-10'
const v = (id: string, w: World, date = DAY) => verdictFor(w.exercises.get(id)!, date, w)

describe('verdicts', () => {
  it('goes ahead without a check-in: missing data never blocks', () => {
    expect(v('row', makeWorld()).call).toBe('go')
  })
  it('goes ahead when everything is green', () => {
    const r = v('row', makeWorld({ checkIns: checkIns(checkIn(DAY, { [L_SHOULDER]: 2 })) }))
    expect(r).toMatchObject({ call: 'go', notes: [] })
  })
  it('holds the left shoulder dose at 3/10 and swaps above it', () => {
    const at3 = v('row', makeWorld({ checkIns: checkIns(checkIn(DAY, { [L_SHOULDER]: 3 })) }))
    expect(at3.call).toBe('go')
    expect(at3.notes[0].text).toContain('no added load')
    const at4 = v('row', makeWorld({ checkIns: checkIns(checkIn(DAY, { [L_SHOULDER]: 4 })) }))
    expect(at4).toMatchObject({ call: 'change', adapt: 'halve' })
  })
  it('reduces other sites above 2/10', () => {
    expect(v('row', makeWorld({ checkIns: checkIns(checkIn(DAY, { [R_SHOULDER]: 3 })) })).call).toBe('change')
  })
  it('holds on 5/10 or a red symptom, but only for exercises that load the site', () => {
    const w = makeWorld({ checkIns: checkIns(checkIn(DAY, { [KNEE]: 5 }, { red: [WRISTS] })) })
    expect(v('goblet-squat', w).call).toBe('hold')
    expect(v('plank-down-dog', w).call).toBe('hold')
    expect(v('row', w).call).toBe('go')
  })
  it('compares the next morning with the morning of the session', () => {
    const sessions = [session('2026-03-09', ['row'])]
    const up2 = makeWorld({ sessions, checkIns: checkIns(checkIn('2026-03-09'), checkIn(DAY, { [L_SHOULDER]: 2 })) })
    expect(v('row', up2).call).toBe('change')
    const up1 = makeWorld({ sessions, checkIns: checkIns(checkIn('2026-03-09'), checkIn(DAY, { [L_SHOULDER]: 1 })) })
    expect(v('row', up1)).toMatchObject({ call: 'go' })
    expect(v('row', up1).notes[0].text).toContain('add nothing')
  })
  it('keeps three days between impact sessions', () => {
    expect(v('rope-basics', makeWorld({ sessions: [session('2026-03-08', ['rope-flow'])] }))).toMatchObject({ call: 'change', adapt: 'skip' })
    expect(v('rope-basics', makeWorld({ sessions: [session('2026-03-07', ['rope-flow'])] })).call).toBe('go')
  })
  it('does not count skipped exercises as training', () => {
    expect(v('rope-basics', makeWorld({ sessions: [session('2026-03-09', ['rope-flow'], {}, { state: 'skipped' })] })).call).toBe('go')
  })
  it('halves hamstring work the day after, but not on the same day', () => {
    expect(v('raised-pike', makeWorld({ sessions: [session('2026-03-09', ['rdl'])] }))).toMatchObject({ call: 'change', adapt: 'halve' })
    expect(v('raised-pike', makeWorld({ sessions: [session(DAY, ['rdl'])] })).call).toBe('go')
  })
  it('turns intervals into an easy session only for poor sleep together with heavy legs', () => {
    const w = (p: object) => makeWorld({ checkIns: checkIns(checkIn(DAY, {}, p)) })
    expect(v('steep-walk', w({ poorSleep: true })).call).toBe('go')
    expect(v('steep-walk', w({ poorSleep: true, heavyLegs: true }))).toMatchObject({ call: 'change', adapt: 'easy' })
  })
  it('blocks uncleared work, allows ongoing work, and follows a "not yet"', () => {
    const w = makeWorld()
    expect(v('sprint', w).call).toBe('hold')
    expect(v('rope-basics', w).call).toBe('go')
    const rope = w.clearances.get('rope')!
    w.clearances.set('rope', { ...rope, answers: [{ status: 'not-yet', date: DAY }] })
    expect(v('rope-basics', w).call).toBe('hold')
  })
})

describe('session entries', () => {
  const w = makeWorld({ checkIns: checkIns(checkIn(DAY, { [L_SHOULDER]: 4 })) })
  const views = itemViews(w.plan.days[0][0], DAY, w)
  it('applies the change, keeps the plan, and can go back to it', () => {
    const row = entryFrom(views.find((x) => x.exercise.id === 'row')!, 14)
    expect(row).toMatchObject({ call: 'change', dose: { sets: 1, loadKg: 14 }, planned: { sets: 2, loadKg: 14 } })
    expect(overrideEntry(row)).toMatchObject({ overridden: true, dose: { sets: 2, loadKg: 14 } })
  })
  it('never overrides a hold', () => {
    const red = makeWorld({ checkIns: checkIns(checkIn(DAY, { [L_SHOULDER]: 6 })) })
    const held = entryFrom(itemViews(red.plan.days[0][0], DAY, red).find((x) => x.exercise.id === 'row')!)
    expect(held).toMatchObject({ state: 'held', call: 'hold' })
    expect(overrideEntry(held)).toBe(held)
  })
  it('summarizes each reason once', () => {
    const s = sessionVerdict(views)
    expect(s.change).toBeGreaterThan(3)
    expect(s.reasons).toHaveLength(1)
  })
})
