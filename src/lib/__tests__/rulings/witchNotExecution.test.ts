import { expect, it } from 'vitest'
import { checkEndOfDayWinConditions } from '../../game'
import { getCurrentState } from '../../types'
import { deal, execute, firstDay, give, has, nominate } from './play'

const day = () => firstDay(deal('dreamer', 'sage', 'oracle', 'witch', 'vortox'))
const endOfDay = (game: ReturnType<typeof day>) =>
  checkEndOfDayWinConditions(getCurrentState(game), game)

it('evil wins if the only death today was the Witch’s curse', () => {
  const game = nominate(
    give(day(), 'dreamer', 'witch_curse'),
    'dreamer',
    'sage',
  )
  expect(has(game, 'dreamer', 'dead')).toBe(true)
  expect(endOfDay(game)).toBe('demon')
})

it('a real execution still stops the Vortox', () => {
  expect(endOfDay(execute(day(), 'sage'))).toBeNull()
})
