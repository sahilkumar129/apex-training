import type { Path, PathMove, Req, Step } from '../core/types'
import { FOOT, KNEE, L_SHOULDER, R_SHOULDER, WRISTS } from './body'

const UPPER = [L_SHOULDER, R_SHOULDER, WRISTS]
const LOWER = [KNEE, FOOT]
const clearance = (clearanceId: string): Req => ({ id: `clear-${clearanceId}`, type: 'clearance', clearanceId })
const weeks = (n: number): Req => ({ id: 'weeks', type: 'weeks', weeks: n })
const during = (sites: string[], max = 2): Req => ({ id: 'during', type: 'during', sites, max })
const settles = (sites: string[]): Req => ({ id: 'settles', type: 'settles', sites })
const mornings = (sites: string[], max: number, days: number): Req => ({ id: 'mornings', type: 'mornings', sites, max, days })
const manual = (id: string, text: string): Req => ({ id, type: 'manual', text })
const step = (id: string, title: string, work: string, gate: Req[] = [], exerciseIds?: string[]): Step => ({
  id, title, work, gate, ...(exerciseIds ? { exerciseIds } : {}),
})

/** Every athletic stage needs all of these. */
const stage = (clearanceId: string): Req[] => [
  clearance(clearanceId), weeks(3), during(LOWER), settles(LOWER),
  { id: 'step-down', type: 'test', testId: 'step-down', min: 10 },
  { id: 'calf', type: 'test', testId: 'calf-raise', min: 20, sideGapPct: 10 },
]
/** Both conditions are judged on the same two sessions. */
const ropeGate: Req[] = [
  { id: 'smooth', type: 'smooth', times: 2, what: 'for about a minute' },
  { id: 'during', type: 'during', sites: [KNEE], max: 1, last: 2 },
  { id: 'settles', type: 'settles', sites: [KNEE], max: 1, last: 2 },
]
const catches = [
  manual('juggling', 'Juggling: about 20 clean catches in a row feel easy'),
  manual('wall-ball', 'Wall ball: about 20 clean catches in a row feel easy'),
]
const BALLS = ['juggling', 'wall-ball']
const solid = manual('solid', 'The current step is solid, with clean form')

export const paths: Path[] = [
  {
    id: 'phase', name: 'Training phase', area: 'strength', order: 1,
    why: 'Phases advance on response and clearance, never on dates.',
    steps: [
      step('phase-1', 'Phase 1: Stabilization', 'The strength program comes first. Pike, rope basics, hands-free locomotion and easy aerobic work run beside it.'),
      step('phase-2', 'Phase 2: Strength and end range', 'Next strength program, first calisthenics, hand-supported locomotion, landings and low jumps.', [
        manual('reassessed', 'The strength block is finished and reassessed'),
        clearance('phase-2'),
        mornings([KNEE, ...UPPER], 2, 14),
        { id: 'settles', type: 'settles', sites: [KNEE, ...UPPER], days: 14 },
        manual('full-week', 'A full week was completed without rising soreness'),
      ]),
      step('phase-3', 'Phase 3: Full athletic development', 'Advanced calisthenics, reactive work, sprints, acrobatics and rotating emphasis blocks.', [
        clearance('phase-3'),
        { id: 'stage-3', type: 'step', pathId: 'athletic', stepId: 'lateral', weeks: 3 },
        mornings(UPPER, 1, 28),
        manual('coach', 'A coach has watched the basics and agrees'),
      ]),
    ],
  },
  {
    id: 'pike', name: 'Pike and pancake', area: 'movement', order: 2,
    why: 'Hip bend with straight knees is the shared limit. Pike targets it most directly, so it leads.',
    steps: [
      step('pike-leads', 'Pike leads', 'Pike three times a week, one light pancake exposure.'),
      step('equal', 'Pike and pancake, equal time', 'Give both the same time each week.', [
        { id: 'passive', type: 'test', testId: 'leg-raise-passive', gain: 8 },
        { id: 'active', type: 'test', testId: 'leg-raise-active', within: { testId: 'leg-raise-passive', of: 10 } },
        { id: 'trunk', type: 'test', testId: 'pike-trunk', min: 15 },
        { id: 'heels', type: 'test', testId: 'pike-heels', min: 5 },
        { id: 'knees', type: 'test', testId: 'pike-knees', min: 60 },
      ]),
      step('straddle', 'Straddle width', 'Add width once both positions hold.', [solid]),
    ],
  },
  {
    id: 'rope', name: 'Rope footwork', area: 'athletic', order: 3,
    why: 'Rope is skill and impact. The limit is the impact, not the learning.',
    steps: [
      step('reverse-march', 'Reverse march', 'Learn it without the rope, then add the rope.'),
      step('running-man', 'Running man', 'One minute smooth is the goal.', ropeGate),
      step('shuffle', 'Shuffle', 'Adds side-to-side load on the knee. Start slowly.', ropeGate),
      step('running-cross', 'Running cross', 'Learn the cross on the handling day first.', ropeGate),
    ],
  },
  {
    // The walks and the round are Ido Portal's; the gates are ours.
    id: 'locomotion', name: 'Locomotion', area: 'movement', order: 4,
    why: 'Learn each walk alone, link two, improvise with the ones you know, then play freely.',
    steps: [
      step('hands-free', 'Duck, ostrich and horse', 'Lengths of 5–10 m, up to 24 m of each in a round. Add the horse walk once it is cleared.', [], ['duck', 'ostrich', 'horse-walk']),
      step('hand-walks', 'Bear, then ape and monkey', 'Opposite hand and foot move together. Begin with short lengths.', [clearance('hand-walks')], ['bear-walk', 'ape-walk', 'monkey-walk']),
      step('crab', 'Crab, then a still bridge', 'Needs shoulder extension. Build the bridge to 30 s before walking in it.', [clearance('crab-bridge'), weeks(3), during(UPPER)], ['crab-walk', 'bridge']),
      step('lizard', 'Lizard walk', 'One push-up per step, back knee down if needed. Build to 12 m.', [
        clearance('lizard-walk'), { id: 'push-ups', type: 'step', pathId: 'calisthenics', stepId: 'basics' }, weeks(3), during(UPPER), settles(UPPER),
      ], ['lizard-walk']),
      step('round', 'The full round', '24 m duck, 30 s bridge, 24 m horse, 12 m lizard, 24 m ostrich. Rest 2 min. Build to 3 rounds.', [
        clearance('horse-walk'), manual('distances', '12 m of lizard walk and a 30 s bridge, with clean form'), weeks(3), during([KNEE, ...UPPER]), settles([KNEE, ...UPPER]),
      ], ['duck', 'bridge', 'horse-walk', 'lizard-walk', 'ostrich']),
      step('low', 'Low lizard, bridge walk, handstand walk', 'The harder versions, 12 m each, inside the same round.', [
        clearance('handstand'), manual('rounds', 'Three full rounds with 2 min rest still look good'), weeks(3), during([KNEE, ...UPPER]), settles([KNEE, ...UPPER]),
      ], ['low-lizard', 'bridge-walk', 'handstand-walk']),
    ],
  },
  {
    id: 'athletic', name: 'Jumps and sprints', area: 'athletic', order: 5,
    why: 'Arrive at jumps and sprints with tissues that are ready for them.',
    steps: [
      step('base', 'Lower-leg strength', 'Calf raises, shin raises, short-foot holds and balance.', [], ['calf-raise', 'seated-calf', 'tib-raise']),
      step('landing', 'Stage 1: Landing positions', '3 × 5 of one or two drills, twice a week. Feet stay on the floor.', [clearance('landing')], ['landing-drop']),
      step('low-box', 'Stage 2: Low box jumps', '15–25 landings, twice a week. Step down.', stage('low-box'), ['low-box-jump']),
      step('lateral', 'Stage 3: Lateral and forward jumps', '20–40 landings, twice a week. Hold each landing for 2 s.', stage('lateral-jumps'), ['lateral-jump']),
      step('reactive', 'Stage 4: Reactive work', 'Double-unders, pogo jumps, higher boxes. 40–60 landings, twice a week. Add frog hops only after three comfortable weeks of hand walks.', stage('reactive'), ['double-unders', 'pogo', 'frog-hop']),
      step('sprints', 'Stage 5: Sprints', '20–30 m build-ups at 70% effort first, 4–6 runs, once a week.', stage('sprints'), ['sprint']),
    ],
  },
  {
    id: 'coordination', name: 'Coordination', area: 'movement', order: 6,
    why: 'Juggling, a ball and a wall, and a stick: low fatigue, and always something new to solve.',
    steps: [
      step('two-hands', 'Cascade · two-hand catches', 'Juggle the 3-ball cascade. On the wall, throw and catch with two hands at chest height.', [], BALLS),
      step('one-hand', 'Reverse cascade · one hand', 'Juggle over the top. On the wall, the same hand throws and catches.', catches, BALLS),
      step('alternate', 'Columns · alternate hands', 'Juggle two up, one up. On the wall, throw with one hand and catch with the other.', catches, BALLS),
      step('moving', 'Add the body', 'Juggle while walking. On the wall, stand on one leg, both sides. Balance a stick on a fingertip.', catches, [...BALLS, 'stick-balance']),
      step('more-balls', 'Four balls · two on the wall', 'Two balls in each hand, no crossing. On the wall, keep an even rhythm with two.', catches, [...BALLS, 'stick-balance']),
      step('play', 'Unpredictable play', 'Change the pattern, angle or hand without planning it. Use a ball that bounces unevenly, or a partner.', catches, [...BALLS, 'stick-balance']),
    ],
  },
  {
    id: 'calisthenics', name: 'Calisthenics', area: 'strength', order: 7,
    why: 'Long-term expressions of body control.',
    steps: [
      step('not-started', 'Not started', 'The strength program comes first for now.'),
      step('entry', 'Rows, hangs, incline push-ups', 'Two short sessions a week, on strength days.', [
        manual('reassessed', 'The strength block is finished and reassessed'), clearance('calisthenics'), mornings(UPPER, 1, 28),
      ], ['body-row', 'supported-hang', 'incline-push-up']),
      step('basics', 'Pull-ups, push-ups, support holds', 'Full range with clean form.', [solid, during(UPPER), settles(UPPER)], ['pull-up', 'push-up', 'support-hold']),
      step('lines', 'L-sit and wall handstand line', 'Compression and a long line.', [solid, clearance('handstand'), during(UPPER), settles(UPPER)], ['l-sit', 'wall-handstand']),
      step('levers', 'Dips, muscle-up, front and back lever', 'Progressions, not maximal attempts.', [solid, during(UPPER), settles(UPPER)], ['dip', 'pull-up']),
      step('advanced', 'Handstand push-up, planche, one-arm pull-up', 'Progressions, over years.', [solid, during(UPPER), settles(UPPER)]),
    ],
  },
  {
    id: 'acrobatics', name: 'Acrobatics', area: 'athletic', order: 8,
    why: 'A later destination, once the shoulders and wrists allow it.',
    steps: [
      step('not-started', 'Not started', 'Handstand and landings come first.'),
      step('rolls', 'Rolls', 'On mats, ideally with a coach.', [
        clearance('acrobatics'), manual('handstand', 'A solid handstand is held without pain'),
        { id: 'stage-3', type: 'step', pathId: 'athletic', stepId: 'lateral', weeks: 3 },
      ], ['forward-roll']),
      step('cartwheel', 'Cartwheel', 'Both sides.', [solid, during(UPPER)], ['cartwheel']),
      step('round-off', 'Round-off', 'Flips come much later.', [solid, during(UPPER)], ['round-off']),
    ],
  },
]

export const firstMoves = (at: string, date: string): PathMove[] =>
  paths.map((p) => ({ id: `start-${p.id}`, pathId: p.id, stepId: p.steps[0].id, at, date }))
