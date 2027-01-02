import { expect, it } from 'vitest'
import { startNight } from '../../game'
import { act, become, deal, firstDay, kill, waiting } from './play'

const night = (...roleIds: string[]) => startNight(firstDay(deal(...roleIds)))

it('a Demon swapped in after the kill does not kill again', () => {
  let game = act(
    night('barber', 'artist', 'sage', 'dreamer', 'vortox'),
    'vortox',
  )
  game = kill(game, 'vortox', 'barber')
  game = become(
    game,
    { artist: { newRoleId: 'vortox' }, vortox: { newRoleId: 'artist' } },
    'barber_swap',
  )
  expect(waiting(game)).toEqual(['dreamer:dreamer'])
})

it('a Snake Charmer made by the Pit-Hag waits for the next night', () => {
  let game = act(night('pit_hag', 'artist', 'sage', 'vortox'), 'pit_hag')
  game = become(game, { artist: { newRoleId: 'snake_charmer' } })
  expect(waiting(game)).toEqual(['vortox:vortox'])
  expect(waiting(startNight(game))).toContain('artist:snake_charmer')
})

it('a character whose turn is still to come acts tonight', () => {
  let game = act(night('pit_hag', 'artist', 'sage', 'vortox'), 'pit_hag')
  game = become(game, { artist: { newRoleId: 'dreamer' } })
  expect(waiting(game)).toEqual(['vortox:vortox', 'artist:dreamer'])
})
