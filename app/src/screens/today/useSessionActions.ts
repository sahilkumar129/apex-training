import { useNavigate } from 'react-router-dom'
import type { IsoDate, PlanSession } from '../../core/types'
import { showToast } from '../../lib/toast'
import { begin, deleteSession, liveSession, skipPlanned } from '../../store/actions'
import { useWorld } from '../../store/hooks'

/** Start, log or skip a planned session on a date. One live session at a time. */
export function useSessionActions() {
  const w = useWorld()
  const navigate = useNavigate()
  return {
    start: async (ps: PlanSession, date: IsoDate, allDone = false) => {
      const live = liveSession(w)
      if (live) {
        showToast(`Finish “${live.title}” first`)
        navigate(`/session/${live.id}`)
        return
      }
      const s = await begin(ps, date, w, { allDone })
      navigate(`/session/${s.id}${allDone ? '?finish=1' : ''}`)
    },
    skip: async (ps: PlanSession, date: IsoDate) => {
      const s = await skipPlanned(ps, date, w)
      showToast(`${ps.title} skipped`, { actionLabel: 'Undo', onAction: () => void deleteSession(s.id) })
    },
  }
}
