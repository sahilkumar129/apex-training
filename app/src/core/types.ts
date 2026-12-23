/** Every record the app stores. Plain data: no classes, no behaviour. */

export type IsoDate = string // YYYY-MM-DD, local calendar date
export type IsoTime = string // full ISO timestamp

export type StressId = 'impact' | 'hamstring' | 'hands' | 'shoulder' | 'hard'
export type AreaId = 'movement' | 'strength' | 'athletic' | 'engine' | 'recovery'
export type LogKind = 'tick' | 'reps' | 'hold' | 'time' | 'distance'
export type Slot = 'AM' | 'PM'
export type Place = 'gym' | 'home'

export interface Dose {
  sets: number
  reps?: number
  loadKg?: number
  holdSec?: number
  timeSec?: number
  distanceM?: number
  restSec?: number
  /** Target effort, 1–10. */
  effort?: number
}

/** A body site scored every morning. */
export interface Site {
  id: string
  name: string
  active: boolean
  order: number
  /** Highest score that still counts as "train as planned" for this site. */
  okUpTo: number
}

export interface Exercise {
  id: string
  name: string
  log: LogKind
  cues: string[]
  stress: StressId[]
  /** Sites this exercise loads; their scores change its verdict. */
  sites: string[]
  perSide?: boolean
  /** Can carry load, so the last weight is remembered. */
  loadable?: boolean
  askEffort?: boolean
  /** What to do without gym equipment. */
  home?: string
  clearanceId?: string
  pathId?: string
  /** Followed in Trends. Unset: main lifts, engine work and path work in the plan are. */
  key?: boolean
}

export interface PlanItem {
  id: string
  exerciseId: string
  section: string
  dose: Dose
  /** Dose changes per program week (index 0 = week 1). The last one repeats. */
  byWeek?: Partial<Dose>[]
  /** Text that applies to one program week, same indexing as byWeek. */
  noteByWeek?: string[]
}

export interface PlanSession {
  id: string
  title: string
  slot: Slot
  minutes: number
  area: AreaId
  /** One of the week's demanding sessions. */
  hard: boolean
  /** Follows the program's week counter. */
  program?: boolean
  note?: string
  /** Sections logged with a single tick. */
  tickSections: string[]
  items: PlanItem[]
}

/** A full week. Never edited: every change saves a new version. */
export interface Plan {
  id: string
  createdAt: IsoTime
  reason: string
  /** What went up compared with the version before. */
  increases: string[]
  changes: string[]
  program?: { name: string; weeks: number }
  /** Index 0 = Monday. */
  days: PlanSession[][]
}

export type EntryState = 'open' | 'done' | 'skipped' | 'held'
export interface SetLog {
  reps?: number
  loadKg?: number
  holdSec?: number
}
export interface PainNote {
  siteId: string
  score: number
}

export interface Entry {
  id: string
  exerciseId: string
  section: string
  dose: Dose
  /** The planned dose, when what is done differs from it. */
  planned?: Dose
  note?: string
  call?: 'change' | 'hold'
  reason?: string
  /** The person chose to follow the original plan. */
  overridden?: boolean
  state: EntryState
  setsDone?: number
  /** Only present when it differed from the dose. */
  sets?: SetLog[]
  result?: 'smooth' | 'not-yet'
  effort?: number
  pain?: PainNote[]
}

export interface Session {
  id: string
  date: IsoDate
  tz: string
  planId?: string
  planSessionId?: string
  title: string
  slot: Slot
  area: AreaId
  hard: boolean
  place: Place
  status: 'live' | 'done' | 'skipped'
  startedAt?: IsoTime
  endedAt?: IsoTime
  minutes: number
  tickSections: string[]
  entries: Entry[]
  /** Highest pain during the session, per loaded site. */
  peak: Record<string, number>
  /** Extra minutes of filming takes. */
  filmMin?: number
  note?: string
}

export interface CheckIn {
  id: IsoDate
  date: IsoDate
  scores: Record<string, number>
  /** Sites with sharp pain, numbness or giving way. */
  red: string[]
  soreHamstrings: boolean
  heavyLegs: boolean
  poorSleep: boolean
}

export type ClearanceStatus = 'waiting' | 'approved' | 'modified' | 'not-yet'
export interface ClearanceAnswer {
  status: ClearanceStatus
  conditions?: string
  by?: string
  date: IsoDate
}
export interface Clearance {
  id: string
  name: string
  dose: string
  order: number
  /** Already part of training while the answer is pending. */
  ongoing: boolean
  /** Append-only; the last answer counts. */
  answers: ClearanceAnswer[]
}

export type Req =
  | { id: string; type: 'clearance'; clearanceId: string }
  | { id: string; type: 'weeks'; weeks: number }
  | { id: string; type: 'mornings'; sites: string[]; max: number; days: number }
  /** `last`: only the last few sessions at the step count. Otherwise three weeks. */
  | { id: string; type: 'during'; sites: string[]; max: number; last?: number }
  /** `max`: highest score the next morning. `days`: every session in that window, on any path. */
  | { id: string; type: 'settles'; sites: string[]; max?: number; last?: number; days?: number }
  | {
      id: string
      type: 'test'
      testId: string
      min?: number
      /** Improvement needed over the first result. */
      gain?: number
      /** Must come within `of` of another test's latest result. */
      within?: { testId: string; of: number }
      sideGapPct?: number
    }
  | { id: string; type: 'smooth'; times: number; what?: string }
  | { id: string; type: 'step'; pathId: string; stepId: string; weeks?: number }
  | { id: string; type: 'manual'; text: string }

export interface Step {
  id: string
  title: string
  work: string
  exerciseIds?: string[]
  /** What must be true to move to this step. */
  gate: Req[]
}
export interface Path {
  id: string
  name: string
  area: AreaId
  why: string
  order: number
  steps: Step[]
}
/** Arriving at a step, forwards or backwards. The latest one is the current step. */
export interface PathMove {
  id: string
  pathId: string
  stepId: string
  at: IsoTime
  date: IsoDate
  back?: boolean
  note?: string
}
/** A manual requirement the person confirmed. */
export interface GateTick {
  id: string // pathId:stepId:reqId
  date: IsoDate
}

export interface Test {
  id: string
  name: string
  unit: string
  better: 'higher' | 'lower'
  sides: boolean
  /** Changes smaller than this are shown as "no clear change". */
  noise: number
  how: string
  /** Where Trends shows it. Unset: the area of the path that uses it, or movement. */
  area?: AreaId
  everyDays: number
  order: number
}
export interface TestResult {
  id: string
  testId: string
  date: IsoDate
  value?: number
  left?: number
  right?: number
}

export interface Note {
  id: string
  kind: 'rule' | 'decision' | 'learning'
  title: string
  body: string
  tags: string[]
  date: IsoDate
}

/** Numbers the rules use. Data, so a change never needs new code. */
export interface Limits {
  id: 'limits'
  /** Highest "green" score. */
  greenMax: number
  /** From this score on, a site counts as red. */
  redFrom: number
  impactGapDays: number
  hamstringGapDays: number
  hardPerWeek: number
  sessionGapHours: number
  changeGapDays: number
  /** Share of mornings that must be recorded for a gate, in percent. */
  recordedPct: number
}
export interface ProgramState {
  id: 'program'
  week: number
  /** First day of this program week; unknown for the first one. */
  since?: IsoDate
}
export interface PlaceState {
  id: 'place'
  place: Place
}

export interface KindMap {
  site: Site
  exercise: Exercise
  plan: Plan
  session: Session
  checkin: CheckIn
  clearance: Clearance
  path: Path
  move: PathMove
  tick: GateTick
  test: Test
  result: TestResult
  note: Note
  setting: Limits | ProgramState | PlaceState
}
export type Kind = keyof KindMap

/** Everything the rules need, loaded once. */
export interface World {
  sites: Site[]
  exercises: Map<string, Exercise>
  plans: Plan[]
  plan: Plan
  clearances: Map<string, Clearance>
  paths: Path[]
  moves: PathMove[]
  ticks: Set<string>
  tests: Test[]
  results: TestResult[]
  checkIns: Map<IsoDate, CheckIn>
  /** Recent sessions, oldest first. */
  sessions: Session[]
  limits: Limits
  programWeek: number
  programSince?: IsoDate
  place: Place
}
