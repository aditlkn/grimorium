import { expect, it } from 'vitest'
import { resolveVote, startNight } from '../../game'
import {
  didDemonVoteToday,
  didMinionNominateToday,
} from '../../roles/definition/sects-and-violets/helpers'
import { getCurrentState } from '../../types'
import { become, deal, firstDay, nominate, player } from './play'

/** The Witch nominates, the Demon votes, and both change that night. */
const night = () => {
  let game = firstDay(
    deal('flowergirl', 'town_crier', 'artist', 'sage', 'witch', 'vortox'),
  )
  game = nominate(game, 'witch', 'sage')
  game = resolveVote(game, player(game, 'sage').id, 1, [
    player(game, 'vortox').id,
  ])
  return become(startNight(game), {
    vortox: { newRoleId: 'artist' },
    artist: { newRoleId: 'vortox' },
    witch: { newRoleId: 'dreamer' },
  })
}

it('the Flowergirl learns that the Demon voted', () => {
  const game = night()
  const flowergirl = player(game, 'flowergirl')
  expect(didDemonVoteToday(game, flowergirl, getCurrentState(game))).toBe(true)
})

it('the Town Crier learns that a Minion nominated', () => {
  const game = night()
  const crier = player(game, 'town_crier')
  expect(didMinionNominateToday(game, crier, getCurrentState(game))).toBe(true)
})
