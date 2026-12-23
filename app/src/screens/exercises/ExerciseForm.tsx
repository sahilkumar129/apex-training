import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Field, Select, Toggle } from '../../components/ui/fields'
import { activeSites } from '../../core/body'
import type { Exercise, LogKind } from '../../core/types'
import { STRESSES } from '../../core/week'
import { showToast } from '../../lib/toast'
import { useWorld } from '../../store/hooks'
import { put } from '../../store/records'

const LOGS: { id: LogKind; name: string }[] = [
  { id: 'reps', name: 'Sets and reps' }, { id: 'hold', name: 'Holds' }, { id: 'time', name: 'Time' }, { id: 'distance', name: 'Distance' }, { id: 'tick', name: 'Only done or not' },
]
const flip = <T,>(list: T[], x: T) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x])

export function ExerciseForm({ start, onSaved }: { start: Exercise; onSaved: (e: Exercise) => void }) {
  const w = useWorld()
  const [e, setE] = useState(start)
  const [cues, setCues] = useState(start.cues.join('\n'))
  const patch = (p: Partial<Exercise>) => setE({ ...e, ...p })
  return (
    <div className="flex flex-col gap-4">
      <Field label="Name" value={e.name} onChange={(name) => patch({ name })} />
      <Select label="How is it logged?" value={e.log} onChange={(log) => patch({ log })} options={LOGS} />
      <Field label="Cues, one per line" multiline value={cues} onChange={setCues} />
      <Field label="At home, without equipment" value={e.home ?? ''} onChange={(home) => patch({ home: home || undefined })} />
      <div>
        <p className="mb-2 text-callout text-text-2">Loads these sites</p>
        <div className="flex flex-wrap gap-2">{activeSites(w.sites).map((s) => <Toggle key={s.id} label={s.name} value={e.sites.includes(s.id)} onChange={() => patch({ sites: flip(e.sites, s.id) })} />)}</div>
      </div>
      <div>
        <p className="mb-2 text-callout text-text-2">Counts as</p>
        <div className="flex flex-wrap gap-2">{STRESSES.map((s) => <Toggle key={s.id} label={s.name} value={e.stress.includes(s.id)} onChange={() => patch({ stress: flip(e.stress, s.id) })} />)}</div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Toggle label="Can use weight" value={!!e.loadable} onChange={(loadable) => patch({ loadable })} />
        <Toggle label="Each side" value={!!e.perSide} onChange={(perSide) => patch({ perSide })} />
        <Toggle label="Ask for effort" value={!!e.askEffort} onChange={(askEffort) => patch({ askEffort })} />
      </div>
      <Select label="Needs clearance" value={e.clearanceId ?? ''} onChange={(id) => patch({ clearanceId: id || undefined })} options={[{ id: '', name: 'No' }, ...[...w.clearances.values()].map((c) => ({ id: c.id, name: c.name }))]} />
      <Select label="Path" value={e.pathId ?? ''} onChange={(id) => patch({ pathId: id || undefined })} options={[{ id: '', name: 'None' }, ...w.paths.map((p) => ({ id: p.id, name: p.name }))]} />
      <Button
        disabled={!e.name.trim()}
        onClick={async () => {
          const next = { ...e, name: e.name.trim(), cues: cues.split('\n').map((c) => c.trim()).filter(Boolean) }
          await put('exercise', next)
          showToast('Exercise saved')
          onSaved(next)
        }}
      >
        Save exercise
      </Button>
    </div>
  )
}
