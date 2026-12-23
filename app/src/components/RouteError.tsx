import { useRouteError } from 'react-router-dom'
import { RecoveryScreen } from './AppErrorBoundary'

/** Router-level error element: a failed render or chunk load shows the recovery screen. */
export function RouteError() {
  const error = useRouteError()
  return (
    <RecoveryScreen
      error={error instanceof Error ? error : new Error(String(error))}
    />
  )
}
