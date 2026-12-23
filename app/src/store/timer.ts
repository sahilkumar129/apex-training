import { useSyncExternalStore } from 'react'
import type { Timer } from '../core/timer'

/** The running timer belongs to this device, so it is not synced. */
const KEY = 'apex.timer'
let timer: Timer | null = read()
const listeners = new Set<() => void>()

function read(): Timer | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null') as Timer | null
  } catch {
    return null
  }
}
export function setTimer(next: Timer | null) {
  timer = next
  try {
    if (next) localStorage.setItem(KEY, JSON.stringify(next))
    else localStorage.removeItem(KEY)
  } catch {
    // Private mode: the timer still runs, it only does not survive a reload.
  }
  listeners.forEach((f) => f())
}
export const getTimer = () => timer
const subscribe = (f: () => void) => {
  listeners.add(f)
  return () => void listeners.delete(f)
}
export const useTimer = () => useSyncExternalStore(subscribe, getTimer)
