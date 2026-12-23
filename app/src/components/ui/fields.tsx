import { ChevronRight, Minus, Plus } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { light } from '../../core/body'
import type { Limits } from '../../core/types'
import { Button } from './Button'
import { Sheet } from '../Sheet'

const FIELD = 'w-full rounded-control border border-control bg-bg px-3 py-2.5 text-body text-text placeholder:text-text-3'

export function Block({ title, action, children }: { title?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      {title ? (
        <div className="flex min-h-6 items-center justify-between gap-2">
          <h2 className="text-headline font-semibold text-text">{title}</h2>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  )
}

export const Hint = ({ children }: { children: ReactNode }) => <p className="text-callout text-text-3">{children}</p>

/** A list of rows in one card. */
export const List = ({ children }: { children: ReactNode }) => (
  <ul className="divide-y divide-hairline overflow-hidden rounded-card bg-surface">{children}</ul>
)
interface RowProps {
  title: ReactNode
  detail?: ReactNode
  value?: ReactNode
  lead?: ReactNode
  to?: string
  onClick?: () => void
}
export function Row({ title, detail, value, lead, to, onClick }: RowProps) {
  const body = (
    <>
      {lead}
      <span className="min-w-0 flex-1">
        <span className="block text-body text-text">{title}</span>
        {detail ? <span className="mt-0.5 block text-caption text-text-3">{detail}</span> : null}
      </span>
      {value != null ? <span className="num shrink-0 text-right text-callout text-text-2">{value}</span> : null}
      {to || onClick ? <ChevronRight size={18} className="shrink-0 text-text-3" aria-hidden="true" /> : null}
    </>
  )
  const cls = 'flex min-h-hit-row w-full items-center gap-3 px-4 py-2.5 text-left'
  return <li>{to ? <Link to={to} className={cls}>{body}</Link> : onClick ? <button type="button" onClick={onClick} className={cls}>{body}</button> : <div className={cls}>{body}</div>}</li>
}

export function Segmented<T extends string>({ label, options, value, onChange }: { label: string; options: { id: T; name: string }[]; value: T | undefined; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-control bg-surface p-1">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={['min-h-hit-min flex-1 rounded-chip px-1.5 text-callout font-medium transition-colors', value === o.id ? 'bg-surface-3 text-text' : 'text-text-3'].join(' ')}
        >
          {o.name}
        </button>
      ))}
    </div>
  )
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      aria-pressed={value}
      onClick={() => onChange(!value)}
      className={['min-h-hit-min rounded-full border px-4 text-callout', value ? 'border-accent bg-accent-tint text-text' : 'border-transparent bg-surface-3 text-text-2'].join(' ')}
    >
      {label}
    </button>
  )
}

interface StepperProps {
  label: string
  value: number
  onChange: (v: number) => void
  step?: number
  min?: number
  max?: number
  unit?: string
}
export function Stepper({ label, value, onChange, step = 1, min = 0, max = 9999, unit }: StepperProps) {
  const [text, setText] = useState<string | null>(null)
  const set = (v: number) => onChange(Math.min(max, Math.max(min, Math.round(v * 100) / 100)))
  const btn = 'inline-flex size-hit-min shrink-0 items-center justify-center rounded-full bg-surface-3 text-text disabled:bg-surface-2 disabled:text-text-disabled'
  return (
    <div className="flex min-h-hit-comfort items-center justify-between gap-3">
      <span className="text-callout text-text-2">{label}</span>
      <div className="flex items-center gap-1.5">
        <button type="button" className={btn} aria-label={`Less: ${label}`} disabled={value <= min} onClick={() => set(value - step)}>
          <Minus size={18} aria-hidden="true" />
        </button>
        <label className="flex min-w-20 items-baseline justify-center gap-1">
          <input
            aria-label={label}
            inputMode="decimal"
            className="num w-14 rounded-chip bg-transparent py-2 text-center font-numeric text-title-2 font-semibold text-text"
            value={text ?? String(value)}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => setText(e.target.value)}
            onBlur={() => {
              const n = Number((text ?? '').replace(',', '.'))
              if (text?.trim() && Number.isFinite(n)) set(n)
              setText(null)
            }}
          />
          {unit ? <span className="text-caption text-text-3">{unit}</span> : null}
        </label>
        <button type="button" className={btn} aria-label={`More: ${label}`} disabled={value >= max} onClick={() => set(value + step)}>
          <Plus size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

export function Field({ label, value, onChange, multiline, type = 'text', placeholder }: { label: string; value: string; onChange: (v: string) => void; multiline?: boolean; type?: 'text' | 'date' | 'search' | 'decimal'; placeholder?: string }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-callout text-text-2">{label}</label>
      {multiline ? (
        <textarea id={id} rows={3} className={FIELD} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input id={id} type={type === 'decimal' ? 'text' : type} inputMode={type === 'decimal' ? 'decimal' : undefined} className={FIELD} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  )
}
export function Select<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: { id: T; name: string }[] }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-callout text-text-2">{label}</label>
      <select id={id} className={`${FIELD} min-h-hit-min`} value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
      </select>
    </div>
  )
}

const LIGHT = { green: 'bg-pain-green', yellow: 'bg-pain-yellow', red: 'bg-pain-red' }
const LIGHT_WORD = { green: 'green', yellow: 'yellow', red: 'red' }
/** Pain from 0 to 10 in one tap. */
export function ScoreRow({ label, value, onChange, limits }: { label: string; value: number | undefined; onChange: (v: number) => void; limits: Pick<Limits, 'greenMax' | 'redFrom'> }) {
  return (
    <div role="radiogroup" aria-label={`${label}, pain from 0 to 10`}>
      <div className="mb-1.5 flex justify-between text-callout">
        <span className="text-text">{label}</span>
        <span className="num text-text-3">{value == null ? '–' : `${value}/10`}</span>
      </div>
      <div className="grid grid-cols-11 gap-1">
        {Array.from({ length: 11 }, (_, n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            onClick={() => onChange(n)}
            className={['num min-h-hit-min rounded-chip text-callout', value === n ? `${LIGHT[light(n, limits)]} font-semibold text-on-accent` : 'bg-surface-3 text-text-2'].join(' ')}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  )
}
export function ScoreRow10({ label, value, onChange }: { label: string; value: number | undefined; onChange: (v: number) => void }) {
  return (
    <div role="radiogroup" aria-label={label}>
      <p className="mb-1.5 text-callout text-text-2">{label}</p>
      <div className="grid grid-cols-10 gap-1">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <button key={n} type="button" role="radio" aria-checked={value === n} onClick={() => onChange(n)} className={['num min-h-hit-min rounded-chip text-callout', value === n ? 'bg-accent font-semibold text-on-accent' : 'bg-surface-3 text-text-2'].join(' ')}>
            {n}
          </button>
        ))}
      </div>
    </div>
  )
}
/** A score with its light; the number carries the meaning, not only the colour. */
export function Score({ value, limits }: { value: number | undefined; limits: Pick<Limits, 'greenMax' | 'redFrom'> }) {
  if (value == null) return <span className="text-text-3">–</span>
  const l = light(value, limits)
  return (
    <span className="num inline-flex items-center gap-1.5 text-text">
      <span className={`size-2.5 rounded-full ${LIGHT[l]}`} role="img" aria-label={LIGHT_WORD[l]} />
      {value}/10
    </span>
  )
}

export function Confirm({ open, title, body, action, onConfirm, onClose }: { open: boolean; title: string; body: string; action: string; onConfirm: () => void; onClose: () => void }) {
  return (
    <Sheet open={open} title={title} onClose={onClose}>
      <p className="text-body text-text-2">{body}</p>
      <div className="mt-5 flex flex-col gap-2">
        <Button variant="danger" onClick={() => { onConfirm(); onClose() }}>{action}</Button>
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
      </div>
    </Sheet>
  )
}
export const linkClass = 'inline-flex min-h-hit-min items-center text-callout text-text-2 underline underline-offset-4'
