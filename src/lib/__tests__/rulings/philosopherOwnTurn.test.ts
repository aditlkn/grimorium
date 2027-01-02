import { expect, it, vi } from 'vitest'
import { applyNightAction, startNight } from '../../game'
import { getRole } from '../../roles'
import type { NightActionResult } from '../../roles/types'
import { getCurrentState, type Game } from '../../types'
import { deal, firstDay, player, waiting } from './play'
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

const choose = (game: Game, roleId: string) => {
  const turn = openTurn(game)
  turn.pick(roleId)
  turn.next()
  return waiting(turn.finish())
}
const firstNight = () =>
  startNight(
    deal('philosopher', 'sage', 'artist', 'klutz', 'mutant', 'witch', 'vortox'),
  )
const secondNight = () => startNight(firstDay(firstNight()))

it('a new Oracle waits for the Demon to kill', () => {
  const turns = choose(secondNight(), 'oracle')
  expect(turns.indexOf('philosopher:oracle')).toBeGreaterThan(
    turns.indexOf('vortox:vortox'),
  )
})

it('a new Clockmaker, who acts only once, acts at once', () => {
  expect(choose(secondNight(), 'clockmaker')[0]).toBe('philosopher:clockmaker')
})

it('a new Oracle learns nothing on the first night', () => {
  expect(choose(firstNight(), 'oracle')).not.toContain('philosopher:oracle')
})
