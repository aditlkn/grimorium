import { expect, it } from 'vitest'
import { startNight } from '../../game'
import { deal, firstDay, give, has, kill } from './play'

const night = () =>
  startNight(firstDay(deal('sage', 'dreamer', 'oracle', 'witch', 'vortox')))

it('a poisoned Sage is still woken', () => {
  const game = kill(give(night(), 'sage', 'poisoned'), 'vortox', 'sage')
  expect(has(game, 'sage', 'dead')).toBe(true)
  expect(has(game, 'sage', 'sage_pending')).toBe(true)
})
