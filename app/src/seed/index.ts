import { localDate } from '../core/dates'
import type { Kind, KindMap, Note } from '../core/types'
import { clearances, limits, results, sites, tests } from './body'
import { demoClearances, demoRows } from './demo'
import { exercises } from './exercises'
import notes from './notes.json'
import { firstMoves, paths } from './paths'
import { firstPlan } from './plan'

export type SeedRow = { [K in Kind]: { kind: K; data: KindMap[K] } }[Kind]

const rows = <K extends Kind>(kind: K, list: KindMap[K][]) => list.map((data) => ({ kind, data })) as SeedRow[]

/** The starting content. After the first run it lives in the database and is edited there. */
export function seedRows(now: Date): SeedRow[] {
  const demo = Boolean(import.meta.env.VITE_DEMO)
  // The sample athlete started ten weeks ago.
  const start = demo ? new Date(now.getTime() - 70 * 86_400_000) : now
  return [
    ...rows('site', sites),
    ...rows('exercise', exercises),
    ...rows('plan', [firstPlan(start.toISOString())]),
    ...rows('clearance', demo ? demoClearances(clearances, start) : clearances),
    ...rows('path', paths),
    ...rows('move', firstMoves(start.toISOString(), localDate(start))),
    ...rows('test', tests),
    ...rows('result', results),
    ...rows('note', notes as Note[]),
    ...rows('setting', [limits, { id: 'program', week: 2 }, { id: 'place', place: 'gym' }]),
    ...(demo ? demoRows(now) : []),
  ]
}
