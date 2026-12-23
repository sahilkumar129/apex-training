import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Screen } from '../../components/ScreenHeader'
import { Sheet } from '../../components/Sheet'
import { Button } from '../../components/ui/Button'
import { Block, Field, List, Row, Segmented, Select, Toggle } from '../../components/ui/fields'
import { relativeDay } from '../../core/dates'
import { dueTests, resultsFor, resultText } from '../../core/gates'
import { AREAS } from '../../core/trends'
import type { AreaId, Test } from '../../core/types'
import { newId } from '../../store/actions'
import { useToday, useWorld } from '../../store/hooks'
import { put } from '../../store/records'

export default function TestsScreen() {
  const w = useWorld()
  const today = useToday()
  const [adding, setAdding] = useState(false)
  const due = new Set(dueTests(w, today).map((d) => d.test.id))
  const last = (t: Test) => resultsFor(t.id, w.results).at(-1)
  const groups = [
    { name: 'Due again', list: w.tests.filter((t) => due.has(t.id)) },
    { name: 'Up to date', list: w.tests.filter((t) => last(t) && !due.has(t.id)) },
    { name: 'Not tested yet', list: w.tests.filter((t) => !last(t)) },
  ]
  return (
    <Screen title="Tests" subtitle="Same time of day, same warm-up, same setup." backTo="/body" backLabel="Body">
      {groups.filter((g) => g.list.length).map((g) => (
        <Block key={g.name} title={g.name}>
          <List>
            {g.list.map((t) => {
              const r = last(t)
              return <Row key={t.id} to={`/body/test/${t.id}`} title={t.name} detail={r ? relativeDay(r.date, today) : t.how} value={r ? resultText(r, t) : undefined} />
            })}
          </List>
        </Block>
      ))}
      <Button variant="ghost" onClick={() => setAdding(true)}>New test</Button>
      <Sheet open={adding} title="New test" onClose={() => setAdding(false)}><NewTest order={w.tests.length + 1} /></Sheet>
    </Screen>
  )
}

function NewTest({ order }: { order: number }) {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [unit, setUnit] = useState('')
  const [how, setHow] = useState('')
  const [sides, setSides] = useState(false)
  const [area, setArea] = useState<AreaId>('movement')
  const [better, setBetter] = useState<Test['better']>('higher')
  return (
    <div className="flex flex-col gap-4">
      <Field label="Name" value={name} onChange={setName} />
      <Field label="Unit" value={unit} onChange={setUnit} placeholder="cm, s, reps, °" />
      <Field label="How to do it" multiline value={how} onChange={setHow} />
      <Segmented label="Which direction is better?" value={better} onChange={setBetter} options={[{ id: 'higher', name: 'Higher is better' }, { id: 'lower', name: 'Lower is better' }]} />
      <Select label="Training area" value={area} onChange={setArea} options={AREAS} />
      <div><Toggle label="Left and right separately" value={sides} onChange={setSides} /></div>
      <Button
        disabled={!name.trim() || !unit.trim()}
        onClick={async () => {
          const id = newId()
          await put('test', { id, name: name.trim(), unit: unit.trim(), how: how.trim(), sides, better, area, noise: 0, everyDays: 28, order })
          navigate(`/body/test/${id}`)
        }}
      >
        Create test
      </Button>
    </div>
  )
}
