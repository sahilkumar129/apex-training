import type { HTMLAttributes } from 'react'

export type CardTone = 'default' | 'active' | 'done'

const TONE: Record<CardTone, string> = {
  default: 'border-transparent bg-surface',
  // In-progress / the one thing to act on: an accent edge on the same surface.
  active: 'border-accent/60 bg-surface',
  // Finished: same surface; the content uses the dim text tier, never opacity.
  done: 'border-transparent bg-surface',
}

interface CardProps extends HTMLAttributes<HTMLElement> {
  tone?: CardTone
  /** Render as another element (li, section). */
  as?: 'div' | 'li' | 'section'
  padded?: boolean
}

export function Card({
  tone = 'default',
  as: Tag = 'div',
  padded = true,
  className = '',
  ...props
}: CardProps) {
  return (
    <Tag
      className={[
        'rounded-card border',
        TONE[tone],
        padded ? 'p-4' : '',
        className,
      ].join(' ')}
      {...props}
    />
  )
}
