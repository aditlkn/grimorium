import { expect, it } from 'vitest'
import { startNight } from '../../game'
import { act, become, deal, waiting } from './play'

const swap = (game: ReturnType<typeof deal>) =>
  become(
    game,
    {
      snake_charmer: { newRoleId: 'vortox', newAlignment: 'evil' },
      vortox: { newRoleId: 'snake_charmer', newAlignment: 'good' },
    },
    'snake_charmer_swap',
  )
const firstNight = () =>
  startNight(
    deal(
      'snake_charmer',
      'sage',
      'oracle',
      'artist',
      'dreamer',
      'witch',
      'vortox',
    ),
  )

it('a Snake Charmer who becomes the Demon is not shown the bluffs', () => {
  let game = act(firstNight(), 'witch', 'minion_info')
  game = act(game, 'vortox', 'demon_info')
  expect(waiting(swap(game))).not.toContain('snake_charmer:demon_info')
})

it('a player who is the Demon before that information still gets it', () => {
  expect(waiting(swap(firstNight()))).toContain('snake_charmer:demon_info')
})
