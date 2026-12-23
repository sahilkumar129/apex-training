import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sheet } from '../../components/Sheet'
import { Button } from '../../components/ui/Button'
import { Field, ScoreRow, Stepper } from '../../components/ui/fields'
import { doneEntries, sitesLoaded } from '../../core/body'
import { notedPeaks } from '../../core/session'
import type { Session } from '../../core/types'
import { showToast } from '../../lib/toast'
import { endSession } from '../../store/actions'
import { useWorld } from '../../store/hooks'
import { setTimer } from '../../store/timer'

/** Clock time for a session that ran normally; the usual length if it was left open. */
function defaultMinutes(s: Session): number {
  if (s.endedAt || !s.startedAt) return s.minutes
  const elapsed = Math.round((Date.now() - Date.parse(s.startedAt)) / 60_000)
  return elapsed < 1 || elapsed > Math.max(180, s.minutes * 2.5) ? s.minutes : elapsed
}

export function FinishSheet({ session, open, onClose, onSaved }: { session: Session; open: boolean; onClose: () => void; onSaved: () => void }) {
  return (
    <Sheet open={open} title={session.status === 'done' ? 'Save changes' : 'Finish session'} onClose={onClose}>
      <Form s={session} onSaved={onSaved} />
    </Sheet>
  )
}

function Form({ s, onSaved }: { s: Session; onSaved: () => void }) {
  const w = useWorld()
  const navigate = useNavigate()
  const loaded = sitesLoaded(s, w.exercises)
  const noted = notedPeaks(s)
  const sites = w.sites.filter((x) => x.active && (loaded.has(x.id) || noted[x.id] != null))
  const [peak, setPeak] = useState<Record<string, number>>(() => {
    const out = { ...s.peak }
    for (const [id, v] of Object.entries(noted)) out[id] = Math.max(out[id] ?? 0, v)
    return out
  })
  const [minutes, setMinutes] = useState(() => defaultMinutes(s))
  const [film, setFilm] = useState(s.filmMin ?? 0)
  const [note, setNote] = useState(s.note ?? '')
  const impact = doneEntries(s).some((e) => w.exercises.get(e.exerciseId)?.stress.includes('impact'))
  const done = doneEntries(s).length

  return (
    <div className="flex flex-col gap-5">
      <p className="num text-callout text-text-2">{done} of {s.entries.length} exercises done.{done < s.entries.length ? ' The others are saved as not done.' : ''}</p>
      {sites.length ? (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-headline font-semibold">Highest pain during it</h3>
            <Button size="min" variant="ghost" onClick={() => setPeak(Object.fromEntries(sites.map((x) => [x.id, noted[x.id] ?? 0])))}>{Object.keys(noted).length ? 'No other pain' : 'No pain'}</Button>
          </div>
          {sites.map((x) => <ScoreRow key={x.id} label={x.name} limits={w.limits} value={peak[x.id]} onChange={(v) => setPeak((old) => ({ ...old, [x.id]: v }))} />)}
        </div>
      ) : null}
      <div>
        <Stepper label="Total time" unit="min" step={5} min={1} max={600} value={minutes} onChange={setMinutes} />
        {impact ? <Stepper label="Extra takes for filming" unit="min" max={120} value={film} onChange={setFilm} /> : null}
      </div>
      <Field label="Note (optional)" multiline value={note} onChange={setNote} />
      <Button
        onClick={async () => {
          const kept = Object.fromEntries(Object.entries(peak).filter(([id]) => sites.some((x) => x.id === id)))
          await endSession(s.id, { minutes, peak: kept, filmMin: film || undefined, note: note.trim() || undefined })
          setTimer(null)
          onSaved()
          if (s.status === 'live') {
            showToast('Session saved')
            navigate(`/session/${s.id}`, { replace: true })
          }
        }}
      >
        Save session
      </Button>
    </div>
  )
}
