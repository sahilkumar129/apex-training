import { describe, expect, it, vi } from 'vitest'
import { createWakeLock } from './wakeLock'

function makeDoc(state = 'visible') {
  const listeners = new Set<() => void>()
  return {
    visibilityState: state,
    addEventListener: (_t: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_t: string, fn: () => void) => listeners.delete(fn),
    fire() {
      for (const l of listeners) l()
    },
  }
}

describe('wake lock', () => {
  it('acquires on start and releases on stop', async () => {
    const release = vi.fn().mockResolvedValue(undefined)
    const request = vi.fn().mockResolvedValue({ release })
    const lock = createWakeLock({ wakeLock: { request } }, makeDoc())
    lock.start()
    await vi.waitFor(() => expect(lock.held).toBe(true))
    await lock.stop()
    expect(release).toHaveBeenCalled()
    expect(lock.held).toBe(false)
  })

  it('re-acquires when the page becomes visible again', async () => {
    const request = vi.fn().mockResolvedValue({ release: vi.fn().mockResolvedValue(undefined) })
    const doc = makeDoc()
    const lock = createWakeLock({ wakeLock: { request } }, doc)
    lock.start()
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(1))
    doc.visibilityState = 'hidden'
    doc.fire()
    doc.visibilityState = 'visible'
    doc.fire()
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2))
  })

  it('is a no-op where the API is missing', async () => {
    const lock = createWakeLock({}, makeDoc())
    lock.start()
    expect(lock.held).toBe(false)
    await lock.stop()
  })
})
