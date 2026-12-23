import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { light } from '../core/body'
import { addDays, daysBetween, fmtDated, fmtDay } from '../core/dates'
import type { IsoDate, Limits } from '../core/types'
import { AREAS, AREA_COLOR, fmtMinutes, type Bucket } from '../core/trends'

export const Swatch = ({ color }: { color: string }) => <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: color }} />

function useWidth() {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(326)
  useEffect(() => {
    if (!ref.current) return
    const o = new ResizeObserver(([e]) => setWidth(Math.max(200, e.contentRect.width)))
    o.observe(ref.current)
    return () => o.disconnect()
  }, [])
  return [ref, width] as const
}

/** Round axis limits and about four grid lines. */
function ticks(min: number, max: number): number[] {
  const span = max - min || 1
  const raw = span / 4
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw)!
  const out: number[] = []
  for (let v = Math.floor(min / step) * step; ; v += step) {
    out.push(Math.round(v * 1000) / 1000)
    if (v >= max - 1e-9) return out
  }
}
const AXIS = { fill: 'var(--text-3)', fontSize: 12 }

function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <details className="no-print mt-1">
      <summary className="flex min-h-hit-min cursor-pointer items-center text-caption text-text-3">Show as table</summary>
      <table className="num w-full text-left text-caption text-text-2">
        <thead><tr>{head.map((h) => <th key={h} className="py-1 pr-2 font-medium text-text-3">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-t border-hairline">{r.map((c, j) => <td key={j} className="py-1.5 pr-2">{c}</td>)}</tr>)}</tbody>
      </table>
    </details>
  )
}

export interface Series {
  name: string
  color: string
  points: { date: IsoDate; value: number }[]
}
interface LineProps {
  label: string
  series: Series[]
  from: IsoDate
  to: IsoDate
  unit?: string
  yMin?: number
  yMax?: number
  /** A dashed line with its meaning, such as a limit. */
  mark?: { value: number; label: string }
  height?: number
}
export function LineChart({ label, series, from, to, unit = '', yMin, yMax, mark, height = 180 }: LineProps) {
  const [ref, width] = useWidth()
  const [picked, setPicked] = useState<IsoDate | null>(null)
  const drawn = series.filter((s) => s.points.length)
  const all = drawn.flatMap((s) => s.points)
  if (!all.length) return <p className="rounded-card border border-dashed border-hairline px-4 py-8 text-center text-callout text-text-3">Nothing recorded in this period yet.</p>

  const values = all.map((p) => p.value)
  const lo = yMin ?? Math.min(...values, mark?.value ?? Infinity)
  const hi = yMax ?? Math.max(...values, mark?.value ?? -Infinity)
  const grid = ticks(lo, hi === lo ? lo + 1 : hi)
  const [y0, y1] = [grid[0], grid.at(-1)!]
  const pad = { l: 34, r: 12, t: 10, b: 22 }
  const span = Math.max(1, daysBetween(from, to))
  const x = (d: IsoDate) => pad.l + (Math.min(span, Math.max(0, daysBetween(from, d))) / span) * (width - pad.l - pad.r)
  const y = (v: number) => pad.t + (1 - (v - y0) / (y1 - y0)) * (height - pad.t - pad.b)
  const dates = [...new Set(all.map((p) => p.date))].sort()
  const shown = picked && dates.includes(picked) ? picked : dates.at(-1)!
  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left
    setPicked(dates.reduce((a, b) => (Math.abs(x(b) - px) < Math.abs(x(a) - px) ? b : a)))
  }
  const dots = all.length <= 14
  return (
    <figure aria-label={label}>
      <figcaption className="mb-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-caption text-text-2" aria-live="polite">
        <span>{fmtDated(shown)}</span>
        {drawn.map((s) => {
          const p = s.points.find((q) => q.date === shown)
          return (
            <span key={s.name} className="num inline-flex items-center gap-1.5">
              {drawn.length > 1 ? <Swatch color={s.color} /> : null}
              {drawn.length > 1 ? `${s.name} ` : ''}
              <strong className="font-semibold text-text">{p ? `${p.value}${unit === '°' ? '' : ' '}${unit}` : '–'}</strong>
            </span>
          )
        })}
      </figcaption>
      <div ref={ref}>
        <svg width={width} height={height} role="img" aria-label={label} className="block touch-pan-y" onPointerDown={pick} onPointerMove={pick}>
          {grid.map((v) => (
            <g key={v}>
              <line x1={pad.l} x2={width - pad.r} y1={y(v)} y2={y(v)} stroke="var(--chart-grid)" />
              <text x={pad.l - 6} y={y(v) + 4} textAnchor="end" {...AXIS}>{v}</text>
            </g>
          ))}
          <text x={pad.l} y={height - 5} {...AXIS}>{fmtDay(from)}</text>
          <text x={width - pad.r} y={height - 5} textAnchor="end" {...AXIS}>{fmtDay(to)}</text>
          {mark && mark.value >= y0 && mark.value <= y1 ? (
            <g>
              <line x1={pad.l} x2={width - pad.r} y1={y(mark.value)} y2={y(mark.value)} stroke="var(--chart-ref)" strokeDasharray="4 4" />
              <text x={width - pad.r} y={y(mark.value) - 5} textAnchor="end" {...AXIS}>{mark.label}</text>
            </g>
          ) : null}
          <line x1={x(shown)} x2={x(shown)} y1={pad.t} y2={height - pad.b} stroke="var(--hairline-strong)" />
          {drawn.map((s) => (
            <g key={s.name}>
              {drawn.length === 1 && y0 === 0 && s.points.length > 1 ? (
                <polygon fill={s.color} fillOpacity={0.14} points={[`${x(s.points[0].date)},${y(0)}`, ...s.points.map((p) => `${x(p.date)},${y(p.value)}`), `${x(s.points.at(-1)!.date)},${y(0)}`].join(' ')} />
              ) : null}
              <polyline fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" points={s.points.map((p) => `${x(p.date)},${y(p.value)}`).join(' ')} />
              {s.points.map((p) =>
                dots || p.date === shown ? <circle key={p.date} cx={x(p.date)} cy={y(p.value)} r={p.date === shown ? 5 : 4} fill={s.color} stroke="var(--surface)" strokeWidth={2} /> : null,
              )}
            </g>
          ))}
        </svg>
      </div>
      <Table head={['Date', ...drawn.map((s) => s.name)]} rows={dates.toReversed().map((d) => [fmtDated(d), ...drawn.map((s) => s.points.find((p) => p.date === d)?.value ?? '–')])} />
    </figure>
  )
}

/** The shape of a series, without axes. The numbers beside it carry the values. */
export function Spark({ points, from, to, color, label }: { points: Series['points']; from: IsoDate; to: IsoDate; color: string; label: string }) {
  const [ref, width] = useWidth()
  const height = 48
  const pad = 6
  const values = points.map((p) => p.value)
  const [lo, hi] = [Math.min(...values), Math.max(...values)]
  const span = Math.max(1, daysBetween(from, to))
  const x = (d: IsoDate) => pad + (daysBetween(from, d) / span) * (width - 2 * pad)
  const y = (v: number) => (hi === lo ? height / 2 : pad + (1 - (v - lo) / (hi - lo)) * (height - 2 * pad))
  const last = points.at(-1)!
  return (
    <div ref={ref}>
      <svg width={width} height={height} role="img" aria-label={label} className="block">
        <polyline fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" points={points.map((p) => `${x(p.date)},${y(p.value)}`).join(' ')} />
        <circle cx={x(last.date)} cy={y(last.value)} r={4} fill={color} stroke="var(--surface)" strokeWidth={2} />
      </svg>
    </div>
  )
}

/** Training time per week, month or year, split by area. */
export function HoursChart({ data }: { data: Bucket[] }) {
  const [ref, width] = useWidth()
  const [picked, setPicked] = useState<number | null>(null)
  const height = 190
  const pad = { l: 34, r: 4, t: 10, b: 22 }
  const max = Math.max(...data.map((b) => b.total)) / 60
  if (!max) return <p className="rounded-card border border-dashed border-hairline px-4 py-8 text-center text-callout text-text-3">Finished sessions will build this chart.</p>
  const grid = ticks(0, max)
  const top = grid.at(-1)!
  const y = (h: number) => pad.t + (1 - h / top) * (height - pad.t - pad.b)
  const slot = (width - pad.l - pad.r) / data.length
  const bar = Math.min(24, slot - 4)
  const i = picked != null && picked < data.length ? picked : data.length - 1
  const every = Math.ceil(data.length / Math.floor((width - pad.l) / 48))
  const areas = AREAS.filter((a) => data.some((b) => b.minutes[a.id]))
  return (
    <figure aria-label="Training time by area">
      <figcaption className="mb-2" aria-live="polite">
        <p className="text-callout text-text">{data[i].title}: <strong className="num font-semibold">{fmtMinutes(data[i].total)}</strong></p>
        <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
          {areas.map((a) => (
            <li key={a.id} className="num inline-flex items-center gap-1.5 text-caption text-text-2">
              <Swatch color={AREA_COLOR[a.id]} />
              {a.name} {fmtMinutes(data[i].minutes[a.id])}
            </li>
          ))}
        </ul>
      </figcaption>
      <div ref={ref}>
        <svg width={width} height={height} role="img" aria-label="Training time by area" className="block touch-pan-y">
          {grid.map((v) => (
            <g key={v}>
              <line x1={pad.l} x2={width - pad.r} y1={y(v)} y2={y(v)} stroke="var(--chart-grid)" />
              <text x={pad.l - 6} y={y(v) + 4} textAnchor="end" {...AXIS}>{v} h</text>
            </g>
          ))}
          {data.map((b, n) => {
            const cx = pad.l + slot * (n + 0.5)
            let base = 0
            const parts = areas.filter((a) => b.minutes[a.id])
            return (
              <g key={b.start} onPointerDown={() => setPicked(n)} onPointerEnter={() => setPicked(n)}>
                <rect x={pad.l + slot * n} y={pad.t} width={slot} height={height - pad.t} fill={n === i ? 'var(--surface-2)' : 'transparent'} />
                {parts.map((a, k) => {
                  const h = b.minutes[a.id] / 60
                  const yTop = y(base + h)
                  const full = y(base) - yTop
                  base += h
                  const last = k === parts.length - 1
                  const hh = Math.max(1, full - (last ? 0 : 2))
                  const yy = last ? yTop : yTop + 2
                  const r = last ? Math.min(4, hh) : 0
                  return <path key={a.id} fill={AREA_COLOR[a.id]} d={`M${cx - bar / 2},${yy + hh} v${-(hh - r)} q0,${-r} ${r},${-r} h${bar - 2 * r} q${r},0 ${r},${r} v${hh - r} z`} />
                })}
                {(data.length - 1 - n) % every === 0 ? <text x={cx} y={height - 5} textAnchor="middle" {...AXIS}>{b.label}</text> : null}
              </g>
            )
          })}
        </svg>
      </div>
      <Table head={['Start', ...areas.map((a) => a.name), 'Total']} rows={data.toReversed().map((b) => [b.label, ...areas.map((a) => fmtMinutes(b.minutes[a.id])), fmtMinutes(b.total)])} />
    </figure>
  )
}

const PAIN_FILL = { green: 'var(--control-border)', yellow: 'var(--pain-yellow)', red: 'var(--pain-red)' }
/** One bar per morning. Colour appears only above the green limit; a gap is a morning without a score. */
export function PainStrip({ points, from, to, limits }: { points: { date: IsoDate; value: number }[]; from: IsoDate; to: IsoDate; limits: Pick<Limits, 'greenMax' | 'redFrom'> }) {
  const h = 22
  const days = daysBetween(from, to) + 1
  const by = new Map(points.map((p) => [p.date, p.value]))
  return (
    <span className="flex items-end gap-[3px]" style={{ height: h }} aria-hidden="true">
      {Array.from({ length: days }, (_, i) => {
        const v = by.get(addDays(from, i))
        return <span key={i} className="flex-1 rounded-[2px]" style={v == null ? { height: 3 } : { height: 3 + (Math.min(v, 10) / 10) * (h - 3), background: PAIN_FILL[light(v, limits)] }} />
      })}
    </span>
  )
}
