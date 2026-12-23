import type { ButtonHTMLAttributes, ReactNode } from 'react'

export type ButtonVariant = 'primary' | 'ghost' | 'quiet' | 'danger'
export type ButtonSize = 'comfort' | 'min'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
  variant?: ButtonVariant
  /** comfort = 52 px primary actions; min = 44 px secondary controls. */
  size?: ButtonSize
  fullWidth?: boolean
  /** Disables the button and keeps its label; the caller swaps the label text. */
  loading?: boolean
}

const VARIANT: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-on-accent hover:brightness-95',
  ghost: 'bg-surface-3 text-text hover:brightness-110',
  // For optional extras that should not compete with the content above them.
  quiet: 'bg-transparent text-text-2',
  danger: 'bg-danger-tint text-danger',
}

// Disabled never fades: flat surface and the disabled text color.
const DISABLED =
  'disabled:bg-surface-2 disabled:text-text-disabled disabled:hover:brightness-100'

const SIZE: Record<ButtonSize, string> = {
  comfort: 'min-h-hit-comfort',
  min: 'min-h-hit-min',
}

export function Button({
  children,
  variant = 'primary',
  size = 'comfort',
  fullWidth,
  loading,
  className = '',
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={[
        'inline-flex items-center justify-center rounded-control px-4 text-headline font-semibold transition',
        SIZE[size],
        VARIANT[variant],
        DISABLED,
        fullWidth ? 'w-full' : '',
        className,
      ].join(' ')}
      {...props}
    >
      {children}
    </button>
  )
}
