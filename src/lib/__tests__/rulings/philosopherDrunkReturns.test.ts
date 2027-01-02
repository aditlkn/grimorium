import { expect, it } from 'vitest'
import { addEffectToPlayer, removeEffectFromPlayer } from '../../game'
import { become, deal, firstDay, give, has, player } from './play'

const philosopherArtist = () => {
  const day = firstDay(deal('philosopher', 'artist', 'sage', 'witch', 'vortox'))
  const id = player(day, 'philosopher').id
  return addEffectToPlayer(
    become(day, { philosopher: { newRoleId: 'artist' } }),
    player(day, 'artist').id,
    'drunk',
    { source: 'philosopher', philosopherId: id },
  )
}

it('the Artist is sober while the Philosopher is poisoned, then drunk again', () => {
  const game = philosopherArtist()
  expect(has(game, 'artist', 'drunk')).toBe(true)

  const poisoned = give(game, 'philosopher', 'poisoned')
  expect(has(poisoned, 'artist', 'drunk')).toBe(false)

  const recovered = removeEffectFromPlayer(
    poisoned,
    player(game, 'philosopher').id,
    'poisoned',
  )
  expect(has(recovered, 'artist', 'drunk')).toBe(true)
})
