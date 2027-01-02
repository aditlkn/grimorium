import { expect, it } from 'vitest'
import {
  castVote,
  closeVote,
  openVote,
  resolveExecution,
  startNomination,
} from '../../engine-v2'
import { isDead, kill, seat } from './table'

const roles = [
  'artist',
  'sage',
  'klutz',
  'dreamer',
  'oracle',
  'witch',
  'vortox',
]

function executeArtist(voters: string[], dead: string[] = []) {
  let state = dead.reduce(kill, seat(roles, 'day'))
  state = startNomination(state, { nominatorId: 'sage', nomineeId: 'artist' })
  const nominationId = state.day.currentNominationId!
  state = openVote(state, nominationId)
  for (const voterId of voters) {
    state = castVote(state, { nominationId, voterId })
  }
  return isDead(resolveExecution(closeVote(state, nominationId)), 'artist')
}

it('one vote out of seven living players is not enough', () => {
  expect(executeArtist(['sage'])).toBe(false)
  expect(executeArtist(['sage', 'klutz', 'witch'])).toBe(false)
})

it('four out of seven is enough', () => {
  expect(executeArtist(['sage', 'klutz', 'witch', 'vortox'])).toBe(true)
})

it('dead players can vote, but don’t raise the number needed', () => {
  expect(executeArtist(['klutz', 'sage', 'witch'], ['klutz', 'dreamer'])).toBe(
    true,
  )
})
