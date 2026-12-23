import { afterEach, describe, expect, it, vi } from 'vitest'
import { dismissToast, getToast, showToast, subscribeToast } from './toast'

describe('toast', () => {
  afterEach(() => {
    dismissToast()
    vi.useRealTimers()
  })

  it('shows, notifies, runs the action and auto-dismisses', () => {
    vi.useFakeTimers()
    const listener = vi.fn()
    const off = subscribeToast(listener)
    const undo = vi.fn()
    showToast('Set 1 reopened', { actionLabel: 'Undo', onAction: undo })
    expect(getToast()?.text).toBe('Set 1 reopened')
    getToast()?.onAction?.()
    expect(undo).toHaveBeenCalled()
    vi.advanceTimersByTime(5001)
    expect(getToast()).toBeNull()
    expect(listener).toHaveBeenCalled()
    off()
  })
})
