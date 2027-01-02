import { expect, it, vi } from 'vitest'
import { applyNightAction, startNight } from '../../game'
import { getRole } from '../../roles'
import type { NightActionResult } from '../../roles/types'
import { getCurrentState, type Game } from '../../types'
import { deal, firstDay, give, has, player } from './play'
import { openScreen } from './screen'

vi.mock('react', async (load) =>
  (await import('./screen')).steppable(await load<object>()),
)

const openTurn = (game: Game) => {
  let result: NightActionResult | undefined
  const screen = openScreen(getRole('cerenovus')!.NightAction!, {
    game,
    state: getCurrentState(game),
    player: player(game, 'cerenovus'),
    onComplete: (chosen: NightActionResult) => (result = chosen),
  } as never)
  return { ...screen, finish: () => applyNightAction(game, result!) }
}

const night = () =>
  startNight(firstDay(deal('cerenovus', 'artist', 'sage', 'oracle', 'vortox')))
const makeSageMad = (game: Game) => {
  const turn = openTurn(game)
  turn.pick(player(game, 'sage').id)
  turn.next()
  turn.pick('artist')
  turn.next()
  turn.next() // The Sage has read the message.
  return has(turn.finish(), 'sage', 'cerenovus_madness')
}

it.each(['poisoned', 'drunk'])('a %s Cerenovus makes nobody mad', (state) => {
  expect(makeSageMad(give(night(), 'cerenovus', state))).toBe(false)
})

it('a healthy Cerenovus still does', () => {
  expect(makeSageMad(night())).toBe(true)
})
