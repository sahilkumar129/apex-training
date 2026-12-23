import { Check, ChevronRight, Plus, Settings, SkipForward } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Screen } from '../../components/ScreenHeader'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Block, Hint, List, Row, Score, Segmented, linkClass } from '../../components/ui/fields'
import { activeSites } from '../../core/body'
import { DAY_NAMES, dayIndex, fmtFull } from '../../core/dates'
import { dueTests, gateFor } from '../../core/gates'
import { fmtMinutes } from '../../core/trends'
import type { IsoDate, World } from '../../core/types'
import { weekCells } from '../../core/week'
import { liveSession, setPlace, setProgramWeek } from '../../store/actions'
import { useToday, useWorld } from '../../store/hooks'
import { CheckInSheet } from './CheckInSheet'
import { OtherSessionSheet } from './OtherSessionSheet'
import { SessionCard } from './SessionCard'

export function TodayScreen() {
  const w = useWorld()
  const today = useToday()
  const navigate = useNavigate()
  const [checking, setChecking] = useState(false)
  const [other, setOther] = useState(false)
  const live = liveSession(w)
  const checkIn = w.checkIns.get(today)
  const cell = weekCells(today, today, w.plans, w.sessions)[dayIndex(today)]
  const logged = cell.logged.filter((s) => s.status !== 'live')
  const sites = activeSites(w.sites)
  // Quiet when all is well: only sites that need attention, or were not scored, are listed.
  const notable = sites.filter((s) => (checkIn?.scores[s.id] ?? 99) > w.limits.greenMax || checkIn?.red.includes(s.id))

  return (
    <Screen title="Today" subtitle={fmtFull(today)} right={<Link to="/settings" aria-label="Settings and library" className="inline-flex size-hit-min items-center justify-center text-text-2"><Settings size={22} aria-hidden="true" /></Link>}>
      <WeekStrip w={w} today={today} />
      {live ? (
        <Card tone="active" className="flex items-center justify-between gap-3">
          <div>
            <p className="text-caption text-text-2">In progress</p>
            <h2 className="text-headline font-semibold">{live.title}</h2>
          </div>
          <Button onClick={() => navigate(`/session/${live.id}`)}>Continue</Button>
        </Card>
      ) : null}

      {checkIn ? (
        <Card className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 className="text-headline font-semibold">This morning</h2>
            <button type="button" className={`${linkClass} -my-2.5`} onClick={() => setChecking(true)}>Edit</button>
          </div>
          <ul className="flex flex-col gap-1.5 text-callout text-text-2">
            {notable.map((s) => <li key={s.id} className="flex justify-between">{s.name}<Score value={checkIn.scores[s.id]} limits={w.limits} /></li>)}
            {notable.length < sites.length ? <li>{notable.length ? 'Other sites' : 'All sites'} at {w.limits.greenMax}/10 or less</li> : null}
          </ul>
        </Card>
      ) : (
        <Card tone={live ? 'default' : 'active'} className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-headline font-semibold">Morning check-in</h2>
            <p className="text-callout text-text-2">Your scores adjust today’s sessions.</p>
          </div>
          <Button className="shrink-0" variant={live ? 'ghost' : 'primary'} onClick={() => setChecking(true)}>Check in</Button>
        </Card>
      )}

      <Block
        title="Sessions"
        action={
          <div className="w-36">
            <Segmented label="Place" value={w.place} onChange={(p) => void setPlace(p)} options={[{ id: 'gym', name: 'Gym' }, { id: 'home', name: 'Home' }]} />
          </div>
        }
      >
        {cell.planned.map((s, i) => <SessionCard key={s.id} session={s} date={today} primary={i === 0 && !live && !!checkIn} />)}
        {logged.length ? (
          <List>
            {logged.map((s) => (
              <Row
                key={s.id}
                to={`/session/${s.id}`}
                lead={s.status === 'done' ? <span role="img" aria-label="Done" className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent"><Check size={18} aria-hidden="true" /></span> : <span role="img" aria-label="Skipped" className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-3 text-text-3"><SkipForward size={16} aria-hidden="true" /></span>}
                title={s.title}
                detail={s.status === 'skipped' ? 'Skipped' : undefined}
                value={s.status === 'done' ? fmtMinutes(s.minutes) : undefined}
              />
            ))}
          </List>
        ) : null}
        {!cell.planned.length && !logged.length && !live ? <Hint>Nothing planned for today.</Hint> : null}
        <Button variant="quiet" onClick={() => setOther(true)}><Plus size={18} className="mr-1.5" aria-hidden="true" />Other session</Button>
      </Block>

      <Nudges w={w} today={today} />
      <CheckInSheet date={today} open={checking} onClose={() => setChecking(false)} />
      <OtherSessionSheet date={today} open={other} onClose={() => setOther(false)} />
    </Screen>
  )
}

/** Things worth knowing, never deadlines. */
function Nudges({ w, today }: { w: World; today: IsoDate }) {
  const ready = w.paths.filter((p) => gateFor(p, w, today).ready)
  const due = dueTests(w, today)
  const program = w.plan.program
  const main = w.plan.days.flat().filter((s) => s.program && s.area === 'strength')
  const done = new Set(w.sessions.filter((s) => s.status === 'done' && (!w.programSince || s.date >= w.programSince)).map((s) => s.planSessionId))
  const weekDone = program && main.length > 0 && main.every((s) => done.has(s.id)) && w.programWeek < program.weeks
  if (!ready.length && !due.length && !weekDone) return null
  return (
    <Block title="Next steps">
      <List>
        {weekDone ? (
          <Row title={`${program.name} week ${w.programWeek} is complete`} detail={`Tap to start week ${w.programWeek + 1}`} onClick={() => void setProgramWeek(w.programWeek + 1)} />
        ) : null}
        {ready.map((p) => <Row key={p.id} to={`/progress/path/${p.id}`} title={`${p.name}: ready to move up`} detail="Every condition is met" />)}
        {due.length ? <Row to="/body/tests" title={due.length === 1 ? 'A test is due' : `${due.length} tests are due`} detail={due.map((d) => d.test.name).join(', ')} /> : null}
      </List>
    </Block>
  )
}

/** The week at a glance; one tap opens it. */
function WeekStrip({ w, today }: { w: World; today: IsoDate }) {
  const cells = weekCells(today, today, w.plans, w.sessions)
  const done = cells.flatMap((c) => c.logged).filter((s) => s.status === 'done')
  const minutes = done.reduce((n, s) => n + s.minutes + (s.filmMin ?? 0), 0)
  return (
    <Link to="/week" className="block rounded-card bg-surface px-2 pb-3 pt-3">
      <ol className="grid grid-cols-7">
        {cells.map((c, i) => {
          const now = c.date === today
          return (
            <li key={c.date} className="flex flex-col items-center gap-1.5">
              <span className={['text-label font-medium', now ? 'text-text' : 'text-text-3'].join(' ')}>{DAY_NAMES[i].slice(0, 2)}</span>
              <span className={['num inline-flex size-8 items-center justify-center rounded-full font-numeric text-body font-semibold', now ? 'bg-text text-bg' : c.date < today ? 'text-text' : 'text-text-3'].join(' ')}>{Number(c.date.slice(8))}</span>
              <span className="flex min-h-2 items-center gap-1">
                {c.logged.filter((s) => s.status === 'done').map((s) => <span key={s.id} className="size-2 rounded-full bg-accent" role="img" aria-label={`${s.title} done`} />)}
                {[...c.planned, ...c.missed].map((s) => <span key={s.id} className="size-2 rounded-full border border-control" role="img" aria-label={`${s.title} ${c.date < today ? 'not done' : 'planned'}`} />)}
              </span>
            </li>
          )
        })}
      </ol>
      <p className="num mt-3 flex items-center justify-between border-t border-hairline px-2 pt-2.5 text-caption text-text-2">
        <span>{done.length} {done.length === 1 ? 'session' : 'sessions'} done this week{minutes ? ` · ${fmtMinutes(minutes)}` : ''}</span>
        <ChevronRight size={16} className="text-text-3" aria-hidden="true" />
      </p>
    </Link>
  )
}
