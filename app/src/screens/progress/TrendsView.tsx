import { ArrowUpRight, TriangleAlert, TrendingUp } from 'lucide-react'
import { AreaIcon } from '../../components/AreaIcon'
import { HoursChart } from '../../components/charts'
import { Card } from '../../components/ui/Card'
import { Block, Hint, List, Row, Segmented } from '../../components/ui/fields'
import { areaSummary, consistency, highlights, weeklyMinutes, type AreaSummary, type Highlight } from '../../core/progress'
import { AREAS, METRICS, RANGES, buckets } from '../../core/trends'
import { useWorld } from '../../store/hooks'
import { useRange, useTrends } from './useTrends'
import { basisText, exerciseValue, ofDays, perWeek, restText, siteDetail, testValue } from './wording'

export function TrendsView() {
  const w = useWorld()
  const [range, setRange] = useRange()
  const data = useTrends(range)
  if (!data) return <div aria-busy="true" className="h-96" />
  const { trends: t, sessions, checkIns, first, today } = data
  const prev = t.comparable ? t.period.prev : undefined
  const moved = highlights(t)
  const now = consistency(sessions, checkIns, t.period, w, today)
  const before = prev && consistency(sessions, checkIns, prev, w, today)
  const search = data.range === '4w' ? '' : `?range=${data.range}`

  return (
    <>
      <div className="flex flex-col gap-2">
        <Segmented label="Period" value={range} onChange={setRange} options={RANGES} />
        <p className="px-1 text-caption text-text-3">{basisText(data.range, t.comparable)}</p>
      </div>

      <Block title="What changed">
        {moved.length ? <List>{moved.map((h) => <Moved key={`${h.kind}-${idOf(h)}`} h={h} />)}</List> : (
          <Card><p className="text-callout text-text-2">{first ? 'Nothing has clearly moved in this period.' : 'Your first changes will appear here.'}</p><p className="mt-1 text-callout text-text-3">An exercise needs four sessions, a test two results, and a body site two periods with a week of check-ins.</p></Card>
        )}
      </Block>

      <Block title="Body">
        <List>
          {t.sites.map((s) => (
            <Row
              key={s.site.id}
              to={`/body/site/${s.site.id}`}
              title={s.site.name}
              detail={s.now.days ? [s.before ? `Was ${ofDays(s.before)}` : '', `highest ${s.worst ?? '–'}/10`].filter(Boolean).join(' · ').replace(/^h/, 'H') : 'No check-ins in this period'}
              value={s.now.days ? <span className={s.high || s.change === 'slipping' ? 'font-semibold text-warning' : 'text-text'}>{ofDays(s.now)}</span> : undefined}
            />
          ))}
        </List>
        <p className="px-1 text-caption text-text-3">Mornings above each site’s own limit</p>
      </Block>

      <Block title="Training areas">
        <List>
          {AREAS.map((a) => {
            const summary = summaryText(areaSummary(t, a.id))
            const minutes = weeklyMinutes(sessions, t.period, first, a.id)
            const old = prev && weeklyMinutes(sessions, prev, first, a.id)
            return <Row key={a.id} to={`/progress/area/${a.id}${search}`} lead={<AreaIcon area={a.id} />} title={a.name} detail={<>{summary ? <span className="block">{summary}</span> : null}{perWeek(minutes, old)}</>} />
          })}
        </List>
      </Block>

      <Block title="Consistency">
        <Card>
          {now.planned ? (
            <>
              <p className="num flex items-baseline gap-2"><span className="font-numeric text-title-1 font-semibold tracking-title">{now.done}</span><span className="text-callout text-text-2">of {now.planned} planned sessions{before?.planned ? `, was ${before.done} of ${before.planned}` : ''}</span></p>
              <div className="mt-3 flex h-2.5 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
                {([['done', now.done, 'bg-accent'], ['sore', now.sore, 'bg-pain-yellow'], ['missed', now.missed, 'bg-surface-3']] as const).map(([k, n, c]) => n ? <span key={k} className={c} style={{ flex: n }} /> : null)}
              </div>
              <p className="num mt-2.5 text-caption text-text-3">{restText(now) || 'Nothing missed'}</p>
            </>
          ) : <p className="text-callout text-text-3">A planned session counts once its day is over.</p>}
        </Card>
      </Block>

      <Block title="Training time">
        <Card>
          <p className="num mb-3 text-callout text-text-2">{perWeek(weeklyMinutes(sessions, t.period, first), prev && weeklyMinutes(sessions, prev, first))}</p>
          <HoursChart data={buckets(sessions, data.range, today, first)} />
        </Card>
      </Block>
      {t.key.size ? <Hint>Trends follow your main lifts, engine work and path exercises. Star any other exercise on its own page to follow it here.</Hint> : null}
    </>
  )
}

function summaryText(s: AreaSummary): string {
  const parts = [
    s.better ? `${s.better} better` : '',
    s.steady ? `${s.steady} steady` : '',
    s.slipping ? `${s.slipping} slipping` : '',
    s.due ? `${s.due} ${s.due === 1 ? 'test' : 'tests'} due` : '',
  ].filter(Boolean)
  if (parts.length) return parts.join(' · ')
  return s.early ? 'Too early to compare' : ''
}

const idOf = (h: Highlight) => (h.kind === 'site' ? h.trend.site.id : h.kind === 'test' ? h.trend.test.id : h.kind === 'exercise' ? h.trend.exercise.id : `${h.trend.path.id}-${h.trend.step.id}`)

function Moved({ h }: { h: Highlight }) {
  const Icon = !h.good ? TriangleAlert : h.kind === 'step' ? ArrowUpRight : TrendingUp
  const lead = <Icon size={20} className={['shrink-0', h.good ? 'text-accent' : 'text-warning'].join(' ')} aria-label={h.good ? 'Better' : 'Needs attention'} />
  const word = h.good ? 'Better' : 'Slipping'
  switch (h.kind) {
    case 'site':
      return <Row lead={lead} to={`/body/site/${h.trend.site.id}`} title={h.trend.site.name} detail={siteDetail(h.trend)} value={ofDays(h.trend.now)} />
    case 'test':
      return <Row lead={lead} to={`/body/test/${h.trend.test.id}`} title={h.trend.test.name} detail={`${word}${h.trend.test.sides ? ' · weaker side' : ''}`} value={testValue(h.trend)} />
    case 'exercise':
      return <Row lead={lead} to={`/exercise/${h.trend.exercise.id}`} title={h.trend.exercise.name} detail={`${word} · ${METRICS[h.trend.metric].name.toLowerCase()}`} value={exerciseValue(h.trend)} />
    case 'step':
      return <Row lead={lead} to={`/progress/path/${h.trend.path.id}`} title={h.trend.path.name} detail="Step earned" value={h.trend.step.title} />
  }
}
