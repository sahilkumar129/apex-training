import { isAuthRetryableFetchError, type User } from '@supabase/supabase-js'

/** The user of the session Supabase keeps in localStorage, without validating its token. */
function storedSessionUser(): User | null {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (!key || !/^sb-.+-auth-token$/.test(key)) continue
      const user = JSON.parse(localStorage.getItem(key) ?? 'null')?.user as User | undefined
      if (user?.id) return user
    }
  } catch {
    // Storage unavailable or corrupt: no fallback.
  }
  return null
}

/**
 * Offline with an expired access token, getSession() returns no session because the
 * refresh cannot reach the server, yet the session stays stored and refreshes once
 * online. Keep that user signed in so training can be logged offline.
 */
export function offlineFallbackUser(error?: unknown): User | null {
  const offline = typeof navigator !== 'undefined' && !navigator.onLine
  if (!offline && !isAuthRetryableFetchError(error)) return null
  return storedSessionUser()
}
