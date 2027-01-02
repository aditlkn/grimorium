import type { ReactElement } from 'react'
import { expect, it } from 'vitest'
import { startNight } from '../../game'
import {
  applyPipelineChanges,
  getAvailableNightFollowUps,
} from '../../pipeline'
import type { NightFollowUpResult } from '../../pipeline/types'
import { getCurrentState } from '../../types'
import { deal, firstDay, give, player } from './play'

const swapWithDemon = () => {
  const game = give(
    startNight(firstDay(deal('dreamer', 'artist', 'sage', 'witch', 'vortox'))),
    'vortox',
    'barber_swap_pending',
    { barberId: 'barber' },
  )
  const { ActionComponent, playerId } = getAvailableNightFollowUps(
    getCurrentState(game),
    game,
    { game: {} },
  )[0]
  let result: NightFollowUpResult | undefined
  const screen = ActionComponent({
    state: getCurrentState(game),
    game,
    playerId,
    onComplete: (chosen) => (result = chosen),
  }) as ReactElement<{ onConfirm: (ids: string[]) => void }>
  screen.props.onConfirm([player(game, 'vortox').id, player(game, 'artist').id])
  return applyPipelineChanges(game, result!)
}

it('the old Demon player is an evil Artist', () => {
  expect(player(swapWithDemon(), 'vortox')).toMatchObject({
    roleId: 'artist',
    currentAlignment: 'evil',
  })
})

it('the old Artist player is a good Demon', () => {
  expect(player(swapWithDemon(), 'artist')).toMatchObject({
    roleId: 'vortox',
    currentAlignment: 'good',
  })
})
