import { useSyncExternalStore } from 'react'
import { useLocation } from 'react-router-dom'
import { applySwUpdate, canShowUpdatePrompt, getNeedRefresh, subscribeSwUpdate } from '../lib/swUpdate'
import { liveSession } from '../store/actions'
import { useWorld } from '../store/hooks'

export function UpdatePrompt() {
  const live = liveSession(useWorld()) != null
  const { pathname } = useLocation()
  const needRefresh = useSyncExternalStore(subscribeSwUpdate, getNeedRefresh)
  if (!needRefresh || !canShowUpdatePrompt(live, pathname)) return null
  return (
    <div className="flex shrink-0 justify-center px-3 py-1" role="status">
      <button type="button" className="min-h-hit-min rounded-full border border-control bg-surface px-4 text-caption text-text-2" onClick={() => void applySwUpdate()}>
        Update ready · tap to refresh
      </button>
    </div>
  )
}
