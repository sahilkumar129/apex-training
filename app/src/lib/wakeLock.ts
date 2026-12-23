interface WakeLockSentinelLike {
  release: () => Promise<void>
}
interface NavigatorLike {
  wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> }
}
interface DocumentLike {
  visibilityState: string
  addEventListener: (type: string, fn: () => void) => void
  removeEventListener: (type: string, fn: () => void) => void
}

/**
 * Keeps the screen on while a session is live. Feature-detected, re-acquired when
 * the page becomes visible again (the browser drops the lock when hidden), and
 * released on stop.
 */
export function createWakeLock(nav: NavigatorLike, doc: DocumentLike) {
  let sentinel: WakeLockSentinelLike | null = null
  let wanted = false

  const acquire = async () => {
    if (!wanted || !nav.wakeLock || doc.visibilityState !== 'visible' || sentinel) return
    try {
      sentinel = await nav.wakeLock.request('screen')
    } catch {
      sentinel = null // denied or unsupported right now; try again on next visibility
    }
  }
  const onVisibility = () => {
    if (doc.visibilityState === 'visible') {
      sentinel = null
      void acquire()
    }
  }

  return {
    start() {
      wanted = true
      doc.addEventListener('visibilitychange', onVisibility)
      void acquire()
    },
    async stop() {
      wanted = false
      doc.removeEventListener('visibilitychange', onVisibility)
      const s = sentinel
      sentinel = null
      try {
        await s?.release()
      } catch {
        // already released
      }
    },
    get held() {
      return sentinel != null
    },
  }
}
