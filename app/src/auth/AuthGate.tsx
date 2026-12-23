import type { ReactNode } from 'react'
import { AppChrome } from '../App'
import { AuthScreen } from '../screens/auth/AuthScreen'
import { SetPasswordScreen } from '../screens/auth/SetPasswordScreen'
import { useAuth } from './AuthProvider'

export function AuthGate({ children }: { children: ReactNode }) {
  const { user, loading, configured, recovering } = useAuth()

  if (!configured) {
    return <>{children}</>
  }

  if (loading) {
    return (
      <AppChrome>
        <div className="flex flex-1 items-center justify-center text-callout text-text-3">
          Loading…
        </div>
      </AppChrome>
    )
  }

  if (recovering) {
    return (
      <AppChrome>
        <SetPasswordScreen />
      </AppChrome>
    )
  }

  if (!user) {
    return (
      <AppChrome>
        <AuthScreen />
      </AppChrome>
    )
  }

  return <>{children}</>
}
