import type { ReactNode } from 'react'
import { Screen } from '../../components/ScreenHeader'
import { Button } from '../../components/ui/Button'
import { activeSites, mornings, responses, triggers } from '../../core/body'
import { latestAnswer } from '../../core/clearance'
import { addDays, fmtDated, fmtDay } from '../../core/dates'
import { position, resultsFor, resultText } from '../../core/gates'
import { AREAS, fmtMinutes } from '../../core/trends'
import { useToday, useWorld } from '../../store/hooks'

const DAYS = 28
function Table({ title, head, rows }: { title: string; head: string[]; rows: ReactNode[][] }) {
  if (!rows.length) return null
  return (
    <section>
      <h2 className="mb-1 text-headline font-semibold">{title}</h2>
      <table className="num w-full text-left text-callout">
        <thead><tr>{head.map((h) => <th key={h} className="border-b border-hairline py-1.5 pr-2 align-bottom text-caption font-medium text-text-3">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className="border-b border-hairline py-1.5 pr-2 align-top text-text-2">{c}</td>)}</tr>)}</tbody>
      </table>
    </section>
  )
}

/** One page for an appointment: facts only, no interpretation. */
export default function ReportScreen() {
  const w = useWorld()
  const today = useToday()
  const from = addDays(today, -(DAYS - 1))
  const sessions = w.sessions.filter((s) => s.status === 'done' && s.date >= from)
  const phase = w.paths.find((p) => p.id === 'phase')
  const clearances = [...w.clearances.values()]
  return (
    <Screen title="Physio report" subtitle={`${fmtDated(from)} to ${fmtDated(today)}`} backTo="/body" backLabel="Body" right={<Button size="min" variant="ghost" onClick={() => window.print()}>Print</Button>}>
      <p className="text-callout text-text-2">
        {phase ? `${position(phase, w.moves).step.title}. ` : ''}{w.plan.program ? `${w.plan.program.name}, week ${w.programWeek} of ${w.plan.program.weeks}. ` : ''}
        {sessions.length} sessions, {fmtMinutes(sessions.reduce((n, s) => n + s.minutes, 0))}: {AREAS.map((a) => [a.name.toLowerCase(), sessions.filter((s) => s.area === a.id).length] as const).filter(([, n]) => n).map(([a, n]) => `${a} ${n}`).join(', ') || 'none logged'}.
      </p>
      <Table
        title="Pain, 0 to 10"
        head={['Site', 'Mornings scored', 'Highest morning', 'Highest in training', 'Worse next morning']}
        rows={activeSites(w.sites).map((s) => {
          const m = mornings([s.id], DAYS, today, w.checkIns, w.limits)
          const peaks = sessions.map((x) => x.peak[s.id]).filter((v): v is number => v != null)
          const after = responses(s.id, sessions, w.checkIns, w.exercises).filter((r) => r.rise != null)
          return [s.name, `${m.recorded} of ${DAYS}`, m.worst ?? '–', peaks.length ? Math.max(...peaks) : '–', after.length ? `${after.filter((r) => r.rise! > 0).length} of ${after.length} sessions` : '–']
        })}
      />
      <Table
        title="Exercises with pain"
        head={['Site', 'Exercise', 'Times', 'Highest']}
        rows={activeSites(w.sites).flatMap((s) => triggers(s.id, sessions).map((t) => [s.name, w.exercises.get(t.exerciseId)?.name ?? t.exerciseId, t.times, `${t.worst}/10`]))}
      />
      <Table
        title="Tests"
        head={['Test', 'First', 'Latest']}
        rows={w.tests.flatMap((t) => {
          const all = resultsFor(t.id, w.results)
          const [a, b] = [all[0], all.at(-1)]
          return a && b ? [[t.name, `${resultText(a, t)} (${fmtDay(a.date)})`, a === b ? '–' : `${resultText(b, t)} (${fmtDay(b.date)})`]] : []
        })}
      />
      <Table title="Questions: may these start or continue?" head={['Activity', 'Planned amount', 'Yes, no, or with changes']} rows={clearances.filter((c) => latestAnswer(c).status === 'waiting').map((c) => [c.name, c.dose, ''])} />
      <Table title="Answers so far" head={['Activity', 'Answer', 'Date']} rows={clearances.filter((c) => latestAnswer(c).status !== 'waiting').map((c) => { const a = latestAnswer(c); return [c.name, [a.status === 'not-yet' ? 'Not yet' : a.status === 'modified' ? 'With changes' : 'Approved', a.conditions].filter(Boolean).join(': '), fmtDated(a.date)] })} />
    </Screen>
  )
}
