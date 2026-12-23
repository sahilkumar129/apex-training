import { AlertTriangle, Check, CircleSlash, MoreHorizontal } from 'lucide-react'
import { useState } from 'react'
import { Sheet } from '../../components/Sheet'
import { AreaIcon } from '../../components/AreaIcon'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { IconButton } from '../../components/ui/IconButton'
import { fmtDose } from '../../core/dose'
import { AREAS } from '../../core/trends'
import type { IsoDate, PlanSession } from '../../core/types'
import { itemViews, sessionVerdict, type ItemView } from '../../core/verdict'
import { useWorld } from '../../store/hooks'
import { useSessionActions } from './useSessionActions'

export function Verdicts({ views, checkedIn }: { views: ItemView[]; checkedIn: boolean }) {
  const s = sessionVerdict(views)
  if (!s.hold && !s.change)
    return (
      <>
        <p className="flex items-center gap-2 text-callout text-text-2">
          <Check size={18} className="shrink-0 text-pain-green" aria-hidden="true" />
          {checkedIn ? 'Go as planned' : 'Go as planned · pain not considered yet'}
        </p>
        {s.notes.slice(0, 2).map((n) => <p key={n.text} className="mt-1 pl-[26px] text-callout text-text-3">{n.text}</p>)}
      </>
    )
  return (
    <div className="flex flex-col gap-1.5">
      <p className="flex items-center gap-2 text-callout font-medium text-text">
        {s.hold ? <CircleSlash size={18} className="shrink-0 text-pain-red" aria-hidden="true" /> : <AlertTriangle size={18} className="shrink-0 text-pain-yellow" aria-hidden="true" />}
        {[s.hold ? `${s.hold} on hold` : '', s.change ? `${s.change} changed` : '', s.go ? `${s.go} as planned` : ''].filter(Boolean).join(' · ')}
      </p>
      {s.reasons.slice(0, 3).map((r) => (
        <p key={r.text} className="pl-[26px] text-callout text-text-2">
          {r.text} <span className="text-caption text-text-3">{r.rule}</span>
        </p>
      ))}
    </div>
  )
}

const CALL_WORD = { go: '', change: 'Changed', hold: 'On hold' }
export function ItemList({ views }: { views: ItemView[] }) {
  const names = [...new Set(views.map((v) => v.item.section))]
  return (
    <div className="flex flex-col gap-4">
      {names.map((name) => (
        <div key={name}>
          <h3 className="mb-1 text-caption font-medium text-text-3">{name}</h3>
          <ul className="flex flex-col gap-1.5">
            {views.filter((v) => v.item.section === name).map((v) => (
              <li key={v.item.id} className="flex justify-between gap-3 text-callout">
                <span className="text-text">
                  {v.exercise.name}
                  {v.verdict.call !== 'go' ? <span className={v.verdict.call === 'hold' ? 'text-danger' : 'text-warning'}> · {v.verdict.adapt === 'skip' ? 'Leave out' : CALL_WORD[v.verdict.call]}</span> : null}
                </span>
                <span className="num shrink-0 text-right text-text-3">{fmtDose(v.dose, v.exercise)}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

export function SessionCard({ session, date, primary }: { session: PlanSession; date: IsoDate; primary?: boolean }) {
  const w = useWorld()
  const { start, skip } = useSessionActions()
  const [open, setOpen] = useState(false)
  const [menu, setMenu] = useState(false)
  const [busy, setBusy] = useState(false)
  const views = itemViews(session, date, w)
  return (
    <Card tone={primary ? 'active' : 'default'} className="flex flex-col gap-3.5">
      <div className="flex items-start gap-3">
        <AreaIcon area={session.area} />
        <div className="min-w-0 flex-1">
          <h3 className="text-title-2 font-semibold tracking-title">{session.title}</h3>
          <p className="num mt-0.5 text-caption text-text-2">{session.slot} · {AREAS.find((a) => a.id === session.area)?.name} · {session.minutes} min</p>
        </div>
        <IconButton icon={MoreHorizontal} aria-label={`More for ${session.title}`} className="-mr-2 -mt-2" onClick={() => setMenu(true)} />
      </div>
      <Verdicts views={views} checkedIn={w.checkIns.has(date)} />
      <div className="flex gap-2">
        <Button className="flex-1" variant={primary ? 'primary' : 'ghost'} loading={busy} onClick={async () => { setBusy(true); await start(session, date) }}>Start</Button>
        <Button variant="ghost" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide' : views.length === 1 ? '1 exercise' : `${views.length} exercises`}</Button>
      </div>
      {open ? (
        <div className="border-t border-hairline pt-3">
          {session.note ? <p className="mb-3 text-callout text-text-2">{session.note}</p> : null}
          <ItemList views={views} />
        </div>
      ) : null}
      <Sheet open={menu} title={session.title} onClose={() => setMenu(false)}>
        <div className="flex flex-col gap-2">
          <Button onClick={() => { setMenu(false); void start(session, date, true) }}>Log all as done</Button>
          <Button variant="ghost" onClick={() => { setMenu(false); void skip(session, date) }}>Skip this session</Button>
          <p className="mt-1 text-callout text-text-3">A skipped session is not moved to another day.</p>
        </div>
      </Sheet>
    </Card>
  )
}
