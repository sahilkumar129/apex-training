import { describe, expect, it } from 'vitest'
import { validateNewPassword } from './authCredentials'

describe('validateNewPassword', () => {
  it('rejects empty or short passwords', () => {
    expect(validateNewPassword('', '')).toBe('Enter a password of at least 6 characters.')
    expect(validateNewPassword('12345', '12345')).toBe(
      'Enter a password of at least 6 characters.',
    )
  })

  it('rejects mismatched confirmation', () => {
    expect(validateNewPassword('secret1', 'secret2')).toBe('Passwords do not match.')
  })

  it('accepts matching passwords', () => {
    expect(validateNewPassword('secret1', 'secret1')).toBeNull()
  })
})
