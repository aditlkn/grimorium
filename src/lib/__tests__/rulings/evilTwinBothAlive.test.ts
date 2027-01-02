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

it('good does not win when the Demon dies with both twins alive', () => {
  expect(winner(execute(twins(), 'vortox'))).toBeNull()
})

it('good wins once the Evil Twin is dead too', () => {
  expect(winner(execute(execute(twins(), 'vortox'), 'evil_twin'))).toBe(
    'townsfolk',
  )
})

it('a drunk Evil Twin does not hold good back', () => {
  expect(winner(execute(give(twins(), 'evil_twin', 'drunk'), 'vortox'))).toBe(
    'townsfolk',
  )
})
