import { Activity, CalendarCheck, CalendarDays, TrendingUp, type LucideIcon } from 'lucide-react'
import { NavLink, useLocation } from 'react-router-dom'

const TABS: { to: string; label: string; icon: LucideIcon; also: string[] }[] = [
  { to: '/today', label: 'Today', icon: CalendarCheck, also: ['/settings', '/notes', '/exercises'] },
  { to: '/week', label: 'Week', icon: CalendarDays, also: [] },
  { to: '/progress', label: 'Progress', icon: TrendingUp, also: ['/exercise/'] },
  { to: '/body', label: 'Body', icon: Activity, also: ['/report'] },
]

export function TabBar() {
  const { pathname } = useLocation()
  return (
    <nav className="shrink-0 border-t border-hairline bg-bg" style={{ paddingBottom: 'var(--safe-bottom)' }} aria-label="Primary">
      <ul className="grid grid-cols-4">
        {TABS.map(({ to, label, icon: Icon, also }) => {
          const active = [to, ...also].some((p) => pathname.startsWith(p))
          return (
            <li key={to}>
              <NavLink
                to={to}
                onClick={(e) => {
                  if (pathname !== to) return
                  e.preventDefault()
                  document.querySelector('.overflow-y-auto')?.scrollTo({ top: 0, behavior: 'smooth' })
                }}
                className={['relative flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 text-label font-medium', active ? 'text-accent' : 'text-text-3'].join(' ')}
              >
                {active ? <span className="absolute inset-x-6 top-0 h-[3px] rounded-full bg-accent" /> : null}
                <Icon size={24} aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
