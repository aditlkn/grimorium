import { expect, it } from 'vitest'
import { checkEndOfDayWinConditions, startDay, startNight } from '../../game'
import { getCurrentState, type Game } from '../../types'
import { deal, firstDay, kill } from './play'

const twoDemons = () =>
  firstDay(deal('sage', 'oracle', 'artist', 'pit_hag', 'no_dashii', 'vortox'))
const endOfDay = (game: Game) =>
  checkEndOfDayWinConditions(getCurrentState(game), game)

it('evil does not win without an execution once the Vortox is dead', () => {
  const night = kill(startNight(twoDemons()), 'no_dashii', 'vortox')
  expect(endOfDay(startDay(night))).toBeNull()
})

it('evil still wins while the Vortox lives', () => {
  expect(endOfDay(twoDemons())).toBe('demon')
})
