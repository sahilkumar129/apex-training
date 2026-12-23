import { PasswordForm } from './PasswordForm'

export function SetPasswordScreen() {
  return (
    <div className="flex min-h-0 flex-1 flex-col justify-center px-6">
      <h1 className="text-title-1 tracking-title font-semibold text-text">Set a new password</h1>
      <p className="mt-2 mb-6 text-callout text-text-3">
        Use at least 6 characters. You will stay signed in after saving.
      </p>
      <PasswordForm submitLabel="Save password" />
    </div>
  )
}
