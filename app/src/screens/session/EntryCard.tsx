import { Check, ChevronDown, CircleSlash, Timer as TimerIcon } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { IconButton } from '../../components/ui/IconButton'
import { ScoreRow, ScoreRow10, Segmented, Select, Stepper, Toggle, linkClass } from '../../components/ui/fields'
import { activeSites } from '../../core/body'
import { fmtDose, fmtKg } from '../../core/dose'
import { gateFor, position } from '../../core/gates'
import { addPain } from '../../core/session'
import { rounds, type Segment } from '../../core/timer'
import type { Dose, Entry, Exercise, Place, SetLog } from '../../core/types'
import { overrideEntry } from '../../core/verdict'
import { readySound, tapHaptic } from '../../lib/feedback'
import { useToday, useWorld } from '../../store/hooks'
import { setTimer } from '../../store/timer'

type Patch = (f: (e: Entry) => Entry) => void
const now = () => Date.now()

function startTimer(title: string, segments: Segment[], entryId?: string) {
  readySound()
  setTimer({ title, segments, startedAt: now(), entryId })
}
function workSegments(e: Entry, ex: Exercise): Segment[] | null {
  if (ex.log === 'time' && e.dose.timeSec) return rounds(e.dose.sets, e.dose.timeSec, e.dose.restSec)
  if (!e.dose.holdSec || ex.log === 'tick') return null
  const hold = { label: 'Hold', sec: e.dose.holdSec }
  const ready = { label: 'Get ready', sec: 5 }
  return ex.perSide ? [ready, hold, { label: 'Switch sides', sec: 5 }, hold] : [ready, hold]
}

export function CheckButton({ done, label, onClick }: { done: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={done}
      aria-label={`${label}: ${done ? 'done' : 'mark as done'}`}
      onClick={onClick}
      className={['inline-flex size-hit-comfort shrink-0 items-center justify-center rounded-full border-2', done ? 'border-accent bg-accent text-on-accent' : 'border-control text-text-disabled'].join(' ')}
    >
      <Check size={24} className={done ? 'check-pop' : ''} aria-hidden="true" />
    </button>
  )
}

export function EntryCard({ entry: e, place, live, onPatch, onRemove }: { entry: Entry; place: Place; live: boolean; onPatch: Patch; onRemove?: () => void }) {
  const w = useWorld()
  const [open, setOpen] = useState(false)
  const ex = w.exercises.get(e.exerciseId)
  if (!ex) return null
  const done = e.state === 'done'
  // Skills that share one exercise, such as rope footwork: name the step being learned.
  const path = w.paths.find((p) => p.id === ex.pathId)
  const step = path && position(path, w.moves).step
  const counted = ex.log === 'reps' || ex.log === 'hold'
  const segments = live && !done && e.state !== 'held' ? workSegments(e, ex) : null
  const blocked = e.state === 'held' && e.call === 'hold'

  const toggle = () => {
    tapHaptic()
    onPatch((x) => ({ ...x, state: done ? 'open' : 'done', setsDone: undefined }))
  }
  const tapSet = (n: number) => {
    tapHaptic()
    const next = n + 1 === (e.setsDone ?? 0) ? n : n + 1
    const all = next >= e.dose.sets
    onPatch((x) => ({ ...x, setsDone: all ? undefined : next, state: all ? 'done' : 'open' }))
    if (live && next > (e.setsDone ?? 0) && !all && e.dose.restSec) startTimer('Rest', [{ label: 'Rest', sec: e.dose.restSec }])
  }

  return (
    <Card padded={false} className="px-4 py-3">
      <div className="flex items-center gap-3">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="min-h-hit-comfort min-w-0 flex-1 text-left">
          <span className={['flex items-center gap-1.5 text-headline font-semibold', e.state === 'held' || e.state === 'skipped' ? 'text-text-3' : done ? 'text-text-2' : 'text-text'].join(' ')}>
            {ex.name}
            <ChevronDown size={16} className={['shrink-0 text-text-3 transition-transform', open ? 'rotate-180' : ''].join(' ')} aria-hidden="true" />
          </span>
          <span className="num block text-callout text-text-2">
            {e.state === 'held' ? (blocked ? 'On hold' : 'Leave out today') : e.state === 'skipped' ? 'Not done' : fmtDose(e.dose, ex)}
          </span>
        </button>
        {segments ? <IconButton icon={TimerIcon} aria-label={`Start the timer for ${ex.name}`} onClick={() => startTimer(ex.name, segments, e.id)} /> : null}
        {e.state === 'held' ? <span className="inline-flex size-hit-comfort shrink-0 items-center justify-center"><CircleSlash size={22} className={blocked ? 'text-pain-red' : 'text-text-3'} aria-hidden="true" /></span> : <CheckButton done={done} label={ex.name} onClick={toggle} />}
      </div>

      {counted && e.dose.sets > 1 && !done && e.state !== 'held' && live ? (
        <div className="mb-1 mt-2 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${Math.min(e.dose.sets, 5)}, minmax(0, 1fr))` }}>
          {Array.from({ length: e.dose.sets }, (_, n) => {
            const on = n < (e.setsDone ?? 0)
            return (
              <button key={n} type="button" aria-pressed={on} aria-label={`Set ${n + 1}`} onClick={() => tapSet(n)} className={['num inline-flex min-h-hit-min items-center justify-center rounded-control text-callout font-semibold transition-colors', on ? 'bg-accent-tint text-accent' : 'bg-surface-3 text-text-2'].join(' ')}>
                {on ? <Check size={18} className="check-pop" aria-hidden="true" /> : `Set ${n + 1}`}
              </button>
            )
          })}
        </div>
      ) : null}

      {e.reason && !e.overridden && e.state === 'held' ? <p className="text-callout text-text-3">{e.reason}.</p> : null}
      {e.reason && !e.overridden && e.state !== 'held' ? (
        <div className="mt-2 rounded-control bg-surface-2 px-3 py-2">
          <p className="text-callout text-text-2">
            {e.reason}.{e.planned && e.call === 'change' && !done ? ` Planned: ${fmtDose(e.planned, ex)}.` : ''}
          </p>
          {e.call === 'change' && !done ? (
            <button type="button" className={linkClass} onClick={() => onPatch(overrideEntry)}>Follow the original plan</button>
          ) : null}
        </div>
      ) : null}
      {step && !step.exerciseIds && ex.log === 'time' && e.state !== 'held' ? <p className="mt-1.5 text-callout text-text-2">Now learning: <span className="text-text">{step.title}</span></p> : null}
      {e.note ? <p className="mt-1.5 text-callout text-text-2">{e.note}</p> : null}
      {place === 'home' && ex.home ? <p className="mt-1.5 text-callout text-text-2">At home: {ex.home}</p> : null}
      {e.pain?.length ? (
        <p className="num mt-1.5 text-callout text-text-2">Pain: {e.pain.map((p) => `${w.sites.find((s) => s.id === p.siteId)?.name ?? p.siteId} ${p.score}/10`).join(', ')}</p>
      ) : null}
      {open ? <Details e={e} ex={ex} onPatch={onPatch} onRemove={onRemove} /> : null}
    </Card>
  )
}

function Details({ e, ex, onPatch, onRemove }: { e: Entry; ex: Exercise; onPatch: Patch; onRemove?: () => void }) {
  const w = useWorld()
  const today = useToday()
  const [paining, setPaining] = useState(false)
  const sites = activeSites(w.sites)
  const [site, setSite] = useState(ex.sites[0] ?? sites[0]?.id ?? '')
  const path = w.paths.find((p) => p.id === ex.pathId)
  const asksResult = path && gateFor(path, w, today).reqs.some((r) => r.req.type === 'smooth')

  // The planned dose is kept the first time something else is done.
  const change = (p: Partial<Dose>) => onPatch((x) => ({ ...x, dose: { ...x.dose, ...p }, planned: x.planned ?? x.dose, sets: undefined }))
  const setRow = (i: number, p: Partial<SetLog>) =>
    onPatch((x) => {
      const { reps, loadKg, holdSec } = x.dose
      const sets = x.sets ?? Array.from({ length: x.dose.sets }, () => ({ reps, loadKg, holdSec }))
      return { ...x, sets: sets.map((s, j) => (j === i ? { ...s, ...p } : s)) }
    })

  return (
    <div className="mt-3 flex flex-col gap-3 border-t border-hairline pt-3">
      {ex.cues.length ? (
        <ul className="list-disc space-y-1 pl-5 text-callout text-text-2">{ex.cues.map((c) => <li key={c}>{c}</li>)}</ul>
      ) : null}
      {ex.home ? <p className="text-callout text-text-3">Without equipment: {ex.home}</p> : null}

      {ex.log === 'tick' ? null : (
        <div>
          <h4 className="text-caption font-medium text-text-3">What you did</h4>
          <Stepper label={ex.log === 'time' ? 'Rounds' : 'Sets'} value={e.dose.sets} min={1} max={20} onChange={(v) => change({ sets: v })} />
          {!e.sets && ex.log === 'reps' ? <Stepper label={ex.perSide ? 'Reps each side' : 'Reps'} value={e.dose.reps ?? 0} min={1} max={200} onChange={(v) => change({ reps: v })} /> : null}
          {!e.sets && ex.log === 'hold' ? <Stepper label="Hold" unit="s" step={5} value={e.dose.holdSec ?? 0} max={600} onChange={(v) => change({ holdSec: v })} /> : null}
          {!e.sets && ex.loadable ? <Stepper label="Weight" unit="kg" step={0.5} value={e.dose.loadKg ?? 0} max={500} onChange={(v) => change({ loadKg: v || undefined })} /> : null}
          {ex.log === 'time' ? <Stepper label={e.dose.sets > 1 ? 'Time each round' : 'Time'} unit="min" step={e.dose.sets > 1 ? 0.5 : 1} value={(e.dose.timeSec ?? 0) / 60} max={600} onChange={(v) => change({ timeSec: Math.round(v * 60) })} /> : null}
          {ex.log === 'distance' ? <Stepper label="Distance" unit="m" step={1} value={e.dose.distanceM ?? 0} max={50000} onChange={(v) => change({ distanceM: v })} /> : null}
          {e.sets?.map((s, i) => (
            <div key={i} className="border-t border-hairline py-1">
              <p className="num pt-1 text-caption text-text-3">Set {i + 1}{s.loadKg ? ` · ${fmtKg(s.loadKg)}` : ''}</p>
              {ex.log === 'hold' ? (
                <Stepper label="Hold" unit="s" step={5} value={s.holdSec ?? 0} max={600} onChange={(v) => setRow(i, { holdSec: v })} />
              ) : (
                <Stepper label="Reps" value={s.reps ?? 0} max={200} onChange={(v) => setRow(i, { reps: v })} />
              )}
              {ex.loadable ? <Stepper label="Weight" unit="kg" step={0.5} value={s.loadKg ?? 0} max={500} onChange={(v) => setRow(i, { loadKg: v || undefined })} /> : null}
            </div>
          ))}
          {(ex.log === 'reps' || ex.log === 'hold') && e.dose.sets > 1 ? (
            <button type="button" className={linkClass} onClick={() => (e.sets ? onPatch((x) => ({ ...x, sets: undefined })) : setRow(0, {}))}>
              {e.sets ? 'Same for every set' : 'Sets were different'}
            </button>
          ) : null}
        </div>
      )}

      {asksResult ? (
        <div>
          <h4 className="mb-1.5 text-caption font-medium text-text-3">How did the skill feel?</h4>
          <Segmented label="Skill result" value={e.result} onChange={(result) => onPatch((x) => ({ ...x, result }))} options={[{ id: 'smooth', name: 'Smooth' }, { id: 'not-yet', name: 'Not yet' }]} />
        </div>
      ) : null}
      {ex.askEffort ? <ScoreRow10 label="Effort, 1 to 10" value={e.effort} onChange={(effort) => onPatch((x) => ({ ...x, effort }))} /> : null}

      {paining ? (
        <div className="flex flex-col gap-3 rounded-control bg-surface-2 p-3">
          <Select label="Where?" value={site} onChange={setSite} options={sites.map((s) => ({ id: s.id, name: s.name }))} />
          <ScoreRow label="Highest pain" limits={w.limits} value={e.pain?.find((p) => p.siteId === site)?.score} onChange={(score) => onPatch((x) => addPain(x, { siteId: site, score }))} />
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <Toggle label="Note pain" value={paining} onChange={setPaining} />
        {e.state === 'open' || e.state === 'skipped' ? (
          <Button size="min" variant="ghost" onClick={() => onPatch((x) => ({ ...x, state: x.state === 'open' ? 'skipped' : 'open' }))}>{e.state === 'open' ? 'Skip' : 'Undo skip'}</Button>
        ) : null}
        {onRemove ? <Button size="min" variant="ghost" onClick={onRemove}>Remove</Button> : null}
        <Link to={`/exercise/${ex.id}`} className={linkClass}>Progress</Link>
      </div>
    </div>
  )
}
