import type { ReactElement } from 'react'
import { expect, it } from 'vitest'
import { checkEndOfDayWinConditions, startDay, startNight } from '../../game'
import { applyPipelineChanges, getAvailableDayActions } from '../../pipeline'
import type { DayActionResult } from '../../pipeline/types'
import { getCurrentState } from '../../types'
import { deal, firstDay, kill, player } from './play'

it('evil wins if the only event today was the Klutz choosing', () => {
  const night = startNight(
    firstDay(deal('klutz', 'dreamer', 'sage', 'oracle', 'witch', 'vortox')),
  )
  const day = startDay(kill(night, 'vortox', 'klutz'))
  const state = getCurrentState(day)
  const { ActionComponent, playerId } = getAvailableDayActions(state, {
    game: {},
  }).find(({ label }) => label === 'Resolve Klutz')!

  let result: DayActionResult | undefined
  const screen = ActionComponent({
    state,
    playerId,
    onComplete: (chosen) => (result = chosen),
    onBack: () => {},
  }) as ReactElement<{ onConfirm: (ids: string[]) => void }>
  screen.props.onConfirm([player(day, 'sage').id])

  const after = applyPipelineChanges(day, result!)
  expect(checkEndOfDayWinConditions(getCurrentState(after), after)).toBe(
    'demon',
  )
})
