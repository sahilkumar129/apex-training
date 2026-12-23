export interface ToastMessage {
  id: number
  text: string
  actionLabel?: string
  onAction?: () => void
}

let nextId = 1
let current: ToastMessage | null = null
const listeners = new Set<() => void>()
let timer: ReturnType<typeof setTimeout> | undefined

function emit() {
  for (const l of listeners) l()
}

export function showToast(
  text: string,
  options: { actionLabel?: string; onAction?: () => void; ms?: number } = {},
) {
  current = { id: nextId++, text, actionLabel: options.actionLabel, onAction: options.onAction }
  emit()
  if (timer) clearTimeout(timer)
  timer = setTimeout(dismissToast, options.ms ?? 5000)
}

export function dismissToast() {
  current = null
  if (timer) clearTimeout(timer)
  emit()
}

export function subscribeToast(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getToast() {
  return current
}
