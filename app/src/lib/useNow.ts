import { useEffect, useState } from 'react'

/** Re-renders only the calling component, once per interval and when the page returns. */
export function useNow(intervalMs: number, enabled = true): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!enabled) return
    const refresh = () => setNow(Date.now())
    refresh()
    const id = window.setInterval(refresh, intervalMs)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [intervalMs, enabled])
  return now
}
