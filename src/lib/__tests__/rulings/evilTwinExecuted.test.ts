import { expect, it } from 'vitest'
import { deal, execute, firstDay, give, player, winner } from './play'

const twins = () => {
  const game = firstDay(
    deal('evil_twin', 'artist', 'sage', 'oracle', 'dreamer', 'vortox'),
  )
  const [evil, good] = ['evil_twin', 'artist'].map((n) => player(game, n).id)
  return give(
    give(game, 'evil_twin', 'evil_twin_link', {
      counterpartId: good,
      isEvilTwin: true,
    }),
    'artist',
    'evil_twin_link',
    { counterpartId: evil, isEvilTwin: false },
  )
}

it('executing the Evil Twin does not win the game for good', () => {
  expect(winner(execute(twins(), 'evil_twin'))).toBeNull()
})

it('executing the good twin still wins it for evil', () => {
  expect(winner(execute(twins(), 'artist'))).toBe('demon')
})
