import { useState } from 'react'
import { Sheet } from '../../components/Sheet'
import { Button } from '../../components/ui/Button'
import { Hint, ScoreRow, Toggle } from '../../components/ui/fields'
import { activeSites } from '../../core/body'
import type { CheckIn, IsoDate } from '../../core/types'
import { showToast } from '../../lib/toast'
import { useWorld } from '../../store/hooks'
import { put } from '../../store/records'

/** Pain per site each morning. Nothing is filled in beforehand, so every score is a real answer. */
export function CheckInSheet({ date, open, onClose }: { date: IsoDate; open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} title="Morning check-in" onClose={onClose}>
      <Form date={date} onClose={onClose} />
    </Sheet>
  )
}

function Form({ date, onClose }: { date: IsoDate; onClose: () => void }) {
  const w = useWorld()
  const sites = activeSites(w.sites)
  const [c, setC] = useState<CheckIn>(
    () => w.checkIns.get(date) ?? { id: date, date, scores: {}, red: [], soreHamstrings: false, heavyLegs: false, poorSleep: false },
  )
  const answered = sites.filter((s) => c.scores[s.id] != null).length
  const patch = (p: Partial<CheckIn>) => setC((old) => ({ ...old, ...p }))
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <Hint>Pain right now, 0 to 10.</Hint>
        <Button size="min" variant="ghost" onClick={() => patch({ scores: Object.fromEntries(sites.map((s) => [s.id, 0])) })}>All 0</Button>
      </div>
      {sites.map((s) => (
        <ScoreRow key={s.id} label={s.name} limits={w.limits} value={c.scores[s.id]} onChange={(v) => setC((old) => ({ ...old, scores: { ...old.scores, [s.id]: v } }))} />
      ))}
      <div>
        <p className="mb-2 text-callout text-text-2">Tap what is true today</p>
        <div className="flex flex-wrap gap-2">
          <Toggle label="Sore hamstrings" value={c.soreHamstrings} onChange={(v) => patch({ soreHamstrings: v })} />
          <Toggle label="Heavy legs" value={c.heavyLegs} onChange={(v) => patch({ heavyLegs: v })} />
          <Toggle label="Slept badly" value={c.poorSleep} onChange={(v) => patch({ poorSleep: v })} />
        </div>
      </div>
      <details>
        <summary className="flex min-h-hit-min cursor-pointer items-center text-callout text-text-2">Sharp pain, numbness or giving way?</summary>
        <div className="flex flex-wrap gap-2 pt-1">
          {sites.map((s) => (
            <Toggle key={s.id} label={s.name} value={c.red.includes(s.id)} onChange={(v) => setC((old) => ({ ...old, red: [...old.red.filter((x) => x !== s.id), ...(v ? [s.id] : [])] }))} />
          ))}
        </div>
      </details>
      <Button
        disabled={answered === 0 && !c.red.length}
        onClick={async () => {
          await put('checkin', c)
          showToast('Check-in saved')
          onClose()
        }}
      >
        {answered && answered < sites.length ? `Save (${answered} of ${sites.length} sites)` : 'Save'}
      </Button>
    </div>
  )
}
