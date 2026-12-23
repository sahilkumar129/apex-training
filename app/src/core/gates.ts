import { doneEntries, mornings, responses } from './body'
import { isCleared, latestAnswer, CLEARANCE_LABEL } from './clearance'
import { addDays, daysBetween, weekStart } from './dates'
import type { IsoDate, Path, PathMove, Req, Session, Step, Test, TestResult, World } from './types'

export const movesFor = (pathId: string, moves: PathMove[]) =>
  moves.filter((m) => m.pathId === pathId).sort((a, b) => a.at.localeCompare(b.at))

export interface Position {
  index: number
  step: Step
  since?: IsoDate
}
export function position(path: Path, moves: PathMove[]): Position {
  const last = movesFor(path.id, moves).at(-1)
  const index = Math.max(0, path.steps.findIndex((s) => s.id === last?.stepId))
  return { index, step: path.steps[index], since: last?.date }
}

/** Sessions at the current step that trained this path. */
export function sessionsAtStep(path: Path, w: World): Session[] {
  const { since, step } = position(path, w.moves)
  const ids = new Set(step.exerciseIds ?? [])
  return w.sessions.filter(
    (s) =>
      s.status === 'done' &&
      (!since || s.date >= since) &&
      doneEntries(s).some((e) =>
        ids.size ? ids.has(e.exerciseId) : w.exercises.get(e.exerciseId)?.pathId === path.id,
      ),
  )
}

/** Different calendar weeks with training at this step: holidays do not count as progress. */
export const weeksTrained = (path: Path, w: World) =>
  new Set(sessionsAtStep(path, w).map((s) => weekStart(s.date))).size

export interface ReqStatus {
  req: Req
  label: string
  met: boolean
  /** Where things stand now. */
  detail: string
}

const RECENT_DAYS = 21
const recentSessions = (list: Session[], today: IsoDate, last?: number) => {
  const recent = list.filter((s) => daysBetween(s.date, today) <= RECENT_DAYS).sort((a, b) => a.date.localeCompare(b.date))
  return last ? recent.slice(-last) : recent
}
const windowText = (last?: number, days = RECENT_DAYS) => (last ? `in the last ${last} sessions` : `in the last ${days} days`)

const siteNames = (ids: string[], w: World) =>
  ids.map((id) => w.sites.find((s) => s.id === id)?.name ?? id).join(', ')

export const resultsFor = (testId: string, results: TestResult[]) =>
  results.filter((r) => r.testId === testId).sort((a, b) => a.date.localeCompare(b.date))
const sideValues = (r: TestResult) => [r.value, r.left, r.right].filter((v): v is number => v != null)
/** The weaker side decides. */
export const worstSide = (r: TestResult, better: 'higher' | 'lower') =>
  better === 'higher' ? Math.min(...sideValues(r)) : Math.max(...sideValues(r))

function evaluate(req: Req, path: Path, step: Step, w: World, today: IsoDate): ReqStatus {
  const at = () => sessionsAtStep(path, w)
  switch (req.type) {
    case 'clearance': {
      const c = w.clearances.get(req.clearanceId)
      const answer = c ? latestAnswer(c).status : 'waiting'
      // "Ongoing" lets current work continue; a new step needs a real answer.
      const met = isCleared(c) && answer !== 'waiting'
      return { req, met, label: `Clearance: ${c?.name ?? req.clearanceId}`, detail: CLEARANCE_LABEL[answer] }
    }
    case 'weeks': {
      const n = weeksTrained(path, w)
      return { req, met: n >= req.weeks, label: `${req.weeks} weeks trained at the current step`, detail: `${n} of ${req.weeks}` }
    }
    case 'mornings': {
      const m = mornings(req.sites, req.days, today, w.checkIns, w.limits)
      const label = `${siteNames(req.sites, w)} at ${req.max}/10 or less for ${req.days} mornings`
      const enough = m.recorded >= m.needed
      const ok = m.worst != null && m.worst <= req.max
      return {
        req,
        label,
        met: enough && ok,
        detail:
          m.worst == null
            ? 'No check-ins yet'
            : ok
              ? enough
                ? `Highest ${m.worst}/10`
                : `${m.recorded} of ${m.needed} mornings recorded`
              : `Highest was ${m.worst}/10`,
      }
    }
    case 'during': {
      const recent = recentSessions(at(), today, req.last)
      const label = `Pain at ${req.max}/10 or less during the work: ${siteNames(req.sites, w)}`
      const scores = recent.flatMap((s) => req.sites.map((id) => s.peak[id]).filter((v): v is number => v != null))
      if (!scores.length) return { req, met: false, label, detail: req.last ? `No pain scores ${windowText(req.last)}` : 'No sessions with pain scores at this step yet' }
      const worst = Math.max(...scores)
      const scored = recent.filter((s) => req.sites.every((id) => s.peak[id] != null)).length
      if (worst <= req.max && req.last && scored < req.last) return { req, met: false, label, detail: `${scored} of ${req.last} sessions scored` }
      return { req, met: worst <= req.max, label, detail: `Highest ${worst}/10 ${windowText(req.last)}` }
    }
    case 'settles': {
      const label = `Back to baseline the next morning${req.max != null ? `, at ${req.max}/10 or less` : ''}: ${siteNames(req.sites, w)}`
      const from = req.days ? w.sessions.filter((s) => s.date <= today && daysBetween(s.date, today) <= req.days!) : recentSessions(at(), today, req.last)
      const ids = new Set(from.map((s) => s.id))
      const rises = req.sites
        .flatMap((site) => responses(site, w.sessions, w.checkIns, w.exercises))
        .filter((r) => ids.has(r.session.id) && r.rise != null)
      if (!rises.length) return { req, met: false, label, detail: req.days ? 'No next-morning scores yet' : req.last ? `No next-morning scores ${windowText(req.last)}` : 'No next-morning scores at this step yet' }
      const bad = new Set(rises.filter((r) => r.rise! > 0 || (req.max != null && r.after! > req.max)).map((r) => r.session.id)).size
      const scored = new Set(rises.map((r) => r.session.id)).size
      if (!bad && req.last && scored < req.last) return { req, met: false, label, detail: `${scored} of ${req.last} next mornings scored` }
      return {
        req,
        met: bad === 0,
        label,
        detail: bad ? `Not settled after ${bad} session${bad > 1 ? 's' : ''} ${windowText(req.last, req.days)}` : 'Settled after every session',
      }
    }
    case 'test': {
      const test = w.tests.find((t) => t.id === req.testId)
      const all = resultsFor(req.testId, w.results)
      const last = all.at(-1)
      const better = test?.better ?? 'higher'
      const wants: string[] = []
      if (req.min != null) wants.push(`${better === 'higher' ? 'at least' : 'at most'} ${withUnit(req.min, test?.unit)}`)
      if (req.gain != null) wants.push(`${withUnit(req.gain, test?.unit)} better than the first test`)
      if (req.within) {
        const other = w.tests.find((t) => t.id === req.within!.testId)
        wants.push(`within ${withUnit(req.within.of, test?.unit)} of ${other?.name.toLowerCase() ?? 'the other test'}`)
      }
      if (req.sideGapPct != null) wants.push(`sides within ${req.sideGapPct}%`)
      const label = `${test?.name ?? req.testId}: ${wants.join(', ')}`
      if (!last || !sideValues(last).length) return { req, met: false, label, detail: 'Not tested yet' }
      const now = worstSide(last, better)
      const sign = better === 'higher' ? 1 : -1
      let met = true
      if (req.min != null) met &&= (now - req.min) * sign >= 0
      if (req.gain != null) met &&= all.length > 1 && (now - worstSide(all[0], better)) * sign >= req.gain
      if (req.within) {
        const other = resultsFor(req.within.testId, w.results).at(-1)
        met &&= other != null && worstSide(other, better) - now <= req.within.of
      }
      if (req.sideGapPct != null) {
        const { left, right } = last
        met &&= left != null && right != null && Math.max(left, right) > 0 &&
          (Math.abs(left - right) / Math.max(left, right)) * 100 <= req.sideGapPct
      }
      const shown = last.left != null || last.right != null ? `L ${last.left ?? '–'}, R ${last.right ?? '–'}` : `${last.value}`
      return { req, met, label, detail: `Last: ${withUnit(shown, test?.unit)}` }
    }
    case 'smooth': {
      const marks = at().flatMap((s) =>
        doneEntries(s)
          .filter((e) => w.exercises.get(e.exerciseId)?.pathId === path.id && e.result)
          .map((e) => e.result!),
      )
      let run = 0
      for (const m of marks.toReversed()) {
        if (m !== 'smooth') break
        run += 1
      }
      return { req, met: run >= req.times, label: `Smooth ${req.what ? `${req.what} ` : ''}in ${req.times} sessions in a row`, detail: `${Math.min(run, req.times)} of ${req.times}` }
    }
    case 'step': {
      const other = w.paths.find((p) => p.id === req.pathId)
      const target = other?.steps.findIndex((s) => s.id === req.stepId) ?? -1
      if (!other || target < 0) return { req, met: false, label: 'Another path', detail: 'That step no longer exists' }
      const pos = position(other, w.moves)
      const weeks = pos.index === target && req.weeks ? weeksTrained(other, w) : undefined
      const met = pos.index > target || (pos.index === target && (!req.weeks || weeks! >= req.weeks))
      return {
        req,
        met,
        label: `${other.name}: ${other.steps[target].title}${req.weeks ? ` for ${req.weeks} weeks` : ''}`,
        detail: weeks != null ? `${weeks} of ${req.weeks} weeks` : `Now at: ${pos.step.title}`,
      }
    }
    case 'manual': {
      const met = w.ticks.has(tickId(path.id, step.id, req.id))
      return { req, met, label: req.text, detail: met ? 'Confirmed by you' : 'Confirm when true' }
    }
  }
}

export const tickId = (pathId: string, stepId: string, reqId: string) => `${pathId}:${stepId}:${reqId}`

export interface GateView {
  current: Position
  next?: Step
  reqs: ReqStatus[]
  met: number
  /** Everything is met: the person may move up. The app never does it for them. */
  ready: boolean
  weeks: number
}
export function gateFor(path: Path, w: World, today: IsoDate): GateView {
  const current = position(path, w.moves)
  const next = path.steps[current.index + 1]
  const reqs = next ? next.gate.map((r) => evaluate(r, path, next, w, today)) : []
  const met = reqs.filter((r) => r.met).length
  return { current, next, reqs, met, ready: !!next && met === reqs.length, weeks: weeksTrained(path, w) }
}

export function dueTests(w: Pick<World, 'tests' | 'results'>, today: IsoDate) {
  return w.tests
    .map((test) => {
      const last = resultsFor(test.id, w.results).at(-1)
      return { test, last, due: !last || addDays(last.date, test.everyDays) <= today }
    })
    .filter((t) => t.due && t.last)
}

/** Degrees sit against the number; other units take a space. */
export const withUnit = (value: number | string, unit = '') => `${value}${unit && unit !== '°' ? ' ' : ''}${unit}`
export const resultText = (r: TestResult, t: Pick<Test, 'unit'>) =>
  withUnit(r.left != null || r.right != null ? `L ${r.left ?? '–'} · R ${r.right ?? '–'}` : (r.value ?? '–'), t.unit)
