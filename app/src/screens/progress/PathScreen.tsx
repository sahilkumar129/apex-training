import { Check, Circle, CircleDot } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Screen } from '../../components/ScreenHeader'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Block, Confirm, Hint, List, Row, linkClass } from '../../components/ui/fields'
import { fmtDated, localDate } from '../../core/dates'
import { gateFor, movesFor, tickId, type ReqStatus } from '../../core/gates'
import type { Path, Step } from '../../core/types'
import { showToast } from '../../lib/toast'
import { movePath } from '../../store/actions'
import { useToday, useWorld } from '../../store/hooks'
import { put, remove } from '../../store/records'

export default function PathScreen() {
  const { id = '' } = useParams()
  const w = useWorld()
  const path = w.paths.find((p) => p.id === id)
  if (!path) return <Screen title="Path not found" backTo="/progress" backLabel="Progress"><Hint>It was removed.</Hint></Screen>
  return <Detail path={path} />
}

function Detail({ path }: { path: Path }) {
  const w = useWorld()
  const g = gateFor(path, w, useToday())
  const [back, setBack] = useState(false)
  const moves = movesFor(path.id, w.moves).toReversed()
  const previous = path.steps[g.current.index - 1]
  return (
    <Screen title={path.name} subtitle={path.why} backTo="/progress" backLabel="Progress" right={<Link className={linkClass} to={`/progress/path/${path.id}/edit`}>Edit</Link>}>
      <Card tone="active">
        <p className="num text-caption text-text-2">Now · step {g.current.index + 1} of {path.steps.length}{g.weeks ? ` · trained in ${g.weeks} ${g.weeks === 1 ? 'week' : 'weeks'}` : ''}</p>
        <h2 className="mt-1 text-title-2 font-semibold tracking-title">{g.current.step.title}</h2>
        {g.current.step.work ? <p className="mt-1 text-callout text-text-2">{g.current.step.work}</p> : null}
      </Card>

      {g.next ? (
        <Block title={`To reach ${g.next.title}`} action={g.reqs.length ? <span className="num text-callout text-text-2">{g.met} of {g.reqs.length}</span> : undefined}>
          {g.reqs.length ? <ul className="flex flex-col divide-y divide-hairline rounded-card bg-surface">{g.reqs.map((r) => <Req key={r.req.id} r={r} path={path} step={g.next!} />)}</ul> : <Hint>No conditions. Move up when you like.</Hint>}
          <Button
            disabled={!g.ready}
            onClick={() => {
              void movePath(path.id, g.next!.id, false)
              showToast(`${path.name}: now at ${g.next!.title}`)
            }}
          >
            {g.ready ? 'Move up' : `${g.reqs.length - g.met} still open`}
          </Button>
        </Block>
      ) : null}

      <Block title="All steps">
        <ol className="flex flex-col">
          {path.steps.map((s, i) => {
            const state = i < g.current.index ? 'done' : i === g.current.index ? 'now' : 'later'
            const Icon = state === 'done' ? Check : state === 'now' ? CircleDot : Circle
            return (
              <li key={s.id} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <Icon size={20} className={state === 'now' ? 'text-accent' : 'text-text-3'} aria-label={state} />
                  {i < path.steps.length - 1 ? <span className="w-px flex-1 bg-hairline-strong" /> : null}
                </div>
                <div className="pb-5">
                  <p className={['text-body', state === 'now' ? 'font-semibold text-text' : 'text-text-2'].join(' ')}>{s.title}</p>
                  {s.work ? <p className="text-callout text-text-3">{s.work}</p> : null}
                </div>
              </li>
            )
          })}
        </ol>
        {previous ? <Button variant="ghost" onClick={() => setBack(true)}>Go back to {previous.title}</Button> : null}
      </Block>

      {moves.length > 1 ? (
        <Block title="Milestones">
          <List>{moves.map((m) => <Row key={m.id} title={path.steps.find((s) => s.id === m.stepId)?.title ?? 'Removed step'} detail={m.back ? 'Stepped back' : undefined} value={fmtDated(m.date ?? localDate(new Date(m.at)))} />)}</List>
        </Block>
      ) : null}
      {previous ? (
        <Confirm open={back} title={`Go back to ${previous.title}?`} body="Going back is part of training. Weeks at this step are counted again from today; nothing is deleted." action="Go back a step" onClose={() => setBack(false)} onConfirm={() => void movePath(path.id, previous.id, true)} />
      ) : null}
    </Screen>
  )
}

const LINK: Partial<Record<ReqStatus['req']['type'], (r: ReqStatus['req']) => string>> = {
  clearance: () => '/body/clearances',
  test: (r) => (r.type === 'test' ? `/body/test/${r.testId}` : ''),
  step: (r) => (r.type === 'step' ? `/progress/path/${r.pathId}` : ''),
}
function Req({ r, path, step }: { r: ReqStatus; path: Path; step: Step }) {
  const today = useToday()
  const Icon = r.met ? Check : Circle
  const body = (
    <>
      <Icon size={20} className={['mt-0.5 shrink-0', r.met ? 'text-accent' : 'text-text-3'].join(' ')} aria-label={r.met ? 'Met' : 'Open'} />
      <span className="flex-1">
        <span className="block text-callout text-text">{r.label}</span>
        <span className="num block text-callout text-text-3">{r.detail}</span>
      </span>
    </>
  )
  const cls = 'flex min-h-hit-row w-full items-start gap-3 px-4 py-3 text-left'
  const to = LINK[r.req.type]?.(r.req)
  if (r.req.type === 'manual') {
    const id = tickId(path.id, step.id, r.req.id)
    return <li><button type="button" aria-pressed={r.met} className={cls} onClick={() => void (r.met ? remove('tick', id) : put('tick', { id, date: today }))}>{body}</button></li>
  }
  return <li>{to ? <Link to={to} className={cls}>{body}</Link> : <div className={cls}>{body}</div>}</li>
}
