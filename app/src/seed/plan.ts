import type { Dose, Plan, PlanItem, PlanSession } from '../core/types'

/** A sample training week. Doses are illustrative, not advice. */

type Opt = Pick<PlanItem, 'byWeek' | 'noteByWeek'>
const it = (section: string, exerciseId: string, dose: Dose, opt: Opt = {}): PlanItem => ({
  id: exerciseId, exerciseId, section, dose, ...opt,
})
const REST = 45
const HOLD_REST = 60
const reps = (sets: number, n: number, o: Partial<Dose> = {}): Dose => ({ sets, reps: n, restSec: REST, ...o })
const hold = (sets: number, holdSec: number, o: Partial<Dose> = {}): Dose => ({ sets, holdSec, restSec: HOLD_REST, ...o })
const min = (n: number, o: Partial<Dose> = {}): Dose => ({ sets: 1, timeSec: n * 60, ...o })

const PREP = 'Preparation'
/** For training days without a strength session, which has its own warm-up. */
const prep = [it(PREP, 'prep-mobility', min(7)), it(PREP, 'prep-holds', min(8))]
const strengthWarmUp = it(PREP, 'strength-warm-up', min(12))
const NECK_FOOT = 'Neck and foot'
const neckAndFoot = [
  it(NECK_FOOT, 'chin-nod', { sets: 1, reps: 10, holdSec: 5 }),
  it(NECK_FOOT, 'neck-4way', { sets: 1, holdSec: 10 }),
  it(NECK_FOOT, 'short-foot', { sets: 1, reps: 5, holdSec: 10 }),
  it(NECK_FOOT, 'balance', { sets: 1, holdSec: 30 }),
]
const rope = [
  it('Rope', 'rope-basics', min(3, { restSec: 60 })),
  it('Rope', 'rope-footwork', { sets: 5, timeSec: 60, restSec: 45 }),
  it('Rope', 'rope-flow', min(2)),
]
const pike = (strapSets: number) => [
  it('Pike', 'quad-lock', reps(2, 8)),
  it('Pike', 'strap-stretch', { sets: strapSets, holdSec: 45, restSec: 30 }),
  it('Pike', 'raised-pike', { sets: 3, holdSec: 45, restSec: 30 }),
  it('Pike', 'leg-lift-off', reps(3, 5)),
  it('Pike', 'compression', reps(2, 8)),
]
const juggling = it('Coordination', 'juggling', min(10))

const STRENGTH_NOTE = 'Slow and controlled. Note any pain on the exercise that caused it.'
const PIKE_NOTE = 'Stretch at 6–7/10. Stop for a pinch, burning or tingling.'
const ROPE_NOTE = '10 minutes of jumping at most. Stop for the day if anything hurts.'

const base = { hard: false, tickSections: [] as string[] }
const strength = { slot: 'AM' as const, minutes: 60, area: 'strength' as const, hard: true, program: true, note: STRENGTH_NOTE, tickSections: [PREP] }

const day1: PlanSession = {
  ...strength, id: 'strength-1', title: 'Strength A', tickSections: [PREP, 'Mobility'],
  items: [
    strengthWarmUp,
    it('Mobility', 'open-book', reps(2, 6)),
    it('Mobility', 'hip-switches', reps(2, 6)),
    it('Mobility', 'windmill', reps(2, 6)),
    it('Mobility', 'inchworm', reps(2, 6)),
    it('Activation', 'serratus-slide', reps(2, 8)),
    it('Activation', 'prone-yt', hold(2, 20)),
    it('Main', 'goblet-squat', reps(2, 8)),
    it('Main', 'row', reps(2, 8)),
    it('Main', 'db-bench', reps(2, 8)),
    it('Main', 'rdl', reps(2, 8)),
    it('Accessory', 'side-plank', hold(2, 30)),
  ],
}
const day2: PlanSession = {
  ...strength, id: 'strength-2', title: 'Strength B',
  items: [
    strengthWarmUp,
    it('Main', 'pulldown', reps(2, 8)),
    it('Main', 'split-squat-hold', hold(2, 30)),
    it('Main', 'half-kneel-press', reps(2, 8)),
    it('Main', 'hip-thrust-hold', hold(2, 35, { loadKg: 15 }), { byWeek: [{}, {}, { loadKg: 20 }, { loadKg: 20 }] }),
    it('Accessory', 'leg-curl', reps(2, 12)),
    it('Accessory', 'dead-bug', reps(2, 12)),
  ],
}
const day3: PlanSession = {
  ...strength, id: 'strength-3', title: 'Strength C',
  items: [
    strengthWarmUp,
    it('Main', 'low-high-press', reps(2, 8)),
    it('Main', 'lateral-squat-hold', hold(2, 30)),
    it('Main', 'good-morning', reps(2, 8)),
    it('Accessory', 'face-pull', reps(3, 12)),
  ],
}

const pikeSession = (id: string, items: PlanItem[], title = 'Pike and juggling'): PlanSession => ({
  ...base, id, title, slot: 'PM', minutes: 40, area: 'movement', note: PIKE_NOTE, items,
})
const aerobic = (id: string, title: string): PlanSession => ({
  ...base, id, title, slot: 'PM', minutes: 35, area: 'engine', items: [it('Aerobic', 'easy-aerobic', min(35, { effort: 3 }))],
})

export const firstPlan = (createdAt: string): Plan => ({
  id: 'plan-first',
  createdAt,
  reason: 'Starting week',
  increases: [],
  changes: [],
  program: { name: 'Strength block', weeks: 4 },
  days: [
    [day1, pikeSession('pike-mon', [...pike(3), juggling])],
    [
      {
        ...base, id: 'rope-tue', title: 'Rope and lower-leg strength', slot: 'AM', minutes: 60, area: 'athletic', note: ROPE_NOTE,
        tickSections: [PREP, NECK_FOOT],
        items: [
          ...prep, ...rope,
          it('Lower-leg strength', 'calf-raise', reps(3, 12)),
          it('Lower-leg strength', 'seated-calf', reps(3, 15)),
          it('Lower-leg strength', 'tib-raise', reps(2, 15)),
          ...neckAndFoot,
        ],
      },
      aerobic('aerobic-tue', 'Easy aerobic'),
    ],
    [day2, pikeSession('pike-wed', [...pike(2), it('Pancake', 'bent-pancake', reps(3, 6))], 'Pike and light pancake')],
    [
      {
        ...base, id: 'locomotion-thu', title: 'Locomotion, ball and rope handling', slot: 'AM', minutes: 65, area: 'movement',
        note: 'Easy day: no jumping. Stop while the movement still looks good.', tickSections: [PREP, NECK_FOOT],
        items: [
          ...prep,
          it('Locomotion', 'ostrich', { sets: 6, distanceM: 8, restSec: 60 }),
          it('Locomotion', 'duck', { sets: 6, distanceM: 8, restSec: 60 }),
          it('Coordination', 'wall-ball', min(10)),
          it('Coordination', 'rope-handling', min(10)),
          ...neckAndFoot,
        ],
      },
      aerobic('aerobic-thu', 'Easy aerobic or walk'),
    ],
    [day3, pikeSession('pike-fri', [...pike(3), juggling])],
    [
      {
        ...base, id: 'rope-sat', title: 'Rope skill', slot: 'AM', minutes: 40, area: 'athletic', note: ROPE_NOTE,
        tickSections: [PREP, NECK_FOOT], items: [...prep, ...rope, ...neckAndFoot],
      },
      {
        ...base, id: 'intervals-sat', title: 'Hard intervals', slot: 'PM', minutes: 40, area: 'engine', hard: true, program: true,
        items: [
          { ...it('Warm-up', 'walk', min(10, { effort: 3 })), id: 'warm-up' },
          it('Intervals', 'steep-walk', { sets: 3, timeSec: 240, restSec: 240, effort: 8 }, {
            byWeek: [{}, {}, {}, { effort: 9 }],
            noteByWeek: ['Stop at 8/10 effort.', 'Stop at 8/10 effort.', 'Stop at 8/10 effort.', 'Build to 9–10/10 by the end of the last interval.'],
          }),
          { ...it('Cool-down', 'walk', min(6, { effort: 2 })), id: 'cool-down' },
        ],
      },
    ],
    [
      {
        ...base, id: 'recovery-sun', title: 'Walk and gentle mobility', slot: 'AM', minutes: 35, area: 'recovery',
        note: 'Rest day: easy effort only.',
        items: [it('Recovery', 'walk', min(25, { effort: 2 })), it('Recovery', 'easy-mobility', min(10))],
      },
    ],
  ],
})
