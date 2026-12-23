import { Dumbbell, HeartPulse, Moon, PersonStanding, Zap, type LucideIcon } from 'lucide-react'
import { AREA_COLOR } from '../core/trends'
import type { AreaId } from '../core/types'

const ICON: Record<AreaId, LucideIcon> = { strength: Dumbbell, movement: PersonStanding, athletic: Zap, engine: HeartPulse, recovery: Moon }

/** The training area as a shape and a colour, so it reads without either one alone. */
export function AreaIcon({ area, size = 'md', quiet }: { area: AreaId; size?: 'sm' | 'md'; quiet?: boolean }) {
  const Icon = ICON[area]
  const color = quiet ? 'var(--text-3)' : AREA_COLOR[area]
  return (
    <span
      aria-hidden="true"
      className={['inline-flex shrink-0 items-center justify-center', size === 'md' ? 'size-11 rounded-control' : 'size-8 rounded-chip'].join(' ')}
      style={{ color, background: `color-mix(in srgb, ${color} 16%, transparent)` }}
    >
      <Icon size={size === 'md' ? 22 : 17} />
    </span>
  )
}
