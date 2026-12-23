import type { ComponentType } from 'react'
import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AppShell } from './App'
import { RouteError } from './components/RouteError'
import { SessionScreen } from './screens/session/SessionScreen'
import { TodayScreen } from './screens/today/TodayScreen'
import { WeekScreen } from './screens/week/WeekScreen'

/** Screens outside the first tabs load when they are opened. */
const page = (load: () => Promise<{ default: ComponentType }>) => async () => ({ Component: (await load()).default })

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    errorElement: <RouteError />,
    hydrateFallbackElement: <div />,
    children: [
      { path: '/today', element: <TodayScreen /> },
      { path: '/session/:id', element: <SessionScreen /> },
      { path: '/week', element: <WeekScreen /> },
      { path: '/week/changes', lazy: page(() => import('./screens/week/PlanChangesScreen')) },
      { path: '/plan/edit', lazy: page(() => import('./screens/week/PlanEditScreen')) },
      { path: '/progress', lazy: page(() => import('./screens/progress/ProgressScreen')) },
      { path: '/progress/area/:id', lazy: page(() => import('./screens/progress/AreaScreen')) },
      { path: '/progress/path/:id', lazy: page(() => import('./screens/progress/PathScreen')) },
      { path: '/progress/path/:id/edit', lazy: page(() => import('./screens/progress/PathEditScreen')) },
      { path: '/exercises', lazy: page(() => import('./screens/exercises/ExercisesScreen')) },
      { path: '/exercise/:id', lazy: page(() => import('./screens/exercises/ExerciseScreen')) },
      { path: '/body', lazy: page(() => import('./screens/body/BodyScreen')) },
      { path: '/body/site/:id', lazy: page(() => import('./screens/body/SiteScreen')) },
      { path: '/body/clearances', lazy: page(() => import('./screens/body/ClearancesScreen')) },
      { path: '/body/tests', lazy: page(() => import('./screens/body/TestsScreen')) },
      { path: '/body/test/:id', lazy: page(() => import('./screens/body/TestScreen')) },
      { path: '/report', lazy: page(() => import('./screens/body/ReportScreen')) },
      { path: '/notes', lazy: page(() => import('./screens/settings/NotesScreen')) },
      { path: '/settings', lazy: page(() => import('./screens/settings/SettingsScreen')) },
      { path: '*', element: <Navigate to="/today" replace /> },
    ],
  },
])
