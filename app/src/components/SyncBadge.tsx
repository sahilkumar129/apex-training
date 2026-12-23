import { Link } from 'react-router-dom'
import { useOnline, usePending, useSyncStatus } from '../store/syncHooks'

/** Quiet unless something needs to be known. Training always works from this device. */
export function SyncBadge() {
  const { enabled, error } = useSyncStatus()
  const pending = usePending()
  const online = useOnline()
  if (!enabled || pending === 0 || (online && !error)) return null
  return (
    <Link to="/settings" role="status" className="flex min-h-hit-min shrink-0 items-center justify-center border-b border-hairline bg-surface px-3 text-caption text-text-2">
      {online ? 'Not synced yet · saved on this device · details' : 'Offline · saved on this device'}
    </Link>
  )
}
