import { useEffect, type ReactNode } from 'react'
import { Link, Outlet, useLocation, useNavigationType } from 'react-router-dom'
import { PhoneFrame } from './components/PhoneFrame'
import { SyncBadge } from './components/SyncBadge'
import { TabBar } from './components/TabBar'
import { Toast } from './components/Toast'
import { UpdatePrompt } from './components/UpdatePrompt'
import { createWakeLock } from './lib/wakeLock'
import { liveSession } from './store/actions'
import { useWorld } from './store/hooks'

const TABS = new Set(['/today', '/week', '/progress', '/body'])
const FULL_SCREEN = ['/session/', '/plan/edit']

export function AppChrome({ children }: { children: ReactNode }) {
  if (import.meta.env.DEV) return <PhoneFrame>{children}</PhoneFrame>
  return (
    <div data-chrome className="mx-auto flex h-[100dvh] w-full max-w-lg flex-col overflow-hidden bg-bg pl-[var(--safe-left)] pr-[var(--safe-right)] pt-[var(--safe-top)]">
      {children}
    </div>
  )
}

export function AppShell() {
  const { pathname, key } = useLocation()
  const navType = useNavigationType()
  const live = liveSession(useWorld())
  const full = FULL_SCREEN.some((p) => pathname.startsWith(p))
  // The first location has key 'default'; it should not animate on startup.
  const motion =
    key === 'default' || navType === 'REPLACE' ? '' : TABS.has(pathname) ? 'route-fade' : navType === 'POP' ? 'route-pop' : 'route-push'

  const awake = live != null && pathname.startsWith('/session/')
  useEffect(() => {
    if (!awake) return
    const lock = createWakeLock(navigator, document)
    lock.start()
    return () => void lock.stop()
  }, [awake])

  return (
    <AppChrome>
      <div className="relative flex h-full min-h-0 flex-1 flex-col overflow-hidden">
        <SyncBadge />
        <UpdatePrompt />
        <div key={pathname} className={`flex min-h-0 flex-1 flex-col overflow-hidden ${motion}`}>
          <Outlet />
        </div>
        <Toast />
        {live && !full && pathname !== '/today' ? (
          <Link to={`/session/${live.id}`} className="no-print flex min-h-hit-comfort shrink-0 items-center justify-between border-t border-accent/50 bg-accent-tint px-4 text-callout">
            <span className="font-semibold text-text">{live.title}</span>
            <span className="text-text-2">Continue</span>
          </Link>
        ) : null}
        {full ? null : <TabBar />}
      </div>
    </AppChrome>
  )
}
