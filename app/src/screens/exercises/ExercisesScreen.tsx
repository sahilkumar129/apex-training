import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Screen } from '../../components/ScreenHeader'
import { Sheet } from '../../components/Sheet'
import { Button } from '../../components/ui/Button'
import { Field, Hint, List, Row } from '../../components/ui/fields'
import { isCleared } from '../../core/clearance'
import { newId } from '../../store/actions'
import { useWorld } from '../../store/hooks'
import { ExerciseForm } from './ExerciseForm'

export default function ExercisesScreen() {
  const w = useWorld()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState(false)
  const planned = new Set(w.plan.days.flat().flatMap((s) => s.items.map((i) => i.exerciseId)))
  const found = [...w.exercises.values()].filter((e) => e.name.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => a.name.localeCompare(b.name))
  return (
    <Screen title="Exercises" subtitle={`${w.exercises.size} in your library`} backTo="/settings" backLabel="Settings" right={<Button size="min" variant="ghost" onClick={() => setAdding(true)}>New</Button>}>
      <Field label="Search" type="search" value={q} onChange={setQ} />
      {found.length ? <List>{found.map((e) => <Row key={e.id} to={`/exercise/${e.id}`} title={e.name} detail={planned.has(e.id) ? 'In your week' : e.clearanceId && !isCleared(w.clearances.get(e.clearanceId)) ? 'Not cleared yet' : undefined} />)}</List> : <Hint>No exercise has that name.</Hint>}
      <Sheet open={adding} title="New exercise" onClose={() => setAdding(false)}>
        <ExerciseForm start={{ id: newId(), name: '', log: 'reps', cues: [], stress: [], sites: [] }} onSaved={(e) => navigate(`/exercise/${e.id}`)} />
      </Sheet>
    </Screen>
  )
}
