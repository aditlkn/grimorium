import { expect, it } from 'vitest'
import {
  applyRoleAbility,
  castVote,
  closeVote,
  openVote,
  setEnginePhase,
  startNomination,
  type EngineState,
} from '../../engine-v2'
import { poison, seat } from './table'

const night = seat(['butler', 'sage', 'artist', 'klutz', 'witch', 'vortox'])
const serveSage = (state: EngineState) =>
  applyRoleAbility(state, 'butler', {
    kind: 'choose_master',
    targetPlayerId: 'sage',
  })

function countVotes(state: EngineState, voters: string[]) {
  let day = startNomination(setEnginePhase(state, 'day'), {
    nominatorId: 'artist',
    nomineeId: 'klutz',
  })
  const nominationId = day.day.currentNominationId!
  day = openVote(day, nominationId)
  for (const voterId of voters) day = castVote(day, { nominationId, voterId })
  return closeVote(day, nominationId).day.nominations[0].votes
}

it('the Butler’s vote doesn’t count without their master', () => {
  expect(countVotes(serveSage(night), ['butler', 'artist'])).toEqual(['artist'])
})

it('it counts with their master, whoever votes first', () => {
  expect(countVotes(serveSage(night), ['butler', 'sage'])).toEqual([
    'butler',
    'sage',
  ])
})

it('a poisoned Butler votes freely', () => {
  const poisoned = poison(serveSage(night), 'butler')
  expect(countVotes(poisoned, ['butler'])).toEqual(['butler'])
})

it('the choice only lasts one day', () => {
  const nextNight = setEnginePhase(
    setEnginePhase(serveSage(night), 'day'),
    'other_night',
  )
  expect(countVotes(nextNight, ['butler'])).toEqual(['butler'])
})
