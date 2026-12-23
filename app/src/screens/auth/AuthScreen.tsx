import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { useAuth } from '../../auth/AuthProvider'

const FIELD_CLASS =
  'mt-2 w-full rounded-card border border-hairline bg-bg px-3 py-3 text-callout text-text'

export function AuthScreen() {
  const { signInWithPassword, sendPasswordReset } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [resetMode, setResetMode] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitting(true)
    setMessage(null)
    const trimmed = email.trim()
    const result = resetMode
      ? await sendPasswordReset(trimmed)
      : await signInWithPassword(trimmed, password)
    setSubmitting(false)
    if (result.error) {
      setMessage(result.error)
      return
    }
    if (resetMode) {
      setMessage('Check your email for the reset link.')
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col justify-center px-6">
      <h1 className="text-title-1 tracking-title font-semibold text-text">Apex</h1>
      <p className="mt-2 text-callout text-text-3">
        {resetMode
          ? 'We will email a link so you can set a new password.'
          : 'Sign in to sync your training log.'}
      </p>
      <form className="mt-6 space-y-4" onSubmit={(event) => void onSubmit(event)}>
        <label className="block text-callout text-text-3">
          Email
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={FIELD_CLASS}
          />
        </label>
        {resetMode ? null : (
          <label className="block text-callout text-text-3">
            Password
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={FIELD_CLASS}
            />
          </label>
        )}
        <Button type="submit" fullWidth disabled={submitting}>
          {submitting
            ? resetMode
              ? 'Sending…'
              : 'Signing in…'
            : resetMode
              ? 'Send reset link'
              : 'Sign in'}
        </Button>
      </form>
      <button
        type="button"
        className="mt-4 min-h-10 text-left text-callout text-text-3"
        onClick={() => {
          setResetMode((prev) => !prev)
          setMessage(null)
        }}
      >
        {resetMode ? 'Back to sign in' : 'Forgot password?'}
      </button>
      {message ? (
        <p className="mt-4 text-callout text-text-3">{message}</p>
      ) : null}
    </div>
  )
}
