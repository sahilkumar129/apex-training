import { useEffect, useState } from 'react'
import { tokenMs } from './motion'

/**
 * Keeps something mounted through its exit animation. `mounted` stays true for
 * the motion token's duration after `open` goes false; `closing` marks that
 * window. Under reduced motion (token = 0) or without CSS it unmounts at once.
 */
export function usePresence(
  open: boolean,
  token: `--dur-${string}`,
): { mounted: boolean; closing: boolean } {
  const [rendered, setRendered] = useState(open)
  // Derived during render, not in an effect: opening is the only way back in.
  if (open && !rendered) setRendered(true)

  useEffect(() => {
    if (open || !rendered) return
    const ms = tokenMs(token)
    if (ms <= 0) return
    const t = window.setTimeout(() => setRendered(false), ms + 40)
    return () => window.clearTimeout(t)
  }, [open, rendered, token])

  const mounted = open || (rendered && tokenMs(token) > 0)
  return { mounted, closing: mounted && !open }
}
