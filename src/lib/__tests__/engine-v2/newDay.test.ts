import { expect, it } from 'vitest'
import {
  castVote,
  closeVote,
  openVote,
  resolveExecution,
  setEnginePhase,
  startNomination,
} from '../../engine-v2'
import { proposedWinners, seat } from './table'

it('yesterday’s nominee is not on the block today', () => {
  const day1 = startNomination(
    setEnginePhase(
      seat(['artist', 'sage', 'oracle', 'dreamer', 'witch', 'vortox']),
      'day',
    ),
    { nominatorId: 'sage', nomineeId: 'artist' },
  )
  const nominationId = day1.day.nominations[0].id
  const voted = closeVote(
    ['sage', 'oracle', 'witch'].reduce(
      (state, voterId) => castVote(state, { nominationId, voterId }),
      openVote(day1, nominationId),
    ),
    nominationId,
  )
  const day1Over = resolveExecution(voted)
  expect(day1Over.day.execution.executedPlayerId).toBe('artist')

  const day2 = setEnginePhase(setEnginePhase(day1Over, 'other_night'), 'day')
  expect(day2.day.nominations).toEqual([])

  const day2Over = resolveExecution(day2)
  expect(day2Over.day.execution.executedPlayerId).toBe(null)
  expect(proposedWinners(day2Over)).toEqual(['demon'])
})
