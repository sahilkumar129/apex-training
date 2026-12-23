import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { addDays } from '../core/dates'
import type { Limits, PlaceState, ProgramState, World } from '../core/types'
import { limits as defaultLimits } from '../seed/body'
import { useLive, useToday, WorldContext } from './hooks'
import { all, between } from './records'
import { startStore } from './sync'

/** Days of sessions and check-ins the rules look back on. */
const WINDOW = 200

export function WorldProvider({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const { user } = useAuth()
  const userId = user?.id ?? null
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState<Error | null>(null)

  useEffect(() => {
    let stop: (() => void) | undefined
    let gone = false
    startStore(userId).then(
      (s) => {
        if (gone) s()
        else {
          stop = s
          setReady(true)
        }
      },
      (e) => setFailed(e instanceof Error ? e : new Error(String(e))),
    )
    return () => {
      gone = true
      stop?.()
    }
  }, [userId])

  const from = addDays(useToday(), -WINDOW)
  const base = useLive(async () => {
    const [sites, exercises, plans, clearances, paths, moves, ticks, tests, results, settings] = await Promise.all([
      all('site'), all('exercise'), all('plan'), all('clearance'), all('path'), all('move'), all('tick'), all('test'), all('result'), all('setting'),
    ])
    return { sites, exercises, plans, clearances, paths, moves, ticks, tests, results, settings }
  }, [])
  const checkIns = useLive(() => between('checkin', from), [from])
  const sessions = useLive(() => between('session', from), [from])

  const world = useMemo<World | null>(() => {
    if (!base || !checkIns || !sessions) return null
    const plans = base.plans.toSorted((a, b) => a.createdAt.localeCompare(b.createdAt))
    const plan = plans.at(-1)
    if (!plan) return null
    const setting = <T,>(id: string) => base.settings.find((s) => s.id === id) as T | undefined
    return {
      sites: base.sites.toSorted((a, b) => a.order - b.order),
      exercises: new Map(base.exercises.map((e) => [e.id, e])),
      plans,
      plan,
      clearances: new Map(base.clearances.toSorted((a, b) => a.order - b.order).map((c) => [c.id, c])),
      paths: base.paths.toSorted((a, b) => a.order - b.order),
      moves: base.moves,
      ticks: new Set(base.ticks.map((t) => t.id)),
      tests: base.tests.toSorted((a, b) => a.order - b.order),
      results: base.results,
      checkIns: new Map(checkIns.map((c) => [c.date, c])),
      sessions: sessions.toSorted((a, b) => a.date.localeCompare(b.date) || a.slot.localeCompare(b.slot)),
      limits: { ...defaultLimits, ...setting<Limits>('limits') },
      programWeek: setting<ProgramState>('program')?.week ?? 1,
      programSince: setting<ProgramState>('program')?.since,
      place: setting<PlaceState>('place')?.place ?? 'gym',
    }
  }, [base, checkIns, sessions])

  if (failed) throw failed
  if (!ready || !world) return fallback
  return <WorldContext.Provider value={world}>{children}</WorldContext.Provider>
}
