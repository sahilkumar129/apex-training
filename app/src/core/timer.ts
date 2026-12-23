/** Timers are timestamps, not ticks, so they survive a locked phone or a reload. */
export interface Segment {
  label: string
  sec: number
}
export interface Timer {
  title: string
  segments: Segment[]
  startedAt: number
  /** Set while paused. */
  pausedAt?: number
  /** The entry this timer belongs to; rest timers have none. */
  entryId?: string
}
export interface TimerView {
  index: number
  label: string
  left: number
  total: number
  paused: boolean
  done: boolean
}

export function viewTimer(t: Timer, now: number): TimerView {
  let elapsed = Math.max(0, ((t.pausedAt ?? now) - t.startedAt) / 1000)
  for (let i = 0; i < t.segments.length; i++) {
    const { sec, label } = t.segments[i]
    if (elapsed < sec) return { index: i, label, left: Math.ceil(sec - elapsed), total: sec, paused: t.pausedAt != null, done: false }
    elapsed -= sec
  }
  const last = t.segments.at(-1)
  return { index: t.segments.length, label: last?.label ?? '', left: 0, total: last?.sec ?? 0, paused: false, done: true }
}

export const pauseTimer = (t: Timer, now: number): Timer => (t.pausedAt ? t : { ...t, pausedAt: now })
export const resumeTimer = (t: Timer, now: number): Timer =>
  t.pausedAt ? { ...t, startedAt: t.startedAt + (now - t.pausedAt), pausedAt: undefined } : t
/** Jump to the next segment. */
export function skipSegment(t: Timer, now: number): Timer {
  const v = viewTimer(t, now)
  if (v.done) return t
  return { ...t, startedAt: t.startedAt - v.left * 1000 }
}

/** Work and rest for a timed exercise; no rest after the last round. */
export function rounds(sets: number, workSec: number, restSec = 0): Segment[] {
  const out: Segment[] = []
  for (let i = 1; i <= sets; i++) {
    out.push({ label: sets > 1 ? `Round ${i} of ${sets}` : 'Work', sec: workSec })
    if (restSec && i < sets) out.push({ label: 'Easy', sec: restSec })
  }
  return out
}
export function clock(sec: number): string {
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`
}
