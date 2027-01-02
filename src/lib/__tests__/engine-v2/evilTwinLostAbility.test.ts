import { expect, it } from 'vitest'
import { applyRoleAbility, resolveSpecialExecution } from '../../engine-v2'
import type { EngineState } from '../../engine-v2'
import { kill, poison, proposedWinners, seat } from './table'

const game = applyRoleAbility(
  seat(['artist', 'sage', 'oracle', 'dreamer', 'evil_twin', 'vortox']),
  'evil_twin',
  { kind: 'link_twin', targetPlayerId: 'artist' },
)
const executeGoodTwin = (state: EngineState) =>
  resolveSpecialExecution(state, {
    executedPlayerId: 'artist',
    reason: 'Executed',
  })

it('evil does not win if the Evil Twin is dead', () => {
  expect(proposedWinners(executeGoodTwin(kill(game, 'evil_twin')))).toEqual([])
})

it('evil does not win if the Evil Twin is poisoned', () => {
  expect(proposedWinners(executeGoodTwin(poison(game, 'evil_twin')))).toEqual(
    [],
  )
})

it('evil wins otherwise', () => {
  expect(proposedWinners(executeGoodTwin(game))).toEqual(['demon'])
})
