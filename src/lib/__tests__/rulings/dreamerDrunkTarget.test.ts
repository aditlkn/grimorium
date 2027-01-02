import { expect, it } from 'vitest'
import { perceive } from '../../pipeline'
import { getCurrentState } from '../../types'
import { deal, firstDay, give, player } from './play'

const seen = (drunk: string, data?: Record<string, unknown>) => {
  const game = give(
    firstDay(deal('dreamer', 'artist', 'witch', 'vortox', 'sage')),
    drunk,
    'drunk',
    data,
  )
  return perceive(
    player(game, drunk),
    player(game, 'dreamer'),
    'role',
    getCurrentState(game),
  )
}

it('the Dreamer sees a drunk Artist as the Artist', () => {
  expect(seen('artist').roleId).toBe('artist')
})

it('a drunk Demon still registers as the Demon', () => {
  expect(seen('vortox').roleTeam).toBe('demon')
})

it('the Drunk is still seen as the Drunk', () => {
  expect(seen('artist', { actualRole: 'drunk' }).roleId).toBe('drunk')
})
