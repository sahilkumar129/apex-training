import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

interface ScreenHeaderProps {
  title: string
  subtitle?: ReactNode
  backTo?: string
  /** Instead of backTo, for screens reached from many places. */
  onBack?: () => void
  backLabel?: string
  right?: ReactNode
}
export function ScreenHeader({ title, subtitle, backTo, onBack, backLabel = 'Back', right }: ScreenHeaderProps) {
  const back = 'no-print -mt-2 mb-0.5 inline-flex min-h-hit-min min-w-hit-min items-center text-callout text-text-2'
  const label = <><ChevronLeft size={18} className="-ml-1" aria-hidden="true" />{backLabel}</>
  return (
    <header className="px-4 pb-1 pt-5">
      {backTo ? <Link to={backTo} className={back}>{label}</Link> : onBack ? <button type="button" onClick={onBack} className={back}>{label}</button> : null}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className={['font-bold tracking-title text-text', backTo || onBack ? 'text-title-2' : 'text-title-1'].join(' ')}>{title}</h1>
          {subtitle ? <p className="mt-0.5 text-callout text-text-3">{subtitle}</p> : null}
        </div>
        {right ? <div className="no-print flex shrink-0 items-center gap-1">{right}</div> : null}
      </div>
    </header>
  )
}

/** A header and one scrolling column. */
export function Screen({ children, footer, ...header }: ScreenHeaderProps & { children: ReactNode; footer?: ReactNode }) {
  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <ScreenHeader {...header} />
        <div className="flex flex-col gap-6 px-4 pb-10 pt-4">{children}</div>
      </div>
      {footer}
    </>
  )
}
