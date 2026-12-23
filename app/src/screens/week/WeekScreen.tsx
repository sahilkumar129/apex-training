import { Check, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AreaIcon } from '../../components/AreaIcon'
import { Screen } from '../../components/ScreenHeader'
import { Sheet } from '../../components/Sheet'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { IconButton } from '../../components/ui/IconButton'
import { Block, Hint, List, Row, Stepper, linkClass } from '../../components/ui/fields'
import { DAY_LONG, DAY_NAMES, addDays, daysBetween, fmtDay, weekStart } from '../../core/dates'
import { fmtMinutes } from '../../core/trends'
import type { IsoDate, PlanSession, Session } from '../../core/types'
import { itemViews } from '../../core/verdict'
import { STRESSES, checkPlan, doneStresses, planStresses, weekCells, type DayCell } from '../../core/week'
import { setProgramWeek } from '../../store/actions'
import { useLive, useToday, useWorld } from '../../store/hooks'
import { between } from '../../store/records'
import { ItemList, Verdicts } from '../today/SessionCard'
import { useSessionActions } from '../today/useSessionActions'
import { OtherSessionSheet } from '../today/OtherSessionSheet'

export function WeekScreen() {
  const w = useWorld()
  const today = useToday()
  const [offset, setOffset] = useState(0)
  const [picked, setPicked] = useState<{ session: PlanSession; date: IsoDate } | null>(null)
  const [other, setOther] = useState<IsoDate | null>(null)
  const start = addDays(weekStart(today), offset * 7)
  const sessions = useLive(() => between('session', start, addDays(start, 6)), [start]) ?? []
  const cells = weekCells(start, today, w.plans, sessions)
  const issues = checkPlan(w.plan, w.exercises, w.clearances, w.limits)
  const done = sessions.filter((s) => s.status === 'done')
  const total = cells.reduce((n, c) => n + c.planned.length + c.missed.length, 0) + sessions.filter((s) => s.planSessionId).length
  const minutes = done.reduce((n, s) => n + s.minutes + (s.filmMin ?? 0), 0)
  const planDone = done.filter((s) => s.planSessionId).length
  const program = w.plan.program

  return (
    <Screen
      title={offset === 0 ? 'This week' : offset === -1 ? 'Last week' : offset === 1 ? 'Next week' : 'Week'}
      subtitle={`${fmtDay(start)} – ${fmtDay(addDays(start, 6))}`}
      right={
        <>
          <IconButton icon={ChevronLeft} aria-label="Previous week" onClick={() => setOffset(offset - 1)} />
          <IconButton icon={ChevronRight} aria-label="Next week" disabled={offset >= 1} onClick={() => setOffset(offset + 1)} />
        </>
      }
    >
      <Block>
        <Card className="flex flex-col gap-4">
          <div>
            <div className="flex items-end justify-between gap-3">
              <p className="num font-numeric text-display font-semibold tracking-title">
                {planDone}{total ? <span className="text-title-2 text-text-3"> / {total}</span> : null}
              </p>
              <p className="num pb-1 text-right text-callout text-text-2">{fmtMinutes(minutes)} trained</p>
            </div>
            <p className="mt-0.5 text-caption text-text-3">{total ? 'planned sessions done' : 'No plan for this week'}</p>
            {total ? <div className="mt-3 flex gap-1" aria-hidden="true">{Array.from({ length: total }, (_, i) => <span key={i} className={['h-1.5 flex-1 rounded-full', i < planDone ? 'bg-accent' : 'bg-surface-3'].join(' ')} />)}</div> : null}
          </div>
          <StressGrid cells={cells} today={today} />
          {issues.length ? <ul className="list-disc pl-5 text-callout text-warning">{issues.map((i) => <li key={i.text}>{i.text}</li>)}</ul> : <p className="text-caption text-text-3">The plan keeps enough rest between hard days.</p>}
        </Card>
      </Block>

      <Block title="Days">
        <ol className="divide-y divide-hairline overflow-hidden rounded-card bg-surface">
          {cells.map((c, i) => {
            const now = c.date === today
            const empty = !c.logged.length && !c.missed.length && !c.planned.length
            return (
              <li key={c.date} className={['flex gap-1 py-2 pl-3', now ? 'bg-surface-2' : ''].join(' ')}>
                <h3 className="flex w-11 shrink-0 flex-col items-center gap-1 pt-1.5" aria-label={`${DAY_LONG[i]} ${fmtDay(c.date)}${now ? ', today' : ''}`}>
                  <span className={['text-label font-medium', now ? 'text-text' : 'text-text-3'].join(' ')}>{DAY_NAMES[i]}</span>
                  <span className={['num inline-flex size-8 items-center justify-center rounded-full font-numeric text-headline font-semibold', now ? 'bg-text text-bg' : c.date < today ? 'text-text' : 'text-text-2'].join(' ')}>{Number(c.date.slice(8))}</span>
                </h3>
                <ul className="min-w-0 flex-1 self-center">
                  {c.logged.map((s) => <LoggedRow key={s.id} s={s} />)}
                  {[...c.missed, ...c.planned].map((s) => (
                    <li key={s.id}>
                      <button type="button" className="flex min-h-hit-min w-full items-center gap-3 px-2 py-1.5 text-left" onClick={() => setPicked({ session: s, date: c.date })}>
                        <AreaIcon area={s.area} size="sm" quiet={c.date < today} />
                        <span className="min-w-0 flex-1">
                          <span className={['block text-callout', c.date < today ? 'text-text-2' : 'text-text'].join(' ')}>{s.title}</span>
                          <span className="num block text-caption text-text-3">{c.date < today ? 'Not done' : `${s.slot} · ${s.minutes} min`}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                  {empty ? <li className="px-2 py-2 text-callout text-text-3">Rest</li> : null}
                </ul>
                <span className="w-11 shrink-0">{c.date <= today ? <IconButton icon={Plus} size={18} aria-label={`Add a session on ${DAY_LONG[i]}`} onClick={() => setOther(c.date)} /> : null}</span>
              </li>
            )
          })}
        </ol>
      </Block>

      {program ? (
        <Block title={program.name}>
          <Card padded={false} className="px-4 py-2">
            <Stepper label={`Program week, of ${program.weeks}`} value={w.programWeek} min={1} max={program.weeks} onChange={(v) => { if (v !== w.programWeek) void setProgramWeek(v) }} />
          </Card>
          <Hint>Move on when you are ready. The app never moves it for you.</Hint>
        </Block>
      ) : null}

      <Block title="Plan">
        <List>
          <Row to="/plan/edit" title="Edit the plan" detail="Change exercises, doses and days" />
          <Row to="/week/changes" title="Plan changes" detail="What changed, when and why" value={w.plans.length} />
        </List>
      </Block>

      <PlannedSheet picked={picked} today={today} onClose={() => setPicked(null)} />
      <OtherSessionSheet date={other ?? today} open={other != null} onClose={() => setOther(null)} />
    </Screen>
  )
}

function LoggedRow({ s }: { s: Session }) {
  const done = s.status === 'done'
  return (
    <li>
      <Link to={`/session/${s.id}`} className="flex min-h-hit-min items-center gap-3 px-2 py-1.5">
        <AreaIcon area={s.area} size="sm" quiet={s.status === 'skipped'} />
        <span className="min-w-0 flex-1">
          <span className={['block text-callout', s.status === 'skipped' ? 'text-text-2' : 'text-text'].join(' ')}>{s.title}</span>
          <span className="num flex items-center gap-1 text-caption text-text-3">
            {done ? <Check size={14} className="text-accent" aria-label="Done" /> : null}
            {done ? fmtMinutes(s.minutes) : s.status === 'live' ? 'In progress' : 'Skipped'}
          </span>
        </span>
      </Link>
    </li>
  )
}

/** Which days load what. Filled cells are done, outlined cells are planned, and gaps are rest. */
function StressGrid({ cells, today }: { cells: DayCell[]; today: IsoDate }) {
  const w = useWorld()
  const [hint, setHint] = useState<string | null>(null)
  const done = cells.map((c) => new Set(c.logged.flatMap((s) => [...doneStresses(s, w.exercises)])))
  const planned = cells.map((c) => new Set(c.planned.flatMap((s) => [...planStresses(s, w.exercises)])))
  return (
    <div className="border-t border-hairline pt-3">
      <table className="w-full table-fixed">
        <thead>
          <tr>
            <th className="w-[30%] text-left text-caption font-medium text-text-3">Stress</th>
            {cells.map((c, i) => <th key={c.date} scope="col" className={['pb-1 text-center text-label', c.date === today ? 'font-semibold text-text' : 'font-medium text-text-3'].join(' ')}>{DAY_NAMES[i].slice(0, 2)}</th>)}
          </tr>
        </thead>
        <tbody>
          {STRESSES.map((s) => (
            <tr key={s.id}>
              <th scope="row" className="p-0 text-left font-normal">
                <button type="button" className="min-h-8 text-left text-caption text-text-2" onClick={() => setHint(hint === s.hint ? null : s.hint)}>{s.short}</button>
              </th>
              {cells.map((c, i) => {
                const state = done[i].has(s.id) ? 'done' : planned[i].has(s.id) ? 'planned' : null
                return (
                  <td key={c.date} className="p-0.5">
                    <span
                      role={state ? 'img' : undefined}
                      aria-label={state ?? undefined}
                      className={['block h-6 rounded-[6px]', state === 'done' ? 'bg-accent' : state === 'planned' ? 'border border-control' : 'bg-surface-3/50'].join(' ')}
                    />
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2.5 flex items-center gap-4 text-caption text-text-3">
        <span className="inline-flex shrink-0 items-center gap-1.5"><span className="h-3 w-4 rounded-[3px] bg-accent" />Done</span>
        <span className="inline-flex shrink-0 items-center gap-1.5"><span className="h-3 w-4 rounded-[3px] border border-control" />Planned</span>
        {hint ? <span role="status">{hint}</span> : null}
      </p>
    </div>
  )
}

function PlannedSheet({ picked, today, onClose }: { picked: { session: PlanSession; date: IsoDate } | null; today: IsoDate; onClose: () => void }) {
  const w = useWorld()
  const { start, skip } = useSessionActions()
  const [last, setLast] = useState(picked)
  if (picked && picked !== last) setLast(picked)
  const p = picked ?? last
  if (!p) return null
  const views = itemViews(p.session, p.date, w)
  const ahead = daysBetween(today, p.date) > 0
  return (
    <Sheet open={picked != null} title={p.session.title} onClose={onClose}>
      <div className="flex flex-col gap-4">
        {ahead ? <Hint>Go or change is decided on the day, from your check-in.</Hint> : <Verdicts views={views} checkedIn={w.checkIns.has(p.date)} />}
        {ahead ? (
          <Button variant="ghost" onClick={() => { onClose(); void start(p.session, today) }}>Do it today instead</Button>
        ) : (
          <>
            <Button onClick={() => { onClose(); void start(p.session, p.date) }}>{p.date === today ? 'Start' : 'Log this session'}</Button>
            <Button variant="ghost" onClick={() => { onClose(); void start(p.session, p.date, true) }}>Log all as done</Button>
            <Button variant="ghost" onClick={() => { onClose(); void skip(p.session, p.date) }}>Skip</Button>
          </>
        )}
        <ItemList views={views} />
        <Link to="/plan/edit" className={linkClass}>Edit the plan</Link>
      </div>
    </Sheet>
  )
}
