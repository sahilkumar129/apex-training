import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Screen } from '../../components/ScreenHeader'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { IconButton } from '../../components/ui/IconButton'
import { Block, Confirm, Field, Hint, Select, Stepper } from '../../components/ui/fields'
import { gateFor, position } from '../../core/gates'
import type { Path, Req, Step } from '../../core/types'
import { showToast } from '../../lib/toast'
import { newId } from '../../store/actions'
import { useToday, useWorld } from '../../store/hooks'
import { put, remove } from '../../store/records'

export default function PathEditScreen() {
  const { id = '' } = useParams()
  const path = useWorld().paths.find((p) => p.id === id)
  if (!path) return <Screen title="Path not found" backTo="/progress" backLabel="Progress"><Hint>It was removed.</Hint></Screen>
  return <Editor key={path.id} path={path} />
}

function Editor({ path }: { path: Path }) {
  const w = useWorld()
  const navigate = useNavigate()
  const [p, setP] = useState(path)
  const [deleting, setDeleting] = useState(false)
  const current = position(path, w.moves).step.id
  const steps = (f: (s: Step[]) => Step[]) => setP({ ...p, steps: f(p.steps) })
  const swap = (i: number, j: number) => steps((s) => { const n = [...s]; [n[i], n[j]] = [n[j], n[i]]; return n })
  return (
    <Screen title={`Edit ${path.name}`} backTo={`/progress/path/${path.id}`} backLabel="Cancel">
      <Field label="Name" value={p.name} onChange={(name) => setP({ ...p, name })} />
      <Field label="Why it matters" multiline value={p.why} onChange={(why) => setP({ ...p, why })} />
      <Block title="Steps">
        {p.steps.map((s, i) => (
          <Card key={s.id} className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <p className="num text-caption text-text-3">Step {i + 1}{s.id === current ? ' · you are here' : ''}</p>
              <div className="-mr-2 flex">
                <IconButton icon={ArrowUp} aria-label={`Move ${s.title} up`} disabled={i === 0} onClick={() => swap(i, i - 1)} />
                <IconButton icon={ArrowDown} aria-label={`Move ${s.title} down`} disabled={i === p.steps.length - 1} onClick={() => swap(i, i + 1)} />
                <IconButton icon={Trash2} aria-label={`Remove ${s.title}`} disabled={s.id === current || p.steps.length === 1} onClick={() => steps((x) => x.filter((y) => y.id !== s.id))} />
              </div>
            </div>
            <Field label="Title" value={s.title} onChange={(title) => steps((x) => x.map((y) => (y.id === s.id ? { ...y, title } : y)))} />
            <Field label="What to do" multiline value={s.work} onChange={(work) => steps((x) => x.map((y) => (y.id === s.id ? { ...y, work } : y)))} />
            {i > 0 ? <Gate path={p} step={s} onChange={(gate) => steps((x) => x.map((y) => (y.id === s.id ? { ...y, gate } : y)))} /> : null}
          </Card>
        ))}
        <Button variant="ghost" onClick={() => steps((s) => [...s, { id: newId(), title: 'New step', work: '', gate: [] }])}><Plus size={18} className="mr-1.5" aria-hidden="true" />Add a step</Button>
      </Block>
      <div className="flex flex-col gap-2">
        <Button disabled={!p.name.trim() || p.steps.some((s) => !s.title.trim())} onClick={async () => { await put('path', p); showToast('Path saved'); navigate(`/progress/path/${p.id}`) }}>Save path</Button>
        <Button variant="danger" onClick={() => setDeleting(true)}>Delete path</Button>
      </div>
      <Confirm open={deleting} title={`Delete ${path.name}?`} body="The path disappears from Progress. Your sessions stay." action="Delete" onClose={() => setDeleting(false)} onConfirm={() => { void remove('path', path.id); navigate('/progress') }} />
    </Screen>
  )
}

type Kind = 'manual' | 'weeks' | 'clearance' | 'test'
function Gate({ path, step, onChange }: { path: Path; step: Step; onChange: (g: Req[]) => void }) {
  const w = useWorld()
  const today = useToday()
  const [kind, setKind] = useState<Kind | ''>('')
  const [text, setText] = useState('')
  const [n, setN] = useState(3)
  const [clearanceId, setClearance] = useState([...w.clearances.keys()][0] ?? '')
  const [testId, setTest] = useState(w.tests[0]?.id ?? '')
  // Evaluated as if this were the next step, only to read each condition's label.
  const labels = gateFor({ ...path, id: '', steps: [{ ...step, id: '-', gate: [] }, step] }, w, today).reqs
  const add = () => {
    const id = newId()
    const req: Req = kind === 'weeks' ? { id, type: 'weeks', weeks: n } : kind === 'clearance' ? { id, type: 'clearance', clearanceId } : kind === 'test' ? { id, type: 'test', testId, min: n } : { id, type: 'manual', text: text.trim() }
    onChange([...step.gate, req])
    setKind('')
    setText('')
  }
  return (
    <div>
      <p className="text-callout text-text-2">Conditions to reach it</p>
      <ul>
        {labels.map((r) => (
          <li key={r.req.id} className="flex items-center justify-between gap-2 text-callout text-text">
            {r.label}
            <IconButton icon={Trash2} size={18} aria-label={`Remove condition: ${r.label}`} onClick={() => onChange(step.gate.filter((g) => g.id !== r.req.id))} />
          </li>
        ))}
      </ul>
      <div className="mt-2 flex flex-col gap-3">
        <Select<Kind | ''> label="Add a condition" value={kind} onChange={setKind} options={[{ id: '', name: 'Choose…' }, { id: 'manual', name: 'Something I confirm myself' }, { id: 'weeks', name: 'Weeks trained at the step before' }, { id: 'clearance', name: 'A clearance' }, { id: 'test', name: 'A test result' }]} />
        {kind === 'manual' ? <Field label="What must be true?" value={text} onChange={setText} /> : null}
        {kind === 'clearance' ? <Select label="Clearance" value={clearanceId} onChange={setClearance} options={[...w.clearances.values()].map((c) => ({ id: c.id, name: c.name }))} /> : null}
        {kind === 'test' ? <Select label="Test" value={testId} onChange={setTest} options={w.tests.map((t) => ({ id: t.id, name: `${t.name} (${t.unit})` }))} /> : null}
        {kind === 'weeks' || kind === 'test' ? <Stepper label={kind === 'weeks' ? 'Weeks' : 'Result needed'} min={1} value={n} onChange={setN} /> : null}
        {kind ? <Button size="min" variant="ghost" disabled={kind === 'manual' && !text.trim()} onClick={add}>Add condition</Button> : null}
      </div>
    </div>
  )
}
