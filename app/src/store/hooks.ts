import { liveQuery } from 'dexie'
import { createContext, useContext, useEffect, useState } from 'react'
import { useNow } from '../lib/useNow'
import { localDate } from '../core/dates'
import type { IsoDate, World } from '../core/types'

/** Re-reads whenever the data it touched changes. Undefined while loading. */
export function useLive<T>(query: () => Promise<T>, deps: unknown[]): T | undefined {
  const [value, setValue] = useState<{ v: T } | undefined>()
  useEffect(() => {
    const sub = liveQuery(query).subscribe({
      next: (v) => setValue({ v }),
      error: (e) => console.error('Reading local data failed', e),
    })
    return () => sub.unsubscribe()
    // The caller lists what the query depends on.
  }, deps)
  return value?.v
}

/** Today's local date; changes at midnight while the app stays open. */
export function useToday(): IsoDate {
  return localDate(new Date(useNow(60_000)))
}

export const WorldContext = createContext<World | null>(null)
export function useWorld(): World {
  const w = useContext(WorldContext)
  if (!w) throw new Error('useWorld needs WorldProvider')
  return w
}
