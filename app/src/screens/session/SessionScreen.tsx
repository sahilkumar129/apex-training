import { Check, Plus } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Screen } from '../../components/ScreenHeader'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Block, Confirm, Hint, List, Row, Score, linkClass } from '../../components/ui/fields'
import { doneEntries } from '../../core/body'
import { fmtFull } from '../../core/dates'
import { doneText, fmtDose } from '../../core/dose'
import { sections, tickSection, type Section } from '../../core/session'
import { fmtMinutes } from '../../core/trends'
import type { Entry, Exercise, Session } from '../../core/types'
import { entryFrom, verdictFor } from '../../core/verdict'
import { tapHaptic } from '../../lib/feedback'
import { useNow } from '../../lib/useNow'
import { defaultDose, deleteSession, editSession, lastLoads, newId } from '../../store/actions'
import { useLive, useToday, useWorld } from '../../store/hooks'
import { get } from '../../store/records'
import { setTimer } from '../../store/timer'
import { CheckButton, EntryCard } from './EntryCard'
import { ExercisePicker } from './ExercisePicker'
import { FinishSheet } from './FinishSheet'
import { TimerBar } from './TimerBar'

export function SessionScreen() {
  const { id = '' } = useParams()
  const s = useLive(async () => (await get('session', id)) ?? null, [id])
  const [editing, setEditing] = useState(false)
  if (s === undefined) return <div className="flex-1" aria-busy="true" />
  if (s === null) return <Screen title="Session not found" backTo="/today" backLabel="Today"><Hint>It was deleted.</Hint></Screen>
  if (s.status === 'live' || editing) return <Player s={s} onSaved={() => setEditing(false)} />
  return <Summary s={s} onEdit={() => setEditing(true)} />
}

function Elapsed({ since }: { since: string }) {
  const min = Math.floor((useNow(15_000) - Date.parse(since)) / 60_000)
  return <span className="num"> · {fmtMinutes(Math.max(0, min))}</span>
}

function Player({ s, onSaved }: { s: Session; onSaved: () => void }) {
  const w = useWorld()
  const today = useToday()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [finishing, setFinishing] = useState(params.has('finish'))
  const [adding, setAdding] = useState(false)
  const [discarding, setDiscarding] = useState(false)
  const live = s.status === 'live'
  const patch = (entryId: string) => (f: (e: Entry) => Entry) =>
    void editSession(s.id, (x) => ({ ...x, entries: x.entries.map((e) => (e.id === entryId ? f(e) : e)) }))
  const planNote = w.plans.find((p) => p.id === s.planId)?.days.flat().find((x) => x.id === s.planSessionId)?.note
  const active = s.entries.filter((e) => e.state !== 'held')
  const done = doneEntries(s).length

  const add = async (ex: Exercise) => {
    const item = { id: newId(), exerciseId: ex.id, section: 'Added', dose: defaultDose(ex.log) }
    const verdict = verdictFor(ex, s.date, w, s.id)
    const entry = entryFrom({ item, exercise: ex, planned: item.dose, dose: item.dose, verdict }, (await lastLoads([ex.id])).get(ex.id))
    await editSession(s.id, (x) => ({ ...x, entries: [...x.entries, entry] }))
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col" data-live>
      <Screen
        title={s.title}
        subtitle={<>{s.date === today ? 'Today' : fmtFull(s.date)}{live && s.startedAt ? <Elapsed since={s.startedAt} /> : null}</>}
        backTo={live ? '/today' : `/session/${s.id}`}
        backLabel={live ? 'Today' : 'Back'}
      >
        {planNote ? <Hint>{planNote}</Hint> : null}
        {sections(s).map((sec) =>
          sec.tick ? (
            <TickSection key={sec.name} section={sec} onToggle={(v) => { tapHaptic(); void editSession(s.id, (x) => tickSection(x, sec.name, v)) }} />
          ) : (
            <Block key={sec.name} title={sec.name}>
              {sec.entries.map((e) => (
                <EntryCard
                  key={e.id}
                  entry={e}
                  place={s.place}
                  live={live}
                  onPatch={patch(e.id)}
                  onRemove={e.section === 'Added' ? () => void editSession(s.id, (x) => ({ ...x, entries: x.entries.filter((y) => y.id !== e.id) })) : undefined}
                />
              ))}
            </Block>
          ),
        )}
        <div className="flex flex-col gap-2">
          <Button variant="quiet" onClick={() => setAdding(true)}><Plus size={18} className="mr-1.5" aria-hidden="true" />Add an exercise</Button>
          {live ? <button type="button" className={`${linkClass} self-center`} onClick={() => setDiscarding(true)}>Discard this session</button> : null}
        </div>
      </Screen>
      <TimerBar />
      <div className="shrink-0 border-t border-hairline bg-surface px-4 pt-3" style={{ paddingBottom: 'calc(0.75rem + var(--safe-bottom))' }}>
        <div className="mb-3 flex gap-1" aria-hidden="true">
          {active.map((e, i) => <span key={e.id} className={['h-1 flex-1 rounded-full transition-colors', i < done ? 'bg-accent' : 'bg-surface-3'].join(' ')} />)}
        </div>
        <Button fullWidth variant={done >= active.length || !live ? 'primary' : 'ghost'} onClick={() => setFinishing(true)}>
          {live ? 'Finish' : 'Save changes'}<span className="num ml-2 font-medium">{done}/{active.length}</span>
        </Button>
      </div>
      <FinishSheet session={s} open={finishing} onClose={() => setFinishing(false)} onSaved={() => { setFinishing(false); onSaved() }} />
      <ExercisePicker open={adding} onClose={() => setAdding(false)} onPick={(ex) => void add(ex)} />
      <Confirm
        open={discarding}
        title="Discard this session?"
        body="Everything logged in it is deleted. The planned session returns to your day."
        action="Discard"
        onClose={() => setDiscarding(false)}
        onConfirm={() => { setTimer(null); void deleteSession(s.id); navigate('/today') }}
      />
    </div>
  )
}

/** Preparation and mobility: one tick, with the details when wanted. */
function TickSection({ section, onToggle }: { section: Section; onToggle: (done: boolean) => void }) {
  const w = useWorld()
  const [open, setOpen] = useState(false)
  const doable = section.entries.filter((e) => e.state !== 'held' && e.state !== 'skipped')
  const done = doable.length > 0 && doable.every((e) => e.state === 'done')
  const special = section.entries.filter((e) => e.reason || e.state === 'held')
  return (
    <Card padded={false} className="px-4 py-3">
      <div className="flex items-center gap-3">
        <button type="button" aria-expanded={open} className="min-h-hit-comfort min-w-0 flex-1 text-left" onClick={() => setOpen(!open)}>
          <span className="block text-headline font-semibold">{section.name}</span>
          <span className="text-callout text-text-3">{section.entries.length} exercises · {open ? 'hide' : 'show'}</span>
        </button>
        <CheckButton done={done} label={section.name} onClick={() => onToggle(!done)} />
      </div>
      {special.map((e) => <p key={e.id} className="mt-1.5 text-callout text-text-2">{w.exercises.get(e.exerciseId)?.name}: {e.reason}.</p>)}
      {open ? (
        <ul className="mt-3 flex flex-col gap-3 border-t border-hairline pt-3">
          {section.entries.map((e) => {
            const ex = w.exercises.get(e.exerciseId)
            return (
              <li key={e.id}>
                <p className="flex justify-between gap-3 text-callout text-text"><span>{ex?.name}</span><span className="num shrink-0 text-text-3">{fmtDose(e.dose, ex)}</span></p>
                <ul className="mt-0.5 list-disc pl-5 text-callout text-text-3">{ex?.cues.map((c) => <li key={c}>{c}</li>)}</ul>
              </li>
            )
          })}
        </ul>
      ) : null}
    </Card>
  )
}

function Summary({ s, onEdit }: { s: Session; onEdit: () => void }) {
  const w = useWorld()
  const today = useToday()
  const navigate = useNavigate()
  const [deleting, setDeleting] = useState(false)
  const peaks = Object.entries(s.peak)
  const done = doneEntries(s)
  const missed = s.entries.filter((e) => e.state !== 'done')
  const back = s.date === today ? { backTo: '/today', backLabel: 'Today' } : { backTo: '/progress?view=history', backLabel: 'History' }
  return (
    <Screen title={s.title} subtitle={fmtFull(s.date)} {...back}>
      {s.status === 'skipped' ? <Hint>You skipped this session.</Hint> : (
        <dl className="grid grid-cols-3 gap-2">
          {[['Time', fmtMinutes(s.minutes)], ['Done', `${done.length}/${s.entries.length}`], ['Filming', s.filmMin ? fmtMinutes(s.filmMin) : '–']].map(([k, v]) => (
            <Card key={k} padded={false} className="p-3"><dt className="text-caption text-text-3">{k}</dt><dd className="num mt-1 font-numeric text-title-2 font-semibold">{v}</dd></Card>
          ))}
        </dl>
      )}
      {peaks.length ? (
        <Block title="Highest pain">
          <List>{peaks.map(([id, v]) => <Row key={id} title={w.sites.find((x) => x.id === id)?.name ?? id} value={<Score value={v} limits={w.limits} />} />)}</List>
        </Block>
      ) : null}
      {s.note ? <Block title="Note"><p className="whitespace-pre-wrap text-body text-text-2">{s.note}</p></Block> : null}
      {done.length ? (
        <Block title="Done">
          <List>
            {done.map((e) => {
              const ex = w.exercises.get(e.exerciseId)
              const extra = [e.effort ? `effort ${e.effort}/10` : '', e.result === 'smooth' ? 'smooth' : e.result ? 'not smooth yet' : '', e.overridden ? 'original plan kept' : ''].filter(Boolean).join(' · ')
              return <Row key={e.id} to={ex ? `/exercise/${ex.id}` : undefined} lead={<Check size={18} className="shrink-0 text-accent" aria-hidden="true" />} title={ex?.name ?? e.exerciseId} detail={[doneText(e, ex), extra].filter(Boolean).join(' · ')} />
            })}
          </List>
        </Block>
      ) : null}
      {missed.length ? (
        <Block title="Not done">
          <List>{missed.map((e) => <Row key={e.id} title={<span className="text-text-2">{w.exercises.get(e.exerciseId)?.name ?? e.exerciseId}</span>} detail={e.reason} />)}</List>
        </Block>
      ) : null}
      <div className="flex flex-col gap-2">
        {s.status === 'done' ? <Button variant="ghost" onClick={onEdit}>Edit session</Button> : null}
        <Button variant="danger" onClick={() => setDeleting(true)}>{s.status === 'done' ? 'Delete session' : 'Undo skip'}</Button>
      </div>
      <Confirm
        open={deleting}
        title={s.status === 'done' ? 'Delete this session?' : 'Undo the skip?'}
        body={s.status === 'done' ? 'It disappears from your history and from every chart. This cannot be undone.' : 'The planned session is open again.'}
        action={s.status === 'done' ? 'Delete' : 'Undo skip'}
        onClose={() => setDeleting(false)}
        onConfirm={() => { void deleteSession(s.id); navigate(back.backTo) }}
      />
    </Screen>
  )
}
