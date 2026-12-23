/**
 * Length in ms of a motion token (`--dur-base`, `--dur-fast`, ...).
 * 0 under prefers-reduced-motion (the tokens are zeroed) and where CSS is absent
 * (tests), so exit animations unmount at once instead of waiting on a timer.
 */
export function tokenMs(name: `--dur-${string}`): number {
  if (typeof document === 'undefined') return 0
  const ms = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name))
  return Number.isFinite(ms) ? ms : 0
}
