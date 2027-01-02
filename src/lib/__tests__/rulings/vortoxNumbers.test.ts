import type { ComponentProps } from 'react'
import { expect, it, vi } from 'vitest'
import { StorytellerNumberScreen } from '../../../components/screens/SectsAndVioletsActionScreens'
import { startNight } from '../../game'
import { getRole } from '../../roles'
import { getCurrentState, type Game } from '../../types'
import { deal, execute, firstDay, give, player } from './play'
import { openScreen } from './screen'

vi.mock('react', async (load) =>
  (await import('./screen')).steppable(await load<object>()),
)

type NumberScreen = ComponentProps<typeof StorytellerNumberScreen>

/** Whether the Storyteller can confirm the number on screen right now. */
const numbers = (game: Game, name: string) => {
  const turn = openScreen(getRole(name)!.NightAction!, {
    game,
    state: getCurrentState(game),
    player: player(game, name),
    onComplete: () => {},
  } as never)
  const shown = () => turn.part<NumberScreen>('confirmLabel')
  return {
    shown,
    canConfirm: () =>
      !openScreen(StorytellerNumberScreen, shown()).buttons().at(-1)!.disabled,
  }
}

it('the Clockmaker can’t be given the true distance', () => {
  const game = startNight(
    deal('clockmaker', 'sage', 'artist', 'witch', 'mutant', 'vortox'),
  )
  const clockmaker = numbers(game, 'clockmaker')
  expect(clockmaker.shown().value).toBe(1 + 1)
  expect(clockmaker.canConfirm()).toBe(false)

  clockmaker.shown().onChange(3)
  expect(clockmaker.canConfirm()).toBe(true)
})

it('the Oracle can’t be given the true count', () => {
  const day = firstDay(
    deal('oracle', 'sage', 'artist', 'witch', 'mutant', 'vortox'),
  )
  expect(
    numbers(startNight(execute(day, 'witch')), 'oracle').canConfirm(),
  ).toBe(false)
})

it('a poisoned Clockmaker without a Vortox may be told the truth', () => {
  const game = startNight(
    deal('clockmaker', 'sage', 'artist', 'witch', 'mutant', 'no_dashii'),
  )
  expect(
    numbers(give(game, 'clockmaker', 'poisoned'), 'clockmaker').canConfirm(),
  ).toBe(true)
})
