import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sheet } from '../../components/Sheet'
import { Button } from '../../components/ui/Button'
import { Field, Select } from '../../components/ui/fields'
import { AREAS } from '../../core/trends'
import type { AreaId, IsoDate } from '../../core/types'
import { showToast } from '../../lib/toast'
import { beginOther, liveSession } from '../../store/actions'
import { useWorld } from '../../store/hooks'

export function OtherSessionSheet({ date, open, onClose }: { date: IsoDate; open: boolean; onClose: () => void }) {
  const w = useWorld()
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [area, setArea] = useState<AreaId>('engine')
  return (
    <Sheet open={open} title="Other session" onClose={onClose}>
      <form
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault()
          const live = liveSession(w)
          if (live) showToast(`Finish “${live.title}” first`)
          const s = live ?? (await beginOther(title.trim() || 'Other session', area, date, w))
          onClose()
          navigate(`/session/${s.id}`)
        }}
      >
        <Field label="What was it?" value={title} onChange={setTitle} placeholder="Swim, hike, dance class…" />
        <Select label="Area" value={area} onChange={setArea} options={AREAS} />
        <Button type="submit">Open session</Button>
      </form>
    </Sheet>
  )
}
