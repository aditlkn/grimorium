import { expect, it, vi } from 'vitest'
import { startNight } from '../../game'
import { getAvailableNightFollowUps } from '../../pipeline'
import { getCurrentState, type PlayerState } from '../../types'
import { deal, firstDay, give, kill } from './play'
import { openScreen } from './screen'

vi.mock('react', async (load) =>
  (await import('./screen')).steppable(await load<object>()),
)

const shownChoices = (demon: string) => {
  const night = startNight(
    firstDay(deal('sage', 'artist', 'oracle', 'witch', demon)),
  )
  const game = give(kill(night, demon, 'sage'), 'sage', 'poisoned')
  const state = getCurrentState(game)
  const { ActionComponent, playerId } = getAvailableNightFollowUps(
    state,
    game,
    { game: {} },
  ).find(({ label }) => label === 'Resolve Sage')!
  return openScreen(ActionComponent, {
    state,
    game,
    playerId,
    onComplete: () => {},
  })
    .part<{ players: PlayerState[] }>('players')
    .players.map(({ name }) => name)
}

it('the Vortox can’t be one of the two players shown', () => {
  expect(shownChoices('vortox')).toEqual(['artist', 'oracle', 'witch'])
})

it('without a Vortox a poisoned Sage can be shown anyone', () => {
  expect(shownChoices('fang_gu')).toContain('fang_gu')
})
