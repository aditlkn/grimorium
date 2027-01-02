import { expect, it, vi } from 'vitest'
import { applyNightAction, startNight } from '../../game'
import { getRole } from '../../roles'
import type { NightActionResult } from '../../roles/types'
import { getCurrentState, type Game } from '../../types'
import { deal, firstDay, give, player } from './play'
import { openScreen } from './screen'

vi.mock('react', async (load) =>
  (await import('./screen')).steppable(await load<object>()),
)

const openTurn = (game: Game) => {
  let result: NightActionResult | undefined
  const screen = openScreen(getRole('pit_hag')!.NightAction!, {
    game,
    state: getCurrentState(game),
    player: player(game, 'pit_hag'),
    onComplete: (chosen: NightActionResult) => (result = chosen),
  } as never)
  return { ...screen, finish: () => applyNightAction(game, result!) }
}

const night = () =>
  startNight(firstDay(deal('pit_hag', 'artist', 'sage', 'oracle', 'vortox')))
const changeArtist = (game: Game) => {
  const turn = openTurn(game)
  turn.pick(player(game, 'artist').id)
  turn.next()
  turn.pick('dreamer')
  turn.next()
  return player(turn.finish(), 'artist').roleId
}

it.each(['poisoned', 'drunk'])('a %s Pit-Hag changes nobody', (state) => {
  expect(changeArtist(give(night(), 'pit_hag', state))).toBe('artist')
})

it('a healthy Pit-Hag still does', () => {
  expect(changeArtist(night())).toBe('dreamer')
})
