import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AreaIcon } from '../../components/AreaIcon'
import { Sheet } from '../../components/Sheet'
import { Button } from '../../components/ui/Button'
import { Block, Field, Hint } from '../../components/ui/fields'
import { gateFor } from '../../core/gates'
import type { Path } from '../../core/types'
import { newId } from '../../store/actions'
import { useToday, useWorld } from '../../store/hooks'
import { put } from '../../store/records'

export function PathsView() {
  const w = useWorld()
  const [adding, setAdding] = useState(false)
  return (
    <Block>
      <Hint>A path moves on when its conditions are met. The ring counts them.</Hint>
      <ul className="flex flex-col gap-3">{w.paths.map((p) => <PathCard key={p.id} path={p} />)}</ul>
      <Button variant="quiet" onClick={() => setAdding(true)}>New path</Button>
      <NewPath open={adding} onClose={() => setAdding(false)} order={(w.paths.at(-1)?.order ?? 0) + 1} />
    </Block>
  )
}

function PathCard({ path }: { path: Path }) {
  const w = useWorld()
  const g = gateFor(path, w, useToday())
  return (
    <li>
      <Link to={`/progress/path/${path.id}`} className={['block rounded-card border bg-surface p-4', g.ready ? 'border-accent/60' : 'border-transparent'].join(' ')}>
        <div className="flex items-center gap-3">
          <AreaIcon area={path.area} />
          <div className="min-w-0 flex-1">
            <p className="text-caption text-text-3">{path.name}</p>
            <h3 className="mt-0.5 text-headline font-semibold">{g.current.step.title}</h3>
          </div>
          {g.next && g.reqs.length ? <Ring met={g.met} of={g.reqs.length} /> : null}
        </div>
        <div className="mt-3.5 flex gap-1" aria-hidden="true">
          {path.steps.map((s, i) => <span key={s.id} className={['h-1.5 flex-1 rounded-full', i <= g.current.index ? 'bg-accent' : 'bg-surface-3'].join(' ')} />)}
        </div>
        <p className="num mt-2 flex justify-between gap-3 text-caption text-text-2">
          <span>{!g.next ? 'Last step reached' : g.ready ? <span className="font-medium text-accent">Ready for {g.next.title}</span> : `Next: ${g.next.title}`}</span>
          <span className="shrink-0 text-text-3">Step {g.current.index + 1} of {path.steps.length}</span>
        </p>
      </Link>
    </li>
  )
}

/** Conditions met for the next step. */
function Ring({ met, of }: { met: number; of: number }) {
  const r = 19
  const c = 2 * Math.PI * r
  return (
    <span className="relative inline-flex size-11 shrink-0 items-center justify-center" role="img" aria-label={`${met} of ${of} conditions met`}>
      <svg viewBox="0 0 44 44" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx={22} cy={22} r={r} fill="none" stroke="var(--surface-3)" strokeWidth={3.5} />
        {met ? <circle cx={22} cy={22} r={r} fill="none" stroke="var(--accent)" strokeWidth={3.5} strokeLinecap="round" strokeDasharray={`${(met / of) * c} ${c}`} /> : null}
      </svg>
      <span className="num font-numeric text-caption font-semibold text-text" aria-hidden="true">{met}/{of}</span>
    </span>
  )
}

function NewPath({ open, onClose, order }: { open: boolean; onClose: () => void; order: number }) {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  return (
    <Sheet open={open} title="New path" onClose={onClose}>
      <form
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault()
          const id = newId()
          await put('path', { id, name: name.trim(), area: 'movement', why: '', order, steps: [{ id: newId(), title: 'First step', work: '', gate: [] }] })
          setName('')
          onClose()
          navigate(`/progress/path/${id}/edit`)
        }}
      >
        <Field label="Skill or goal" value={name} onChange={setName} placeholder="Handstand" />
        <Button type="submit" disabled={!name.trim()}>Create and add steps</Button>
      </form>
    </Sheet>
  )
}
