import { afterEach, describe, expect, it, vi } from 'vitest'
import { tapHaptic } from './feedback'

describe('tapHaptic', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('does nothing where vibration is unsupported', () => {
    vi.stubGlobal('navigator', {})
    expect(() => tapHaptic()).not.toThrow()
  })

  it('does not throw when vibrate throws', () => {
    vi.stubGlobal('navigator', {
      vibrate: () => {
        throw new Error('blocked')
      },
    })
    expect(() => tapHaptic()).not.toThrow()
  })

  it('sends one short pulse', () => {
    const vibrate = vi.fn()
    vi.stubGlobal('navigator', { vibrate })
    tapHaptic()
    expect(vibrate).toHaveBeenCalledWith(12)
  })
})
