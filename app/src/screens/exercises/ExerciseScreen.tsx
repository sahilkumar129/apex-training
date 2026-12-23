import { Star } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Screen } from '../../components/ScreenHeader'
import { Sheet } from '../../components/Sheet'
import { LineChart } from '../../components/charts'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Block, Hint, List, Row, Segmented, Select } from '../../components/ui/fields'
import { fmtDated } from '../../core/dates'
import { doneText } from '../../core/dose'
import { keyExercises } from '../../core/progress'
import { METRICS, RANGES, measure, metricsFor, rangeStart, type MetricId, type RangeId } from '../../core/trends'
import type { Exercise } from '../../core/types'
import { showToast } from '../../lib/toast'
import { useLive, useToday, useWorld } from '../../store/hooks'
import { sessionsWith, update } from '../../store/records'
import { ExerciseForm } from './ExerciseForm'

export default function ExerciseScreen() {
  const { id = '' } = useParams()
  const ex = useWorld().exercises.get(id)
  const navigate = useNavigate()
  if (!ex) return <Screen title="Exercise not found" backTo="/exercises" backLabel="Exercises"><Hint>It was removed.</Hint></Screen>
  return <Detail ex={ex} onBack={() => navigate(-1)} />
}

function Detail({ ex, onBack }: { ex: Exercise; onBack: () => void }) {
  const today = useToday()
  const [range, setRange] = useState<RangeId>('3m')
  const [chosen, setMetric] = useState<MetricId | null>(null)
  const [editing, setEditing] = useState(false)
  const starred = keyExercises(useWorld()).has(ex.id)
  const sessions = (useLive(() => sessionsWith(ex.id), [ex.id]) ?? []).filter((s) => s.status === 'done')
  const logs = sessions.flatMap((s) => s.entries.filter((e) => e.exerciseId === ex.id && e.state === 'done').map((e) => ({ s, e })))
  const metrics = metricsFor(ex, logs.map((l) => l.e))
  const metric = chosen && metrics.includes(chosen) ? chosen : metrics[0]
  const from = rangeStart(range, today, sessions[0]?.date)
  // One point per day: the best one when it was done twice.
  const byDay = new Map<string, number>()
  for (const { s, e } of logs) {
    const v = measure(e, metric)
    if (v != null && s.date >= from) byDay.set(s.date, Math.max(byDay.get(s.date) ?? 0, v))
  }
  const points = [...byDay].map(([date, value]) => ({ date, value }))
  const best = logs.reduce<{ v: number; date: string } | null>((b, { s, e }) => {
    const v = measure(e, metric)
    return v != null && (!b || v > b.v) ? { v, date: s.date } : b
  }, null)
  return (
    <Screen title={ex.name} subtitle={logs.length ? `Done ${logs.length} ${logs.length === 1 ? 'time' : 'times'}` : 'Not done yet'} onBack={onBack} right={
        <>
          {ex.log !== 'tick' ? (
            <button
              type="button"
              aria-pressed={starred}
              aria-label="Follow in Trends"
              className="inline-flex size-hit-min items-center justify-center rounded-full"
              onClick={() => {
                void update('exercise', ex.id, (e) => ({ ...e, key: !starred }))
                showToast(starred ? 'No longer followed in Trends' : 'Followed in Trends')
              }}
            >
              <Star size={22} className={starred ? 'fill-accent text-accent' : 'text-text-3'} aria-hidden="true" />
            </button>
          ) : null}
          <Button size="min" variant="ghost" onClick={() => setEditing(true)}>Edit</Button>
        </>
      }>
      {ex.log !== 'tick' && logs.length ? (
        <>
          <Segmented label="Period" value={range} onChange={setRange} options={RANGES} />
          <Card className="flex flex-col gap-3">
            {metrics.length > 1 ? <Select label="Show" value={metric} onChange={setMetric} options={metrics.map((m) => ({ id: m, name: METRICS[m].name }))} /> : <p className="text-callout text-text-2">{METRICS[metric].name}</p>}
            <LineChart label={`${ex.name}: ${METRICS[metric].name}`} unit={METRICS[metric].unit} from={from} to={today} series={[{ name: METRICS[metric].name, color: 'var(--chart-a)', points }]} />
            {best ? <p className="num text-callout text-text-2">Best: <strong className="font-semibold text-text">{best.v} {METRICS[metric].unit}</strong> on {fmtDated(best.date)}</p> : null}
            {metric === 'e1rm' ? <Hint>A guide from weight and reps, most reliable at 10 reps or fewer.</Hint> : null}
          </Card>
        </>
      ) : null}
      {ex.cues.length || ex.home ? (
        <Block title="How to do it">
          <ul className="list-disc space-y-1 pl-5 text-callout text-text-2">{ex.cues.map((c) => <li key={c}>{c}</li>)}</ul>
          {ex.home ? <p className="text-callout text-text-2">At home: {ex.home}</p> : null}
        </Block>
      ) : null}
      {logs.length ? (
        <Block title="Log">
          <List>{logs.toReversed().slice(0, 50).map(({ s, e }) => <Row key={s.id + e.id} to={`/session/${s.id}`} title={doneText(e, ex)} detail={s.title} value={fmtDated(s.date)} />)}</List>
        </Block>
      ) : null}
      <Sheet open={editing} title="Edit exercise" onClose={() => setEditing(false)}><ExerciseForm start={ex} onSaved={() => setEditing(false)} /></Sheet>
    </Screen>
  )
}
