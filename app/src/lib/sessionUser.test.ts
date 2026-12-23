// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { offlineFallbackUser } from './sessionUser'

describe('offlineFallbackUser', () => {
  const online = (value: boolean) => vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(value)
  const store = () => localStorage.setItem('sb-abc-auth-token', JSON.stringify({ user: { id: 'u1' } }))
  afterEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('keeps the stored user signed in while offline', () => {
    online(false)
    store()
    expect(offlineFallbackUser()?.id).toBe('u1')
  })
  it('has no user when nothing is stored', () => {
    online(false)
    expect(offlineFallbackUser()).toBeNull()
  })
  it('does not bypass sign-in while online', () => {
    online(true)
    store()
    expect(offlineFallbackUser()).toBeNull()
  })
})
