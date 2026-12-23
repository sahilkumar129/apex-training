import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AreaIcon } from '../../components/AreaIcon'
import { Swatch } from '../../components/charts'
import { Card } from '../../components/ui/Card'
import { IconButton } from '../../components/ui/IconButton'
import { Block, Hint, List, Row } from '../../components/ui/fields'
import { DAY_LONG, DAY_NAMES, addDays, addMonths, dayIndex, fmtDay, fmtFull, fmtMonth, monthStart } from '../../core/dates'
import { AREA_COLOR, AREAS, fmtMinutes } from '../../core/trends'
import type { IsoDate } from '../../core/types'
import { useLive, useToday } from '../../store/hooks'
import { between, firstDate } from '../../store/records'

export function HistoryView() {
  const today = useToday()
  const [month, setMonth] = useState(monthStart(today))
  const [day, setDay] = useState<IsoDate | null>(null)
  const end = addDays(addMonths(month, 1), -1)
  const sessions = (useLive(() => between('session', month, end), [month, end]) ?? []).filter((s) => s.status !== 'live')
  const first = useLive(async () => (await firstDate('session')) ?? null, [])
  const count = Number(end.slice(8))
  const shown = sessions.filter((s) => !day || s.date === day).toReversed()
  const go = (n: number) => { setMonth(addMonths(month, n)); setDay(null) }
  return (
    <>
      <Card padded={false} className="p-3">
        <div className="flex items-center justify-between">
          <IconButton icon={ChevronLeft} aria-label="Previous month" disabled={!first || month <= monthStart(first)} onClick={() => go(-1)} />
          <h2 className="text-headline font-semibold" aria-live="polite">{fmtMonth(month)}</h2>
          <IconButton icon={ChevronRight} aria-label="Next month" disabled={month >= monthStart(today)} onClick={() => go(1)} />
        </div>
        <div className="mt-1 grid grid-cols-7 text-center">
          {DAY_NAMES.map((d, i) => <span key={d} className="pb-1 text-caption text-text-3" aria-label={DAY_LONG[i]}>{d.slice(0, 2)}</span>)}
          {Array.from({ length: count }, (_, i) => {
            const date = addDays(month, i)
            const list = sessions.filter((s) => s.date === date && s.status === 'done')
            return (
              <button
                key={date}
                type="button"
                aria-pressed={day === date}
                aria-label={`${fmtFull(date)}, ${list.length} sessions`}
                style={i === 0 ? { gridColumnStart: dayIndex(date) + 1 } : undefined}
                onClick={() => setDay(day === date ? null : date)}
                className={['flex min-h-12 flex-col items-center gap-1 rounded-chip pt-2', day === date ? 'bg-surface-3' : ''].join(' ')}
              >
                <span className={['num text-callout', date === today ? 'inline-flex size-6 items-center justify-center rounded-full bg-text font-semibold text-bg' : list.length ? 'text-text' : 'text-text-3'].join(' ')}>{i + 1}</span>
                <span className="flex gap-0.5">{list.slice(0, 3).map((s) => <span key={s.id} className="size-1.5 rounded-full" style={{ background: AREA_COLOR[s.area] }} />)}</span>
              </button>
            )
          })}
        </div>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">{AREAS.map((a) => <li key={a.id} className="inline-flex items-center gap-1.5 text-caption text-text-3"><Swatch color={AREA_COLOR[a.id]} />{a.name}</li>)}</ul>
      </Card>
      <Block title={day ? fmtFull(day) : 'Sessions'}>
        {shown.length ? (
          <List>{shown.map((s) => <Row key={s.id} to={`/session/${s.id}`} lead={<AreaIcon area={s.area} size="sm" quiet={s.status === 'skipped'} />} title={s.title} detail={`${DAY_NAMES[dayIndex(s.date)]} ${fmtDay(s.date)}${s.note ? ` · ${s.note.slice(0, 60)}` : ''}`} value={s.status === 'done' ? fmtMinutes(s.minutes) : 'Skipped'} />)}</List>
        ) : <Hint>No sessions {day ? 'on this day' : 'this month'}. Past sessions can be added in <Link to="/week" className="underline underline-offset-4">Week</Link>.</Hint>}
      </Block>
    </>
  )
}
