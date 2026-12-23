import type { Clearance, Limits, Site, Test, TestResult } from '../core/types'

export const L_SHOULDER = 'left-shoulder'
export const R_SHOULDER = 'right-shoulder'
export const WRISTS = 'wrists'
export const KNEE = 'right-knee'
export const FOOT = 'foot'

/** Sample body sites. Every one is editable in the app. */
export const sites: Site[] = [
  { id: L_SHOULDER, name: 'Left shoulder', active: true, order: 1, okUpTo: 3 },
  { id: R_SHOULDER, name: 'Right shoulder', active: true, order: 2, okUpTo: 2 },
  { id: WRISTS, name: 'Wrists', active: true, order: 3, okUpTo: 2 },
  { id: KNEE, name: 'Knees', active: true, order: 4, okUpTo: 2 },
  { id: FOOT, name: 'Ankles', active: true, order: 5, okUpTo: 2 },
]

export const limits: Limits = {
  id: 'limits',
  greenMax: 2,
  redFrom: 5,
  impactGapDays: 3,
  hamstringGapDays: 2,
  hardPerWeek: 4,
  sessionGapHours: 3,
  changeGapDays: 7,
  recordedPct: 85,
}

const c = (order: number, id: string, name: string, dose: string, ongoing = false): Clearance => ({
  id, order, name, dose, ongoing, answers: [],
})
/** Activities a physio or coach can approve before the app allows them. */
export const clearances: Clearance[] = [
  c(1, 'rope', 'Rope skipping: basics and new footwork', '10 min, twice a week', true),
  c(2, 'pike', 'Pike and light pancake after strength sessions', '25–30 min, three times a week', true),
  c(3, 'treadmill', 'Steep treadmill walking, hard, no arms', '3 × 4 min, once a week', true),
  c(4, 'easy-aerobic', 'Easy bike or walking', '30–40 min, twice a week', true),
  c(5, 'hands-free-walks', 'Ostrich and high duck walk', 'Within a 20 min session, once a week', true),
  c(6, 'balls', 'Juggling and wall ball', '10 min, three times a week', true),
  c(7, 'landing', 'Landing positions, feet staying on the floor', '3 × 5, twice a week'),
  c(8, 'hand-walks', 'Bear, ape and monkey walks', 'Short lengths, once a week'),
  c(9, 'crab-bridge', 'Crab walk, bridge and walking in a bridge', 'Later'),
  c(10, 'low-box', 'Low box jumps (20–30 cm), stepping down', '15–25 landings, twice a week'),
  c(11, 'lateral-jumps', 'Lateral and forward jumps', '20–40 landings, twice a week'),
  c(12, 'reactive', 'Frog hops, double-unders, fast rope drills', 'Later'),
  c(13, 'sprints', 'Sprint build-ups, 20–30 m from 70% effort', 'Later, once a week'),
  c(14, 'calisthenics', 'Rows, supported hangs, incline push-ups', 'After the strength program ends'),
  c(15, 'handstand', 'Handstand work, then handstand walking', 'Much later'),
  c(16, 'acrobatics', 'Acrobatics: rolls, cartwheel, round-off', 'Much later, on mats'),
  c(17, 'phase-2', 'Moving to Phase 2', 'After reassessment'),
  c(18, 'phase-3', 'Moving to Phase 3', 'After reassessment'),
  c(19, 'horse-walk', 'Horse walk: wide, low stance, hands free', 'Short lengths, once a week'),
  c(20, 'lizard-walk', 'Lizard walk: low crawl with a push-up at each step', 'Later, after push-ups are back'),
]

const t = (order: number, id: string, name: string, unit: string, noise: number, how: string, o: Partial<Test> = {}): Test => ({
  id, order, name, unit, noise, how, better: 'higher', sides: false, everyDays: 28, ...o,
})
export const tests: Test[] = [
  t(1, 'leg-raise-passive', 'Passive leg raise', '°', 6, 'Strap, knee straight. Same time of day, camera and clothing.', { sides: true }),
  t(2, 'leg-raise-active', 'Active leg raise', '°', 6, 'No strap, knee straight. Same setup as the passive test.', { sides: true }),
  t(3, 'pike-trunk', 'Seated pike: trunk past vertical', '°', 6, 'Side photo. 0 is upright; tipping forward counts up.'),
  t(4, 'pike-heels', 'Seated pike: both heels held up', 's', 1, 'Knees straight, both heels off the floor.'),
  t(5, 'pike-knees', 'Seated with knees locked', 's', 5, 'Tall seat, knees locked, up to 60 s.'),
  t(6, 'calf-raise', 'Single-leg calf raises', 'reps', 2, 'Full height, slow, stop when the height drops.', { sides: true }),
  t(7, 'step-down', 'Slow step-downs, 20 cm', 'reps', 1, 'Count only reps with a steady knee and pain at 2/10 or less.', { sides: true }),
  t(8, 'knee-to-wall', 'Knee-to-wall', 'cm', 1, 'Big toe to wall, heel down.', { sides: true }),
  t(9, 'balance', 'Single-leg balance, eyes closed', 's', 5, 'Barefoot, until a foot touches; stop at 60 s.', { sides: true }),
  t(10, 'deep-squat', 'Deep squat hold', 's', 10, 'Pain-free hold; add a photo from the side to your library.'),
  t(11, 'wall-gap', 'Shoulder flexion wall gap', 'cm', 1, 'Back on the wall, ribs down: wrist-to-wall gap.', { better: 'lower' }),
  t(12, 'back-hold', 'Back extension hold', 's', 10, 'Biering-Sørensen position; stop when form goes.', { area: 'strength' }),
  t(13, 'shoulder-ir', 'Shoulder internal rotation', '°', 6, 'Side photo, same setup each time.', { sides: true }),
  t(14, 'thoracic-rotation', 'Thoracic rotation', '°', 6, 'Side photo, same setup each time.', { sides: true }),
  t(15, 'wrist-deviation', 'Wrist radial deviation', '°', 6, 'Side photo, same setup each time.', { sides: true }),
]

/** Invented sample results. */
export const results: TestResult[] = [
  { id: 'base-leg-raise-passive', testId: 'leg-raise-passive', date: '2026-10-05', left: 72, right: 74 },
  { id: 'base-calf-raise', testId: 'calf-raise', date: '2026-10-05', left: 16, right: 18 },
  { id: 'base-deep-squat', testId: 'deep-squat', date: '2026-10-05', value: 45 },
]
