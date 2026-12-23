import { useState } from 'react'
import { Sheet } from '../../components/Sheet'
import { Field, List, Row } from '../../components/ui/fields'
import { isCleared } from '../../core/clearance'
import type { Exercise } from '../../core/types'
import { useWorld } from '../../store/hooks'

export function ExercisePicker({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (ex: Exercise) => void }) {
  const w = useWorld()
  const [q, setQ] = useState('')
  const found = [...w.exercises.values()].filter((e) => e.name.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => a.name.localeCompare(b.name))
  return (
    <Sheet open={open} title="Add an exercise" onClose={onClose}>
      <div className="flex flex-col gap-3">
        <Field label="Search" type="search" value={q} onChange={setQ} />
        {found.length ? (
          <List>
            {found.map((e) =>
              e.clearanceId && !isCleared(w.clearances.get(e.clearanceId)) ? (
                <Row key={e.id} title={<span className="text-text-3">{e.name}</span>} detail="Not cleared yet" />
              ) : (
                <Row key={e.id} title={e.name} onClick={() => { onPick(e); setQ(''); onClose() }} />
              ),
            )}
          </List>
        ) : (
          <p className="text-callout text-text-3">No exercise has that name. You can create one in Settings, under Exercises.</p>
        )}
      </div>
    </Sheet>
  )
}
