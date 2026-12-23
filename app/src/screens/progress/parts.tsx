import { Minus, TrendingDown, TrendingUp, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Change } from '../../core/progress'
import { WORDS } from './wording'

const ICON: Record<Exclude<Change, 'early'>, [LucideIcon, string]> = {
  better: [TrendingUp, 'text-accent'],
  steady: [Minus, 'text-text-3'],
  slipping: [TrendingDown, 'text-warning'],
}
/** Direction as a word and a shape, not only a colour. */
export function ChangeMark({ change, words = WORDS }: { change: Change; words?: Record<Change, string> }) {
  if (change === 'early') return <span className="text-caption text-text-3">{words.early}</span>
  const [Icon, color] = ICON[change]
  return <span className="inline-flex items-center gap-1 text-caption text-text-2"><Icon size={15} className={color} aria-hidden="true" />{words[change]}</span>
}

/** The change word above the numbers. */
export const Outcome = ({ mark, children }: { mark: ReactNode; children?: ReactNode }) => (
  <span className="flex flex-col items-end gap-0.5">{mark}{children ? <span className="num whitespace-nowrap text-callout text-text">{children}</span> : null}</span>
)
