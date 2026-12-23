import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Screen } from '../../components/ScreenHeader'
import { PainStrip } from '../../components/charts'
import { Button } from '../../components/ui/Button'
import { Block, Hint, List, Row, Score } from '../../components/ui/fields'
import { activeSites } from '../../core/body'
import { latestAnswer } from '../../core/clearance'
import { addDays, fmtDay, relativeDay } from '../../core/dates'
import { dueTests } from '../../core/gates'
import { useToday, useWorld } from '../../store/hooks'
import { CheckInSheet } from '../today/CheckInSheet'

export default function BodyScreen() {
  const w = useWorld()
  const today = useToday()
  const [checking, setChecking] = useState(false)
  const from = addDays(today, -27)
  const recent = [...w.checkIns.values()].filter((c) => c.date >= from)
  const waiting = [...w.clearances.values()].filter((c) => latestAnswer(c).status === 'waiting').length
  const due = dueTests(w, today).length
  return (
    <Screen title="Body" subtitle="Morning pain, last four weeks">
      {!w.checkIns.has(today) ? <Button onClick={() => setChecking(true)}>Morning check-in</Button> : null}
      <Block>
        <ul className="divide-y divide-hairline overflow-hidden rounded-card bg-surface">
          {activeSites(w.sites).map((s) => {
            const points = recent.filter((c) => c.scores[s.id] != null).map((c) => ({ date: c.date, value: c.scores[s.id] }))
            const last = points.at(-1)
            return (
              <li key={s.id}>
                <Link to={`/body/site/${s.id}`} className="block px-4 pb-4 pt-3.5">
                  <span className="mb-1 flex items-start justify-between gap-3">
                    <span className="min-w-0">
                      <span className="block text-headline font-semibold">{s.name}</span>
                      <span className="text-caption text-text-3">{last ? `Scored ${relativeDay(last.date, today)}` : 'No scores yet'}</span>
                    </span>
                    <span className="flex items-center gap-1.5 text-headline font-semibold"><Score value={last?.value} limits={w.limits} /><ChevronRight size={18} className="text-text-3" aria-hidden="true" /></span>
                  </span>
                  <PainStrip points={points} from={from} to={today} limits={w.limits} />
                </Link>
              </li>
            )
          })}
        </ul>
        {recent.length ? <p className="flex justify-between px-4 text-caption text-text-3"><span>{fmtDay(from)}</span><span>Taller bar, more pain</span><span>Today</span></p> : null}
        {!recent.length ? <Hint>A few mornings of check-ins will show how each site responds to training.</Hint> : null}
      </Block>
      <Block title="With your physio">
        <List>
          <Row to="/body/clearances" title="Clearances" detail="What is approved, and what still waits" value={waiting ? `${waiting} waiting` : 'All answered'} />
          <Row to="/body/tests" title="Tests" detail="Repeat about every four weeks" value={due ? `${due} due` : undefined} />
          <Row to="/report" title="Physio report" detail="One page to print or show" />
        </List>
      </Block>
      <CheckInSheet date={today} open={checking} onClose={() => setChecking(false)} />
    </Screen>
  )
}
