import { Component, type ReactNode } from 'react'

/** Clears the service worker and its caches, then reloads. IndexedDB is left alone. */
async function resetAppCache() {
  try {
    const regs = await navigator.serviceWorker?.getRegistrations()
    await Promise.all((regs ?? []).map((r) => r.unregister()))
    const keys = await caches?.keys()
    await Promise.all((keys ?? []).map((k) => caches.delete(k)))
  } catch {
    // Best effort: the reload below still runs.
  }
  window.location.reload()
}

type State = { error: Error | null }

/** The recovery screen shown when the app fails to render. */
export function RecoveryScreen({ error }: { error: Error }) {
  return (
    <div className="flex min-h-[100dvh] flex-col justify-center gap-4 bg-bg px-6 text-text">
      <h1 className="text-title-2 tracking-title font-semibold">Apex hit a problem</h1>
      <p className="text-callout text-text-3">
        Your saved data is not affected. Reload to try again. If it keeps happening,
        reset the app cache to fetch the latest version.
      </p>
      <p className="break-words text-caption text-text-3">{error.message}</p>
      <button
        type="button"
        className="min-h-12 rounded-control bg-accent text-callout font-semibold text-on-accent"
        onClick={() => window.location.reload()}
      >
        Reload
      </button>
      <button
        type="button"
        className="min-h-12 rounded-control border border-control text-callout font-medium"
        onClick={() => void resetAppCache()}
      >
        Reset app cache
      </button>
    </div>
  )
}

/** Shows a recovery screen instead of a blank page when the app fails to render. */
export class AppErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  render() {
    if (!this.state.error) return this.props.children
    return <RecoveryScreen error={this.state.error} />
  }
}
