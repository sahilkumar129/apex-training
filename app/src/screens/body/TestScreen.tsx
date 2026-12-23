import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Screen } from '../../components/ScreenHeader'
import { LineChart, type Series } from '../../components/charts'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Block, Confirm, Field, Hint, List, Row } from '../../components/ui/fields'
import { addDays, fmtDated } from '../../core/dates'
import { resultsFor, resultText, withUnit } from '../../core/gates'
import type { Test, TestResult } from '../../core/types'
import { showToast } from '../../lib/toast'
import { newId } from '../../store/actions'
import { useToday, useWorld } from '../../store/hooks'
import { put, remove } from '../../store/records'

const num = (s: string) => {
  const n = Number(s.replace(',', '.'))
  return s.trim() && Number.isFinite(n) ? n : undefined
}

export default function TestScreen() {
  const { id = '' } = useParams()
  const w = useWorld()
  const t = w.tests.find((x) => x.id === id)
  if (!t) return <Screen title="Test not found" backTo="/body/tests" backLabel="Tests"><Hint>It was removed.</Hint></Screen>
  return <Detail t={t} />
}

function change(t: Test, a: number | undefined, b: number | undefined): string | null {
  if (a == null || b == null) return null
  const d = Math.round((b - a) * 10) / 10
  if (Math.abs(d) < t.noise || d === 0) return 'no clear change'
  return `${d > 0 ? '+' : ''}${withUnit(d, t.unit)}, ${d > 0 === (t.better === 'higher') ? 'better' : 'worse'}`
}

function Detail({ t }: { t: Test }) {
  const w = useWorld()
  const today = useToday()
  const all = resultsFor(t.id, w.results)
  const [v, setV] = useState({ value: '', left: '', right: '' })
  const [date, setDate] = useState(today)
  const [deleting, setDeleting] = useState<TestResult | null>(null)
  const line = (name: string, key: 'value' | 'left' | 'right', color: string): Series => ({ name, color, points: all.filter((r) => r[key] != null).map((r) => ({ date: r.date, value: r[key]! })) })
  const series = t.sides ? [line('Left', 'left', 'var(--chart-a)'), line('Right', 'right', 'var(--chart-b)')] : [line(t.name, 'value', 'var(--chart-a)')]
  const [first, last] = [all[0], all.at(-1)]
  const changes = first && last && first !== last
    ? t.sides ? [['Left', change(t, first.left, last.left)], ['Right', change(t, first.right, last.right)]] : [['Since the first test', change(t, first.value, last.value)]]
    : []
  const ready = t.sides ? num(v.left) != null || num(v.right) != null : num(v.value) != null
  return (
    <Screen title={t.name} subtitle={t.how} backTo="/body/tests" backLabel="Tests">
      {all.length ? (
        <Card>
          <LineChart label={t.name} unit={t.unit} from={all.length > 1 ? first!.date : addDays(first!.date, -14)} to={last!.date > today ? last!.date : today} series={series} />
          {changes.map(([name, text]) => text ? <p key={name} className="num text-callout text-text-2">{name}: {text}</p> : null)}
        </Card>
      ) : null}
      <Block title="Add a result">
        <Card className="flex flex-col gap-4">
          {t.sides ? (
            <div className="grid grid-cols-2 gap-3">
              <Field type="decimal" label={`Left (${t.unit})`} value={v.left} onChange={(left) => setV({ ...v, left })} />
              <Field type="decimal" label={`Right (${t.unit})`} value={v.right} onChange={(right) => setV({ ...v, right })} />
            </div>
          ) : <Field type="decimal" label={`Result (${t.unit})`} value={v.value} onChange={(value) => setV({ ...v, value })} />}
          <Field label="Date" type="date" value={date} onChange={(d) => d && setDate(d)} />
          <Button
            disabled={!ready || date > today}
            onClick={async () => {
              const r: TestResult = { id: newId(), testId: t.id, date, ...(t.sides ? { left: num(v.left), right: num(v.right) } : { value: num(v.value) }) }
              await put('result', r)
              setV({ value: '', left: '', right: '' })
              showToast('Result saved')
            }}
          >
            Save result
          </Button>
        </Card>
      </Block>
      {all.length ? (
        <Block title="Results">
          <List>{all.toReversed().map((r) => <Row key={r.id} title={resultText(r, t)} value={fmtDated(r.date)} onClick={() => setDeleting(r)} />)}</List>
          <Hint>Tap a result to delete it.</Hint>
        </Block>
      ) : null}
      <Confirm open={deleting != null} title="Delete this result?" body={deleting ? `${resultText(deleting, t)}, ${fmtDated(deleting.date)}` : ''} action="Delete" onClose={() => setDeleting(null)} onConfirm={() => deleting && void remove('result', deleting.id)} />
    </Screen>
  )
}
