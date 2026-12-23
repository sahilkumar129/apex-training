import type { LucideIcon } from 'lucide-react'
import type { ButtonHTMLAttributes } from 'react'

interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon: LucideIcon
  /** Required: an icon alone has no accessible name. */
  'aria-label': string
  size?: number
}

/** 44 x 44 icon-only control. */
export function IconButton({ icon: Icon, size = 22, className = '', type = 'button', ...props }: IconButtonProps) {
  return (
    <button
      type={type}
      className={[
        'inline-flex size-hit-min shrink-0 items-center justify-center rounded-control text-text-2 disabled:text-text-disabled',
        className,
      ].join(' ')}
      {...props}
    >
      <Icon size={size} aria-hidden="true" />
    </button>
  )
}
