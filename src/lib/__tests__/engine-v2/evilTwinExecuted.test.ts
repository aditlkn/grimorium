import { expect, it } from 'vitest'
import { applyRoleAbility, resolveSpecialExecution } from '../../engine-v2'
import { proposedWinners, seat } from './table'

const game = applyRoleAbility(
  seat(['artist', 'sage', 'oracle', 'dreamer', 'evil_twin', 'vortox']),
  'evil_twin',
  { kind: 'link_twin', targetPlayerId: 'artist' },
)
const execute = (executedPlayerId: string) =>
  resolveSpecialExecution(game, { executedPlayerId, reason: 'Executed' })

it('executing the Evil Twin does not end the game', () => {
  expect(proposedWinners(execute('evil_twin'))).toEqual([])
})

it('executing the good twin does', () => {
  expect(proposedWinners(execute('artist'))).toEqual(['demon'])
})
