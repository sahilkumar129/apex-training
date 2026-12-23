import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Screen } from '../../components/ScreenHeader'
import { LineChart } from '../../components/charts'
import { Card } from '../../components/ui/Card'
import { Block, Hint, List, Row, Score, Segmented } from '../../components/ui/fields'
import { responses, triggers } from '../../core/body'
import { fmtDay, relativeDay } from '../../core/dates'
import { RANGES, rangeStart, thin, type RangeId } from '../../core/trends'
import { useLive, useToday, useWorld } from '../../store/hooks'
import { between, firstDate } from '../../store/records'

export default function SiteScreen() {
  const { id = '' } = useParams()
  const w = useWorld()
  const today = useToday()
  const [range, setRange] = useState<RangeId>('4w')
  const first = useLive(async () => (await firstDate('checkin')) ?? null, [])
  const from = rangeStart(range, today, first ?? undefined)
  const checkIns = useLive(() => between('checkin', from, today), [from, today])
  const site = w.sites.find((s) => s.id === id)
  if (!site) return <Screen title="Site not found" backTo="/body" backLabel="Body"><Hint>It was removed.</Hint></Screen>

  const all = (checkIns ?? []).filter((c) => c.scores[id] != null).map((c) => ({ date: c.date, value: c.scores[id] }))
  const { points, unit } = thin(all, from, today)
  const after = responses(id, w.sessions, w.checkIns, w.exercises).toReversed().slice(0, 12)
  const found = triggers(id, w.sessions)
  const settled = after.filter((r) => r.rise != null)
  return (
    <Screen title={site.name} backTo="/body" backLabel="Body">
      <Segmented label="Period" value={range} onChange={setRange} options={RANGES} />
      <Card>
        <LineChart label={`${site.name}, morning pain`} from={from} to={today} yMin={0} yMax={10} unit="/ 10" mark={{ value: w.limits.greenMax, label: 'Green limit' }} series={[{ name: 'Morning pain', color: 'var(--chart-a)', points }]} />
        {unit !== 'day' && points.length ? <p className="mt-1 text-caption text-text-3">Highest score of each {unit}</p> : null}
      </Card>
      <Block title="The morning after training" action={settled.length ? <span className="num text-callout text-text-2">{settled.filter((r) => r.rise! <= 0).length} of {settled.length} settled</span> : undefined}>
        {after.length ? (
          <List>
            {after.map((r) => (
              <Row
                key={r.session.id}
                to={`/session/${r.session.id}`}
                title={r.session.title}
                detail={`${fmtDay(r.session.date)}${r.session.peak[id] != null ? ` · during: ${r.session.peak[id]}/10` : ''}`}
                value={r.before != null && r.after != null ? <span className={r.rise! > 0 ? 'text-warning' : undefined}>{r.before} → {r.after}</span> : 'Not scored'}
              />
            ))}
          </List>
        ) : <Hint>Sessions that load this site appear here, with the score before and the morning after.</Hint>}
        {after.length ? <Hint>This shows what followed a session, not what caused it.</Hint> : null}
      </Block>
      <Block title="Exercises with pain noted">
        {found.length ? <List>{found.map((t) => <Row key={t.exerciseId} to={`/exercise/${t.exerciseId}`} title={w.exercises.get(t.exerciseId)?.name ?? t.exerciseId} detail={`${t.times} ${t.times === 1 ? 'time' : 'times'} · last ${relativeDay(t.last, today)}`} value={<Score value={t.worst} limits={w.limits} />} />)}</List> : <Hint>None. During a session, open an exercise and tap “Note pain”.</Hint>}
      </Block>
    </Screen>
  )
}
