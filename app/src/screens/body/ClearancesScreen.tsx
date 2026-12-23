import { useState } from 'react'
import { Screen } from '../../components/ScreenHeader'
import { Sheet } from '../../components/Sheet'
import { Button } from '../../components/ui/Button'
import { Block, Field, Hint, List, Row, Select } from '../../components/ui/fields'
import { CLEARANCE_LABEL, latestAnswer } from '../../core/clearance'
import { fmtDated } from '../../core/dates'
import type { Clearance, ClearanceStatus } from '../../core/types'
import { showToast } from '../../lib/toast'
import { newId } from '../../store/actions'
import { useToday, useWorld } from '../../store/hooks'
import { put } from '../../store/records'

export default function ClearancesScreen() {
  const w = useWorld()
  const [picked, setPicked] = useState<Clearance | null>(null)
  const [adding, setAdding] = useState(false)
  const all = [...w.clearances.values()]
  const groups = [
    { name: 'Waiting for an answer, already in training', list: all.filter((c) => latestAnswer(c).status === 'waiting' && c.ongoing) },
    { name: 'Blocked until approved', list: all.filter((c) => (latestAnswer(c).status === 'waiting' && !c.ongoing) || latestAnswer(c).status === 'not-yet') },
    { name: 'Approved', list: all.filter((c) => ['approved', 'modified'].includes(latestAnswer(c).status)) },
  ]
  return (
    <Screen title="Clearances" subtitle="Record your physio’s answers. Blocked activities cannot be planned or started." backTo="/body" backLabel="Body">
      {groups.filter((g) => g.list.length).map((g) => (
        <Block key={g.name} title={g.name}>
          <List>
            {g.list.map((c) => {
              const a = latestAnswer(c)
              return <Row key={c.id} title={c.name} detail={[c.dose, a.conditions].filter(Boolean).join(' · ')} value={a.status === 'waiting' ? undefined : a.status === 'not-yet' ? 'Not yet' : a.status === 'modified' ? 'With changes' : undefined} onClick={() => setPicked(c)} />
            })}
          </List>
        </Block>
      ))}
      <Button variant="ghost" onClick={() => setAdding(true)}>Add an activity to ask about</Button>
      <Sheet open={picked != null} title={picked?.name ?? ''} onClose={() => setPicked(null)}>{picked ? <Answer c={picked} onDone={() => setPicked(null)} /> : null}</Sheet>
      <Sheet open={adding} title="Ask about an activity" onClose={() => setAdding(false)}><Add order={all.length + 1} onDone={() => setAdding(false)} /></Sheet>
    </Screen>
  )
}

function Answer({ c, onDone }: { c: Clearance; onDone: () => void }) {
  const today = useToday()
  const last = latestAnswer(c)
  const [status, setStatus] = useState<ClearanceStatus>(last.status)
  const [conditions, setConditions] = useState(last.conditions ?? '')
  const [by, setBy] = useState(last.by ?? '')
  const [date, setDate] = useState(today)
  return (
    <div className="flex flex-col gap-4">
      <Hint>{c.dose}</Hint>
      <Select<ClearanceStatus> label="Answer" value={status} onChange={setStatus} options={(Object.keys(CLEARANCE_LABEL) as ClearanceStatus[]).map((id) => ({ id, name: CLEARANCE_LABEL[id] }))} />
      {status !== 'waiting' ? (
        <>
          <Field label={status === 'modified' ? 'What changes?' : 'Conditions (optional)'} multiline value={conditions} onChange={setConditions} />
          <Field label="Answered by" value={by} onChange={setBy} />
          <Field label="Date" type="date" value={date} onChange={(d) => d && setDate(d)} />
        </>
      ) : null}
      <Button
        disabled={status === 'modified' && !conditions.trim()}
        onClick={async () => {
          await put('clearance', { ...c, answers: [...c.answers, { status, conditions: conditions.trim() || undefined, by: by.trim() || undefined, date }] })
          showToast('Answer saved')
          onDone()
        }}
      >
        Save answer
      </Button>
      {c.answers.length ? (
        <Block title="Earlier answers">
          <List>{c.answers.toReversed().map((a, i) => <Row key={i} title={CLEARANCE_LABEL[a.status]} detail={[a.conditions, a.by].filter(Boolean).join(' · ')} value={fmtDated(a.date)} />)}</List>
        </Block>
      ) : null}
    </div>
  )
}

function Add({ order, onDone }: { order: number; onDone: () => void }) {
  const [name, setName] = useState('')
  const [dose, setDose] = useState('')
  return (
    <div className="flex flex-col gap-4">
      <Field label="Activity" value={name} onChange={setName} />
      <Field label="Planned amount" value={dose} onChange={setDose} />
      <Hint>It stays blocked until you record an approval. Link it to exercises in the exercise library.</Hint>
      <Button disabled={!name.trim()} onClick={async () => { await put('clearance', { id: newId(), name: name.trim(), dose: dose.trim(), order, ongoing: false, answers: [] }); onDone() }}>Add</Button>
    </div>
  )
}
