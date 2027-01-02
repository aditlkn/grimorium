import { expect, it } from 'vitest'
import { deal, execute, firstDay, give, has, nominate, player } from './play'

const cursed = () => {
  const game = firstDay(
    deal('dreamer', 'sage', 'oracle', 'artist', 'witch', 'vortox'),
  )
  return give(game, 'dreamer', 'witch_curse', {
    witchId: player(game, 'witch').id,
  })
}
const diesNominating = (game: ReturnType<typeof deal>) =>
  has(nominate(game, 'dreamer', 'sage'), 'dreamer', 'dead')

it('the curse works while the Witch is alive', () => {
  expect(diesNominating(cursed())).toBe(true)
})

it('the curse ends when the Witch is executed', () => {
  expect(diesNominating(execute(cursed(), 'witch'))).toBe(false)
})

it('the curse of a drunk Witch does nothing', () => {
  expect(diesNominating(give(cursed(), 'witch', 'drunk'))).toBe(false)
})

it('the curse ends when three players are left', () => {
  const four = execute(execute(cursed(), 'artist'), 'oracle')
  expect(diesNominating(four)).toBe(true)
  expect(diesNominating(execute(four, 'sage'))).toBe(false)
})
