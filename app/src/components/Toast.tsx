import { useState, useSyncExternalStore } from 'react'
import { dismissToast, getToast, subscribeToast } from '../lib/toast'
import { usePresence } from '../lib/usePresence'

export function Toast() {
  const toast = useSyncExternalStore(subscribeToast, getToast)
  // Keep the last toast mounted while it animates out.
  const [shown, setShown] = useState(toast)
  if (toast && toast !== shown) setShown(toast)
  const { mounted, closing } = usePresence(toast != null, '--dur-fast')

  if (!mounted || !shown) return null
  return (
    <div
      role="status"
      className="pointer-events-none absolute inset-x-0 bottom-20 z-50 flex justify-center px-4"
    >
      <div
        key={shown.id}
        className={[
          closing ? 'toast-out' : 'toast-in',
          'pointer-events-auto flex items-center gap-3 rounded-control border border-hairline-strong bg-surface-3 px-4 py-2 text-callout text-text',
        ].join(' ')}
      >
        <span>{shown.text}</span>
        {shown.actionLabel && !closing ? (
          <button
            type="button"
            className="min-h-hit-min px-2 font-semibold text-text"
            onClick={() => {
              shown.onAction?.()
              dismissToast()
            }}
          >
            {shown.actionLabel}
          </button>
        ) : null}
      </div>
    </div>
  )
}
