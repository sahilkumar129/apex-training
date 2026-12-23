import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { useAuth } from '../../auth/AuthProvider'
import { validateNewPassword } from '../../lib/authCredentials'

const FIELD_CLASS =
  'mt-2 w-full rounded-card border border-hairline bg-bg px-3 py-3 text-callout text-text'

export function PasswordForm({ submitLabel }: { submitLabel: string }) {
  const { updatePassword } = useAuth()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    const invalid = validateNewPassword(password, confirm)
    if (invalid) {
      setMessage(invalid)
      return
    }
    setSubmitting(true)
    setMessage(null)
    const { error } = await updatePassword(password)
    setSubmitting(false)
    if (!error) {
      setPassword('')
      setConfirm('')
    }
    setMessage(error ?? 'Password updated.')
  }

  return (
    <form className="space-y-4" onSubmit={(event) => void onSubmit(event)}>
      <label className="block text-callout text-text-3">
        New password
        <input
          type="password"
          required
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className={FIELD_CLASS}
        />
      </label>
      <label className="block text-callout text-text-3">
        Confirm password
        <input
          type="password"
          required
          autoComplete="new-password"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          className={FIELD_CLASS}
        />
      </label>
      <Button type="submit" fullWidth disabled={submitting}>
        {submitting ? 'Saving…' : submitLabel}
      </Button>
      {message ? (
        <p className="text-callout text-text-3">{message}</p>
      ) : null}
    </form>
  )
}
