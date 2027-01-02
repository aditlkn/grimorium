import { expect, it } from 'vitest'
import { deal, firstDay, give, has, nominate } from './play'

const day = () =>
  firstDay(deal('sweetheart', 'sage', 'oracle', 'witch', 'vortox'))

it('a cursed Sweetheart who nominates makes someone drunk', () => {
  const game = give(day(), 'sweetheart', 'witch_curse')
  expect(
    has(
      nominate(game, 'sweetheart', 'sage'),
      'sweetheart',
      'sweetheart_pending',
    ),
  ).toBe(true)
})

it('nominating without a curse does nothing', () => {
  expect(
    has(
      nominate(day(), 'sweetheart', 'sage'),
      'sweetheart',
      'sweetheart_pending',
    ),
  ).toBe(false)
})
