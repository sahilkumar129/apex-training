import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Screen } from '../../components/ScreenHeader'
import { Sheet } from '../../components/Sheet'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { IconButton } from '../../components/ui/IconButton'
import { Block, Confirm, Field, Hint, Segmented, Select, Stepper, Toggle } from '../../components/ui/fields'
import { DAY_LONG, DAY_NAMES, dayIndex } from '../../core/dates'
import { doseFor, fmtDose } from '../../core/dose'
import { addItem, addSession, diffPlans, increaseWarnings, moveSession, removeItem, removeSession, shiftItem, sortSlots, updateItem, updateSession } from '../../core/plan'
import { AREAS } from '../../core/trends'
import type { Dose, Exercise, Plan, PlanItem, PlanSession } from '../../core/types'
import { checkPlan } from '../../core/week'
import { showToast } from '../../lib/toast'
import { defaultDose, newId, savePlan, setProgramWeek } from '../../store/actions'
import { useToday, useWorld } from '../../store/hooks'
import { ExercisePicker } from '../session/ExercisePicker'

export default function PlanEditScreen() {
  const w = useWorld()
  const today = useToday()
  const navigate = useNavigate()
  const [days, setDays] = useState<Plan['days']>(w.plan.days)
  const [program, setProgram] = useState(w.plan.program ?? { name: '', weeks: 4 })
  const [day, setDay] = useState(dayIndex(today))
  const [adding, setAdding] = useState<string | null>(null)
  const [reviewing, setReviewing] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [reason, setReason] = useState('')

  const changes = diffPlans(w.plan, { days }, w.exercises, w.programWeek)
  const oldProgram = w.plan.program ?? { name: '', weeks: 4 }
  if (program.name !== oldProgram.name) changes.push({ text: program.name ? `Program: ${program.name}, ${program.weeks} weeks, starting at week 1` : `${oldProgram.name} removed as the program`, more: false })
  else if (program.weeks !== oldProgram.weeks) changes.push({ text: `${program.name}: ${program.weeks} weeks`, more: false })
  const issues = checkPlan({ days }, w.exercises, w.clearances, w.limits)
  const warnings = increaseWarnings(changes, w, today)
  const blocked = issues.some((i) => i.blocking)

  const addTo = (ex: Exercise) => {
    const s = days.flat().find((x) => x.id === adding)
    if (!s) return
    const item: PlanItem = { id: newId(), exerciseId: ex.id, section: s.items.at(-1)?.section ?? 'Main', dose: defaultDose(ex.log) }
    setDays(addItem(days, s.id, item))
  }

  return (
    <>
      <Screen
        title="Edit the plan"
        subtitle="Nothing changes until you save."
        right={<Button size="min" variant="ghost" onClick={() => (changes.length ? setLeaving(true) : navigate('/week'))}>Close</Button>}
      >
        <Segmented label="Day" value={String(day)} onChange={(v) => setDay(Number(v))} options={DAY_NAMES.map((n, i) => ({ id: String(i), name: n }))} />
        <Block title={DAY_LONG[day]}>
          {days[day].map((s) => (
            <SessionEditor key={s.id} s={s} day={day} days={days} programWeek={w.programWeek} onDays={setDays} onAdd={() => setAdding(s.id)} />
          ))}
          {!days[day].length ? <Hint>Nothing planned.</Hint> : null}
          <Button variant="ghost" onClick={() => setDays(addSession(days, day, { id: newId(), title: 'New session', slot: 'AM', minutes: 30, area: 'movement', hard: false, tickSections: [], items: [] }))}>
            <Plus size={18} className="mr-1.5" aria-hidden="true" />Add a session
          </Button>
        </Block>
        <Block title="Program">
          <Card className="flex flex-col gap-3">
            <Field label="Name" value={program.name} onChange={(name) => setProgram({ ...program, name })} placeholder="No program" />
            <Stepper label="Length" unit="weeks" min={1} max={52} value={program.weeks} onChange={(weeks) => setProgram({ ...program, weeks })} />
          </Card>
          <Hint>A new name starts the program at week 1.</Hint>
        </Block>
      </Screen>
      <div className="shrink-0 border-t border-hairline bg-surface px-4 pt-3" style={{ paddingBottom: 'calc(0.75rem + var(--safe-bottom))' }}>
        <Button fullWidth disabled={!changes.length} onClick={() => setReviewing(true)}>{changes.length ? `Review ${changes.length} ${changes.length === 1 ? 'change' : 'changes'}` : 'No changes yet'}</Button>
      </div>

      <Sheet open={reviewing} title="Save the new plan" onClose={() => setReviewing(false)}>
        <div className="flex flex-col gap-5">
          <ul className="list-disc space-y-1 pl-5 text-callout text-text">{changes.map((c, i) => <li key={i}>{c.text}{c.more ? <span className="text-warning"> · increase</span> : null}</li>)}</ul>
          {warnings.length || issues.length ? (
            <div className="rounded-control border border-warning/40 bg-warning-tint px-3 py-2">
              <h3 className="text-callout font-semibold text-text">Check before saving</h3>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-callout text-text">
                {[...issues.map((i) => i.text), ...warnings].map((t) => <li key={t}>{t}</li>)}
              </ul>
            </div>
          ) : null}
          <Field label="Why this change?" value={reason} onChange={setReason} placeholder="Calf raises were easy for two weeks" />
          <Button
            disabled={blocked || !reason.trim()}
            onClick={async () => {
              const name = program.name.trim()
              await savePlan({ days, reason: reason.trim(), program: name ? { name, weeks: program.weeks } : undefined, changes: changes.map((c) => c.text), increases: changes.filter((c) => c.more).map((c) => c.text) })
              if (name !== oldProgram.name) await setProgramWeek(1)
              else if (w.programWeek > program.weeks) await setProgramWeek(program.weeks)
              showToast('Plan saved')
              navigate('/week')
            }}
          >
            {blocked ? 'Remove uncleared exercises first' : 'Save plan'}
          </Button>
        </div>
      </Sheet>
      <ExercisePicker open={adding != null} onClose={() => setAdding(null)} onPick={addTo} />
      <Confirm open={leaving} title="Leave without saving?" body="Your changes to the plan will be lost." action="Leave" onClose={() => setLeaving(false)} onConfirm={() => navigate('/week')} />
    </>
  )
}

function SessionEditor({ s, day, days, programWeek, onDays, onAdd }: { s: PlanSession; day: number; days: Plan['days']; programWeek: number; onDays: (d: Plan['days']) => void; onAdd: () => void }) {
  const w = useWorld()
  const [meta, setMeta] = useState(false)
  const [item, setItem] = useState<string | null>(null)
  const patch = (p: Partial<PlanSession>) => {
    const next = updateSession(days, s.id, p)
    onDays(p.slot ? next.map((d) => sortSlots(d)) : next)
  }
  return (
    <Card padded={false}>
      <div className="flex items-center justify-between gap-2 px-4 py-3">
        <div className="min-w-0">
          <h3 className="text-headline font-semibold">{s.title}</h3>
          <p className="num text-caption text-text-3">{s.slot} · {s.minutes} min{s.hard ? ' · hard' : ''}</p>
        </div>
        <Button size="min" variant="ghost" aria-expanded={meta} onClick={() => setMeta(!meta)}>{meta ? 'Done' : 'Details'}</Button>
      </div>
      {meta ? (
        <div className="flex flex-col gap-3 border-t border-hairline px-4 py-3">
          <Field label="Name" value={s.title} onChange={(title) => patch({ title })} />
          <Select label="Day" value={String(day)} onChange={(d) => onDays(moveSession(days, s.id, Number(d)))} options={DAY_LONG.map((name, i) => ({ id: String(i), name }))} />
          <Segmented label="Time of day" value={s.slot} onChange={(slot) => patch({ slot })} options={[{ id: 'AM', name: 'AM' }, { id: 'PM', name: 'PM' }]} />
          <Select label="Area" value={s.area} onChange={(area) => patch({ area })} options={AREAS} />
          <Stepper label="Length" unit="min" step={5} min={5} max={300} value={s.minutes} onChange={(minutes) => patch({ minutes })} />
          <Field label="Note" multiline value={s.note ?? ''} onChange={(note) => patch({ note: note || undefined })} />
          <div className="flex flex-wrap gap-2">
            <Toggle label="Hard session" value={s.hard} onChange={(hard) => patch({ hard })} />
            <Toggle label="Part of the program" value={!!s.program} onChange={(program) => patch({ program })} />
          </div>
          <Button size="min" variant="danger" onClick={() => onDays(removeSession(days, s.id))}>Remove session</Button>
        </div>
      ) : null}
      <ul className="divide-y divide-hairline border-t border-hairline">
        {s.items.map((it, i) => {
          const ex = w.exercises.get(it.exerciseId)
          const dose = doseFor(it, programWeek)
          const open = item === it.id
          return (
            <li key={it.id}>
              {it.section !== s.items[i - 1]?.section ? <p className="px-4 pt-2 text-caption text-text-3">{it.section}</p> : null}
              <button type="button" aria-expanded={open} className="flex min-h-hit-min w-full items-center justify-between gap-3 px-4 py-2 text-left text-callout" onClick={() => setItem(open ? null : it.id)}>
                <span>{ex?.name ?? it.exerciseId}</span>
                <span className="num shrink-0 text-text-3">{fmtDose(dose, ex)}</span>
              </button>
              {open && ex ? (
                <div className="px-4 pb-3">
                  <DoseEditor ex={ex} dose={dose} onChange={(d) => onDays(updateItem(days, s.id, it.id, { dose: { ...dose, ...d }, byWeek: undefined }))} />
                  {it.byWeek ? <Hint>This dose changes with the program week. Editing sets one dose for every week.</Hint> : null}
                  <div className="mt-1 flex justify-end gap-1">
                    <IconButton icon={ArrowUp} aria-label={`Move ${ex.name} up`} disabled={i === 0} onClick={() => onDays(shiftItem(days, s.id, it.id, -1))} />
                    <IconButton icon={ArrowDown} aria-label={`Move ${ex.name} down`} disabled={i === s.items.length - 1} onClick={() => onDays(shiftItem(days, s.id, it.id, 1))} />
                    <IconButton icon={Trash2} aria-label={`Remove ${ex.name}`} onClick={() => onDays(removeItem(days, s.id, it.id))} />
                  </div>
                </div>
              ) : null}
            </li>
          )
        })}
        <li>
          <button type="button" className="flex min-h-hit-min w-full items-center gap-2 px-4 text-callout text-text-2" onClick={onAdd}><Plus size={18} aria-hidden="true" />Add an exercise</button>
        </li>
      </ul>
    </Card>
  )
}

function DoseEditor({ ex, dose, onChange }: { ex: Exercise; dose: Dose; onChange: (d: Partial<Dose>) => void }) {
  return (
    <div>
      {ex.log !== 'tick' ? <Stepper label={ex.log === 'time' ? 'Rounds' : 'Sets'} min={1} max={20} value={dose.sets} onChange={(sets) => onChange({ sets })} /> : null}
      {ex.log === 'reps' ? <Stepper label="Reps" min={1} max={200} value={dose.reps ?? 0} onChange={(reps) => onChange({ reps })} /> : null}
      {ex.log === 'hold' ? <Stepper label="Hold" unit="s" step={5} min={5} max={600} value={dose.holdSec ?? 0} onChange={(holdSec) => onChange({ holdSec })} /> : null}
      {ex.log === 'distance' ? <Stepper label="Distance" unit="m" min={1} max={50000} value={dose.distanceM ?? 0} onChange={(distanceM) => onChange({ distanceM })} /> : null}
      {ex.log === 'time' || ex.log === 'tick' ? <Stepper label="Time" unit="min" step={dose.sets > 1 ? 0.5 : 1} min={0.5} max={600} value={(dose.timeSec ?? 0) / 60} onChange={(m) => onChange({ timeSec: Math.round(m * 60) })} /> : null}
      {ex.loadable ? <Stepper label="Weight (0 = use the last one)" unit="kg" step={0.5} max={500} value={dose.loadKg ?? 0} onChange={(kg) => onChange({ loadKg: kg || undefined })} /> : null}
      {ex.log !== 'tick' ? <Stepper label="Rest" unit="s" step={15} max={900} value={dose.restSec ?? 0} onChange={(s) => onChange({ restSec: s || undefined })} /> : null}
      {ex.askEffort ? <Stepper label="Target effort" min={0} max={10} value={dose.effort ?? 0} onChange={(e) => onChange({ effort: e || undefined })} /> : null}
    </div>
  )
}
