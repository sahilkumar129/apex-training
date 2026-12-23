import { Link, useParams, useSearchParams } from 'react-router-dom'
import { AreaIcon } from '../../components/AreaIcon'
import { Screen } from '../../components/ScreenHeader'
import { HoursChart, Spark } from '../../components/charts'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Block, Hint, List, Row, Segmented } from '../../components/ui/fields'
import { fmtDated, relativeDay } from '../../core/dates'
import { resultsFor, resultText } from '../../core/gates'
import { weeklyMinutes, type ExerciseTrend, type Period, type TestTrend } from '../../core/progress'
import { AREAS, AREA_COLOR, METRICS, RANGES, buckets } from '../../core/trends'
import type { AreaId } from '../../core/types'
import { useWorld } from '../../store/hooks'
import { ChangeMark, Outcome } from './parts'
import { useRange, useTrends } from './useTrends'
import { PLAN_WORDS, basisText, exerciseDetail, exerciseValue, perWeek, testValue } from './wording'

export default function AreaScreen() {
  const { id = '' } = useParams()
  const area = AREAS.find((a) => a.id === id)
  if (!area) return <Screen title="Area not found" backTo="/progress?view=trends" backLabel="Trends"><Hint>Choose one from Trends.</Hint></Screen>
  return <Detail area={area.id} name={area.name} />
}

const ORDER = { better: 0, slipping: 0, steady: 1, early: 2 }

function Detail({ area, name }: { area: AreaId; name: string }) {
  const w = useWorld()
  const [range, setRange] = useRange()
  const [params, setParams] = useSearchParams()
  const showAll = params.has('all')
  const data = useTrends(range)
  const back = `/progress?view=trends${range === '4w' ? '' : `&range=${range}`}`
  const title = { title: name, backTo: back, backLabel: 'Trends', right: <AreaIcon area={area} /> }
  if (!data) return <Screen {...title}><div aria-busy="true" className="h-96" /></Screen>

  const { trends: t, sessions, first, today } = data
  const all = t.exercises.filter((e) => e.area === area)
  const key = all.filter((e) => t.key.has(e.exercise.id)).toSorted((a, b) => Number(a.planLed) - Number(b.planLed) || ORDER[a.change] - ORDER[b.change] || Math.abs(b.shift) - Math.abs(a.shift))
  // The biggest moves get a chart; the rest stays one line each.
  const moved = key.filter((e) => !e.planLed && (e.change === 'better' || e.change === 'slipping')).slice(0, 4)
  const rest = key.filter((e) => !moved.includes(e))
  const others = all.filter((e) => !t.key.has(e.exercise.id))
  const tests = t.tests.filter((x) => x.area === area)
  const tested = tests.filter((x) => x.results)
  const paths = w.paths.filter((p) => p.area === area)
  const steps = t.steps.filter((s) => s.path.area === area)
  const prev = t.comparable ? t.period.prev : undefined
  const own = sessions.filter((s) => s.area === area)
  return (
    <Screen {...title}>
      <div className="flex flex-col gap-2">
        <Segmented label="Period" value={range} onChange={setRange} options={RANGES} />
        <p className="px-1 text-caption text-text-3">{basisText(data.range, t.comparable)}</p>
      </div>

      <Block title="Key exercises">
        {moved.map((e) => <MovedCard key={e.exercise.id} e={e} period={t.period} />)}
        {rest.length ? <List>{rest.map((e) => <ExerciseRow key={e.exercise.id} e={e} />)}</List> : null}
        {!key.length ? <Hint>None done in this period.</Hint> : null}
      </Block>

      {tests.length ? (
        <Block title="Tests">
          {tested.length ? <List>{tested.map((x) => <TestRow key={x.test.id} x={x} today={today} />)}</List> : null}
          {tests.length > tested.length ? <List><Row to="/body/tests" title="Not tested yet" detail="A first result is the baseline" value={tests.length - tested.length} /></List> : null}
        </Block>
      ) : null}

      {paths.length ? (
        <Block title="Steps earned">
          {steps.length ? <List>{steps.map((s) => <Row key={s.path.id + s.step.id} to={`/progress/path/${s.path.id}`} title={s.step.title} detail={s.path.name} value={fmtDated(s.date)} />)}</List> : <Hint>None in this period.</Hint>}
        </Block>
      ) : null}

      <Block title="Time">
        <Card>
          <p className="num mb-3 text-callout text-text-2">{perWeek(weeklyMinutes(sessions, t.period, first, area), prev && weeklyMinutes(sessions, prev, first, area))}</p>
          <HoursChart data={buckets(own, data.range, today, first)} />
        </Card>
      </Block>

      {others.length ? (
        <Block title={showAll ? 'Other exercises' : undefined}>
          {showAll ? <List>{others.map((e) => <ExerciseRow key={e.exercise.id} e={e} />)}</List> : (
            <Button
              variant="quiet"
              onClick={() => {
                const next = new URLSearchParams(params)
                next.set('all', '1')
                setParams(next, { replace: true })
              }}
            >
              Show {others.length} other {others.length === 1 ? 'exercise' : 'exercises'}
            </Button>
          )}
        </Block>
      ) : null}
    </Screen>
  )
}

function MovedCard({ e, period }: { e: ExerciseTrend; period: Period }) {
  return (
    <Link to={`/exercise/${e.exercise.id}`} className="block rounded-card bg-surface p-4">
      <span className="flex items-start justify-between gap-3">
        <span className="min-w-0">
          <span className="block text-body text-text">{e.exercise.name}</span>
          <span className="mt-0.5 block text-caption text-text-3">{exerciseDetail(e)}</span>
        </span>
        <Outcome mark={<ChangeMark change={e.change} />}>{exerciseValue(e)}</Outcome>
      </span>
      {e.points.length > 1 ? <span className="mt-2 block"><Spark points={e.points} from={period.from} to={period.to} color={AREA_COLOR[e.area]} label={`${e.exercise.name}: ${METRICS[e.metric].name.toLowerCase()} from ${e.points[0].value} to ${e.points.at(-1)!.value} ${METRICS[e.metric].unit}`} /></span> : null}
    </Link>
  )
}

const ExerciseRow = ({ e }: { e: ExerciseTrend }) => (
  <Row to={`/exercise/${e.exercise.id}`} title={e.exercise.name} detail={exerciseDetail(e)} value={<Outcome mark={<ChangeMark change={e.change} words={e.planLed ? PLAN_WORDS : undefined} />}>{exerciseValue(e)}</Outcome>} />
)

function TestRow({ x, today }: { x: TestTrend; today: string }) {
  const last = resultsFor(x.test.id, useWorld().results).at(-1)!
  const mark = x.due ? <span className="text-caption font-medium text-warning">Due again</span> : x.change !== 'early' ? <ChangeMark change={x.change} /> : <span className="text-caption text-text-3">{x.results === 1 ? 'Baseline' : 'No new result'}</span>
  return <Row to={`/body/test/${x.test.id}`} title={x.test.name} detail={x.test.sides ? `${resultText(last, x.test)}, ${relativeDay(last.date, today)}` : relativeDay(last.date, today).replace(/^./, (c) => c.toUpperCase())} value={<Outcome mark={mark}>{x.test.sides && x.change !== 'better' && x.change !== 'slipping' ? null : testValue(x)}</Outcome>} />
}
