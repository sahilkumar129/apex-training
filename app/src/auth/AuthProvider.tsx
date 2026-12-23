import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js'
import { offlineFallbackUser } from '../lib/sessionUser'
import { getSupabase, isSupabaseConfigured } from '../lib/supabase'

interface AuthContextValue {
  user: User | null
  session: Session | null
  loading: boolean
  configured: boolean
  recovering: boolean
  signInWithPassword: (
    email: string,
    password: string,
  ) => Promise<{ error?: string }>
  sendPasswordReset: (email: string) => Promise<{ error?: string }>
  updatePassword: (password: string) => Promise<{ error?: string }>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function applyAuthEvent(
  event: AuthChangeEvent,
  setRecovering: (value: boolean) => void,
): void {
  switch (event) {
    case 'PASSWORD_RECOVERY':
      setRecovering(true)
      return
    case 'SIGNED_OUT':
      setRecovering(false)
      return
    case 'INITIAL_SESSION':
    case 'SIGNED_IN':
    case 'TOKEN_REFRESHED':
    case 'USER_UPDATED':
    case 'MFA_CHALLENGE_VERIFIED':
      return
    default: {
      const _exhaustive: never = event
      return _exhaustive
    }
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const configured = isSupabaseConfigured()
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(configured)
  const [recovering, setRecovering] = useState(false)

  useEffect(() => {
    const supabase = getSupabase()
    if (!supabase) {
      setLoading(false)
      return
    }

    void supabase.auth.getSession().then(({ data, error }) => {
      setSession(data.session)
      setUser(data.session?.user ?? offlineFallbackUser(error))
      setLoading(false)
    })

    const { data: sub } = supabase.auth.onAuthStateChange((event, next) => {
      applyAuthEvent(event, setRecovering)
      setSession(next)
      // INITIAL_SESSION is null offline when the token expired; keep the stored user.
      setUser(next?.user ?? (event === 'INITIAL_SESSION' ? offlineFallbackUser() : null))
      setLoading(false)
    })

    return () => sub.subscription.unsubscribe()
  }, [])

  const signInWithPassword = useCallback(async (email: string, password: string) => {
    const supabase = getSupabase()
    if (!supabase) {
      return { error: 'Supabase is not configured' }
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return { error: error?.message }
  }, [])

  const sendPasswordReset = useCallback(async (email: string) => {
    const supabase = getSupabase()
    if (!supabase) {
      return { error: 'Supabase is not configured' }
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    })
    return { error: error?.message }
  }, [])

  const updatePassword = useCallback(async (password: string) => {
    const supabase = getSupabase()
    if (!supabase) {
      return { error: 'Supabase is not configured' }
    }
    const { error } = await supabase.auth.updateUser({ password })
    if (!error) setRecovering(false)
    return { error: error?.message }
  }, [])

  const signOut = useCallback(async () => {
    const supabase = getSupabase()
    if (!supabase) return
    await supabase.auth.signOut()
  }, [])

  const value = useMemo(
    () => ({
      user,
      session,
      loading,
      configured,
      recovering,
      signInWithPassword,
      sendPasswordReset,
      updatePassword,
      signOut,
    }),
    [
      user,
      session,
      loading,
      configured,
      recovering,
      signInWithPassword,
      sendPasswordReset,
      updatePassword,
      signOut,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
