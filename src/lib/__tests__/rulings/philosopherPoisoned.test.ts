import { expect, it, vi } from 'vitest'
import {
  applyNightAction,
  startDay,
  startNight,
  removeEffectFromPlayer,
} from '../../game'
import { getRole } from '../../roles'
import type { NightActionResult } from '../../roles/types'
import { getCurrentState, type Game } from '../../types'
import { deal, firstDay, give, has, player, waiting } from './play'
import { openScreen } from './screen'

vi.mock('react', async (load) =>
  (await import('./screen')).steppable(await load<object>()),
)

const openTurn = (game: Game) => {
  let result: NightActionResult | undefined
  const screen = openScreen(getRole('philosopher')!.NightAction!, {
    game,
    state: getCurrentState(game),
    player: player(game, 'philosopher'),
    onComplete: (chosen: NightActionResult) => (result = chosen),
  } as never)
  return { ...screen, finish: () => applyNightAction(game, result!) }
}

const night = () =>
  startNight(firstDay(deal('philosopher', 'sage', 'oracle', 'witch', 'vortox')))
const chooseSage = (game: Game) => {
  const turn = openTurn(game)
  turn.pick('sage')
  turn.next()
  return turn.finish()
}

it.each(['poisoned', 'drunk'])('a %s Philosopher gains nothing', (state) => {
  const game = chooseSage(give(night(), 'philosopher', state))
  expect(player(game, 'philosopher').roleId).toBe('philosopher')
  expect(has(game, 'sage', 'drunk')).toBe(false)

  const healthy = removeEffectFromPlayer(
    game,
    player(game, 'philosopher').id,
    state,
  )
  expect(waiting(startNight(startDay(healthy)))).not.toContain(
    'philosopher:philosopher',
  )
})

it('a healthy Philosopher still gains the ability', () => {
  const game = chooseSage(night())
  expect(player(game, 'philosopher').roleId).toBe('sage')
  expect(has(game, 'sage', 'drunk')).toBe(true)
})
