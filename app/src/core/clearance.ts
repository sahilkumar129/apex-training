import type { Clearance, ClearanceAnswer, ClearanceStatus } from './types'

const WAITING: ClearanceAnswer = { status: 'waiting', date: '' }
export const latestAnswer = (c: Clearance): ClearanceAnswer => c.answers.at(-1) ?? WAITING

/** May this activity be trained today? */
export function isCleared(c: Clearance | undefined): boolean {
  if (!c) return false
  const { status } = latestAnswer(c)
  if (status === 'approved' || status === 'modified') return true
  return status === 'waiting' && c.ongoing
}

export const CLEARANCE_LABEL: Record<ClearanceStatus, string> = {
  waiting: 'Waiting for an answer',
  approved: 'Approved',
  modified: 'Approved with changes',
  'not-yet': 'Not yet',
}
