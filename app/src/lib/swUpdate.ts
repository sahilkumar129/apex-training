// Service-worker update state (BUG-05). The app never reloads itself when a new
// build is waiting: a reload mid-session would discard in-flight work. Instead
// the waiting state is surfaced to the UI, which offers an explicit, quiet
// "Update ready" action at a safe moment.

type RegisterSW = (options: {
  immediate?: boolean
  onNeedRefresh?: () => void
}) => (reloadPage?: boolean) => Promise<void>

const SESSION_ROUTE_PREFIXES = ['/session', '/plan/edit']

let needRefresh = false
let applyUpdateFn: ((reloadPage?: boolean) => Promise<void>) | null = null
const listeners = new Set<() => void>()

function emit() {
  for (const listener of listeners) listener()
}

export function initSwUpdate(register: RegisterSW) {
  applyUpdateFn = register({
    immediate: true,
    onNeedRefresh() {
      needRefresh = true
      emit()
    },
  })
}

export function subscribeSwUpdate(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getNeedRefresh() {
  return needRefresh
}

export async function applySwUpdate() {
  await applyUpdateFn?.(true)
}

/** The pill is hidden while a session is live or on any logging route. */
export function canShowUpdatePrompt(hasLive: boolean, pathname: string) {
  if (hasLive) return false
  return !SESSION_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
}

/** Test-only reset. */
export function resetSwUpdateForTests() {
  needRefresh = false
  applyUpdateFn = null
  listeners.clear()
}
