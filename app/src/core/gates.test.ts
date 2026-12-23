import { describe, expect, it } from 'vitest'
import { KNEE, L_SHOULDER, R_SHOULDER, WRISTS } from '../seed/body'
import { checkIn, checkIns, makeWorld, session } from '../test/world'
import { addDays } from './dates'
import { dueTests, gateFor, tickId } from './gates'
import type { World } from './types'

const TODAY = '2026-03-20'
const gate = (id: string, w: World) => gateFor(w.paths.find((p) => p.id === id)!, w, TODAY)
const req = (id: string, reqId: string, w: World) => gate(id, w).reqs.find((r) => r.req.id === reqId)!
const move = (pathId: string, stepId: string, date: string) => ({ id: `${pathId}-${stepId}-${date}`, pathId, stepId, at: `${date}T06:00:00.000Z`, date })
const morningsOf = (n: number, scores = {}) => checkIns(...Array.from({ length: n }, (_, i) => checkIn(addDays(TODAY, -i), scores)))

describe('gates', () => {
  it('starts at the first step and never moves up by itself', () => {
    const g = gate('phase', makeWorld())
    expect(g.current.index).toBe(0)
    expect(g).toMatchObject({ ready: false, met: 0 })
  })
  it('needs an actual answer for a step, even for ongoing work', () => {
    const w = makeWorld()
    expect(req('athletic', 'clear-landing', w).met).toBe(false)
    w.clearances.set('landing', { ...w.clearances.get('landing')!, answers: [{ status: 'approved', date: TODAY }] })
    expect(req('athletic', 'clear-landing', w).met).toBe(true)
    expect(gate('athletic', w).ready).toBe(true)
  })
  it('wants 12 of 14 mornings recorded, all within the limit', () => {
    expect(req('phase', 'mornings', makeWorld({ checkIns: morningsOf(11) }))).toMatchObject({ met: false, detail: '11 of 12 mornings recorded' })
    expect(req('phase', 'mornings', makeWorld({ checkIns: morningsOf(12, { [L_SHOULDER]: 2 }) })).met).toBe(true)
    expect(req('phase', 'mornings', makeWorld({ checkIns: morningsOf(14, { [WRISTS]: 3 }) })).met).toBe(false)
  })
  it('counts weeks with training, not weeks on the calendar', () => {
    const w = makeWorld({
      moves: [move('athletic', 'landing', '2026-01-05')],
      sessions: ['2026-01-06', '2026-01-08', '2026-03-10', '2026-03-17'].map((d) => session(d, ['landing-drop'])),
    })
    expect(req('athletic', 'weeks', w)).toMatchObject({ met: true, detail: '3 of 3' })
    // Going back to the step starts a new count.
    expect(req('athletic', 'weeks', { ...w, moves: [...w.moves, move('athletic', 'landing', '2026-03-09')] }).detail).toBe('2 of 3')
  })
  it('reads pain during the work and the next morning', () => {
    const base = { moves: [move('athletic', 'landing', '2026-03-01')] }
    const landing = (peak: number) => session('2026-03-17', ['landing-drop'], { peak: { [KNEE]: peak } })
    expect(req('athletic', 'during', makeWorld({ ...base, sessions: [landing(2)] })).met).toBe(true)
    expect(req('athletic', 'during', makeWorld({ ...base, sessions: [landing(3)] })).met).toBe(false)
    const after = (score: number) => makeWorld({ ...base, sessions: [landing(0)], checkIns: checkIns(checkIn('2026-03-17'), checkIn('2026-03-18', { [KNEE]: score })) })
    expect(req('athletic', 'settles', after(0)).met).toBe(true)
    expect(req('athletic', 'settles', after(1)).met).toBe(false)
  })
  it('judges the rope step on the last two sessions, at the usual level of the knee', () => {
    const rope = (d: string, peak: number) => session(d, ['rope-footwork'], { peak: { [KNEE]: peak } })
    const w = (sessions: World['sessions'], scores: [string, number][] = []) =>
      makeWorld({ moves: [move('rope', 'reverse-march', '2026-03-01')], sessions, checkIns: checkIns(...scores.map(([d, n]) => checkIn(d, { [KNEE]: n }))) })
    const [a, b, c] = [rope('2026-03-10', 3), rope('2026-03-14', 1), rope('2026-03-17', 1)]
    expect(req('rope', 'during', w([c, a, b])).met).toBe(true)
    expect(req('rope', 'during', w([a, b])).met).toBe(false)
    expect(req('rope', 'during', w([c]))).toMatchObject({ met: false, detail: '1 of 2 sessions scored' })
    const first: [string, number][] = [['2026-03-14', 1], ['2026-03-15', 1]]
    expect(req('rope', 'settles', w([b, c], first))).toMatchObject({ met: false, detail: '1 of 2 next mornings scored' })
    expect(req('rope', 'settles', w([b, c], [...first, ['2026-03-17', 1], ['2026-03-18', 1]])).met).toBe(true)
    // Not worse, but above the usual level.
    expect(req('rope', 'settles', w([b, c], [...first, ['2026-03-17', 2], ['2026-03-18', 2]])).met).toBe(false)
  })
  it('wants every session of the last two weeks settled before Phase 2', () => {
    const w = (date: string, next: number) =>
      makeWorld({ sessions: [session(date, ['goblet-squat'])], checkIns: checkIns(checkIn(date), checkIn(addDays(date, 1), { [KNEE]: next })) })
    expect(req('phase', 'settles', makeWorld())).toMatchObject({ met: false, detail: 'No next-morning scores yet' })
    expect(req('phase', 'settles', w('2026-03-12', 0)).met).toBe(true)
    expect(req('phase', 'settles', w('2026-03-12', 1)).met).toBe(false)
    expect(req('phase', 'settles', w('2026-03-01', 1)).detail).toBe('No next-morning scores yet')
  })
  it('needs both juggling and wall ball to move up in coordination', () => {
    const w = makeWorld()
    w.ticks.add(tickId('coordination', 'one-hand', 'juggling'))
    expect(gate('coordination', w)).toMatchObject({ met: 1, ready: false })
    w.ticks.add(tickId('coordination', 'one-hand', 'wall-ball'))
    expect(gate('coordination', w).ready).toBe(true)
  })
  it('needs two smooth sessions in a row', () => {
    const s = (d: string, result: 'smooth' | 'not-yet') => session(d, ['rope-footwork'], {}, { result })
    const w = (...sessions: World['sessions']) => makeWorld({ moves: [move('rope', 'reverse-march', '2026-03-01')], sessions })
    expect(req('rope', 'smooth', w(s('2026-03-07', 'smooth'), s('2026-03-10', 'not-yet'), s('2026-03-14', 'smooth'))).met).toBe(false)
    expect(req('rope', 'smooth', w(s('2026-03-10', 'smooth'), s('2026-03-14', 'smooth'))).met).toBe(true)
  })
  it('judges tests by the weaker side, gain, gap between sides and distance to another test', () => {
    const w = makeWorld()
    const add = (testId: string, left: number, right: number, date = '2026-12-30') => w.results.push({ id: testId + date, testId, date, left, right })
    w.results = [...w.results]
    expect(req('pike', 'passive', w).met).toBe(false)
    add('leg-raise-passive', 82, 79)
    expect(req('pike', 'passive', w).met).toBe(false)
    add('leg-raise-passive', 82, 80, '2026-12-31')
    expect(req('pike', 'passive', w).met).toBe(true)
    expect(req('pike', 'active', w).met).toBe(false)
    add('leg-raise-active', 78, 76)
    expect(req('pike', 'active', w).met).toBe(true)

    w.moves = [move('athletic', 'landing', '2026-01-05')]
    add('calf-raise', 25, 21)
    expect(req('athletic', 'calf', w).met).toBe(false)
    add('calf-raise', 24, 22, '2026-12-31')
    expect(req('athletic', 'calf', w).met).toBe(true)
  })
  it('follows other paths and manual ticks', () => {
    const w = makeWorld({ moves: [move('phase', 'phase-2', '2026-01-05'), move('athletic', 'reactive', '2026-02-02')] })
    expect(req('phase', 'stage-3', w).met).toBe(true)
    expect(req('phase', 'coach', w).met).toBe(false)
    w.ticks.add(tickId('phase', 'phase-3', 'coach'))
    expect(req('phase', 'coach', w).met).toBe(true)
    expect(req('phase', 'mornings', { ...w, checkIns: morningsOf(28, { [R_SHOULDER]: 1 }) }).met).toBe(true)
  })
  it('lists tests as due only when they were done before', () => {
    expect(dueTests(makeWorld(), '2026-10-20')).toHaveLength(0)
    expect(dueTests(makeWorld(), '2026-11-10').map((t) => t.test.id)).toEqual(['leg-raise-passive', 'calf-raise', 'deep-squat'])
  })
})
