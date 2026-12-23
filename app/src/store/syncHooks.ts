import { useEffect, useState, useSyncExternalStore } from 'react'
import { db } from './db'
import { useLive } from './hooks'
import { getSyncStatus, subscribeSync } from './sync'

export const useSyncStatus = () => useSyncExternalStore(subscribeSync, getSyncStatus)
export const usePending = () => useLive(() => db.records.where('dirty').equals(1).count(), []) ?? 0

export function useOnline(): boolean {
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const f = () => setOnline(navigator.onLine)
    window.addEventListener('online', f)
    window.addEventListener('offline', f)
    return () => {
      window.removeEventListener('online', f)
      window.removeEventListener('offline', f)
    }
  }, [])
  return online
}
