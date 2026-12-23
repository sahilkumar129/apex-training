import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  applySwUpdate,
  canShowUpdatePrompt,
  getNeedRefresh,
  initSwUpdate,
  resetSwUpdateForTests,
  subscribeSwUpdate,
} from './swUpdate'

describe('swUpdate', () => {
  beforeEach(() => {
    resetSwUpdateForTests()
    vi.unstubAllGlobals()
  })

  it('onNeedRefresh never reloads the page', () => {
    const reload = vi.fn()
    vi.stubGlobal('window', { location: { reload } })
    let onNeedRefresh: (() => void) | undefined
    const updateSW = vi.fn().mockResolvedValue(undefined)
    initSwUpdate((options) => {
      onNeedRefresh = options.onNeedRefresh
      return updateSW
    })

    onNeedRefresh?.()

    expect(reload).not.toHaveBeenCalled()
    expect(updateSW).not.toHaveBeenCalled()
    expect(getNeedRefresh()).toBe(true)
  })

  it('notifies subscribers when an update is waiting', () => {
    let onNeedRefresh: (() => void) | undefined
    initSwUpdate((options) => {
      onNeedRefresh = options.onNeedRefresh
      return vi.fn().mockResolvedValue(undefined)
    })
    const listener = vi.fn()
    const off = subscribeSwUpdate(listener)

    onNeedRefresh?.()
    expect(listener).toHaveBeenCalledTimes(1)

    off()
    onNeedRefresh?.()
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('applySwUpdate calls updateSW(true) only when invoked', async () => {
    const updateSW = vi.fn().mockResolvedValue(undefined)
    initSwUpdate(() => updateSW)

    await applySwUpdate()

    expect(updateSW).toHaveBeenCalledWith(true)
  })

  it('hides the prompt while a session is live', () => {
    expect(canShowUpdatePrompt(true, '/today')).toBe(false)
    expect(canShowUpdatePrompt(false, '/today')).toBe(true)
  })

  it('hides the prompt on logging routes', () => {
    expect(canShowUpdatePrompt(false, '/session/s1')).toBe(false)
    expect(canShowUpdatePrompt(false, '/plan/edit')).toBe(false)
    expect(canShowUpdatePrompt(false, '/week')).toBe(true)
  })
})
