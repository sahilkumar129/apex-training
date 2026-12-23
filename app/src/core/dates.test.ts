import { describe, expect, it } from 'vitest'
import { addDays, addMonths, dayIndex, daysBetween, localDate, relativeDay, weekStart } from './dates'

describe('local dates', () => {
  it('uses the local day, not the UTC day, early in the morning', () => {
    // 05:00 in India on the 10th is 23:30 UTC on the 9th.
    const early = new Date('2026-03-09T23:30:00.000Z')
    expect(early.toISOString().slice(0, 10)).toBe('2026-03-09')
    expect(localDate(early)).toBe('2026-03-10')
  })
  it('crosses months, years and leap days', () => {
    expect(addDays('2027-12-31', 1)).toBe('2028-01-01')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2)
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-01')
  })
  it('starts weeks on Monday', () => {
    expect(dayIndex('2026-01-05')).toBe(0)
    expect(weekStart('2026-01-11')).toBe('2026-01-05')
    expect(relativeDay('2026-01-04', '2026-01-05')).toBe('yesterday')
  })
})
