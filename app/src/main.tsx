import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import { registerSW } from 'virtual:pwa-register'
import { AppChrome } from './App'
import { AuthGate } from './auth/AuthGate'
import { AuthProvider } from './auth/AuthProvider'
import { AppErrorBoundary } from './components/AppErrorBoundary'
import './index.css'
import { initSwUpdate } from './lib/swUpdate'
import { router } from './routes'
import { WorldProvider } from './store/WorldProvider'

// A lazy screen whose file is gone (new deploy, stale cache): reload once to fetch the new build.
window.addEventListener('vite:preloadError', () => {
  if (sessionStorage.getItem('apex.preloadReload')) return
  sessionStorage.setItem('apex.preloadReload', '1')
  window.location.reload()
})

if (import.meta.env.PROD) initSwUpdate(registerSW)

const loading = (
  <AppChrome>
    <div className="flex flex-1 items-center justify-center text-callout text-text-3">Loading your training…</div>
  </AppChrome>
)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <AuthProvider>
        <AuthGate>
          <WorldProvider fallback={loading}>
            <RouterProvider router={router} />
          </WorldProvider>
        </AuthGate>
      </AuthProvider>
    </AppErrorBoundary>
  </StrictMode>,
)
