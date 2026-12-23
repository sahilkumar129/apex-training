import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { covered, exerciseTrends, keyExercises, periodOf, siteTrends, stepsEarned, testTrends, type Period, type Trends } from '../../core/progress'
import { RANGES, rangeStart, type RangeId } from '../../core/trends'
import type { CheckIn, IsoDate, Session } from '../../core/types'
import { useLive, useToday, useWorld } from '../../store/hooks'
import { between, firstDate } from '../../store/records'

/** The period is in the address, so going back returns to the same view. */
export function useRange(): [RangeId, (r: RangeId) => void] {
  const [params, setParams] = useSearchParams()
  const range = RANGES.find((r) => r.id === params.get('range'))?.id ?? '4w'
  const set = (r: RangeId) => {
    const next = new URLSearchParams(params)
    if (r === '4w') next.delete('range')
    else next.set('range', r)
    setParams(next, { replace: true })
  }
  return [range, set]
}

interface Loaded {
  range: RangeId
  today: IsoDate
  period: Period
  first?: IsoDate
  sessions: Session[]
  checkIns: CheckIn[]
}
export interface TrendsData extends Loaded {
  trends: Trends
}
export function useTrends(range: RangeId): TrendsData | undefined {
  const w = useWorld()
  const today = useToday()
  const loaded = useLive(async (): Promise<Loaded> => {
    const starts = [await firstDate('session'), await firstDate('checkin')].filter((d) => d != null)
    const first = starts.sort()[0]
    const period = periodOf(range, today, first)
    // The time chart shows whole weeks or months, so it can start a little earlier.
    const from = [period.prev?.from ?? period.from, rangeStart(range, today, first)].sort()[0]
    return { range, today, period, first, sessions: await between('session', from, today), checkIns: await between('checkin', from, today) }
  }, [range, today])
  return useMemo(() => {
    if (!loaded) return undefined
    const { period, sessions, checkIns, first } = loaded
    const trends: Trends = {
      period,
      comparable: covered(period.prev, first),
      exercises: exerciseTrends(sessions, period, w),
      key: keyExercises(w),
      tests: testTrends(period, w, loaded.today),
      sites: siteTrends(checkIns, period, w.sites),
      steps: stepsEarned(period, w.paths, w.moves),
    }
    return { ...loaded, trends }
  }, [loaded, w])
}
