import { expect, it } from 'vitest'
import { applyRoleAbility, resolveSpecialExecution } from '../../engine-v2'
import { kill, poison, proposedWinners, seat } from './table'

const game = applyRoleAbility(
  seat(['artist', 'sage', 'oracle', 'dreamer', 'evil_twin', 'vortox']),
  'evil_twin',
  { kind: 'link_twin', targetPlayerId: 'artist' },
)

it('good can’t win while both twins live', () => {
  const demonDead = kill(game, 'vortox')
  expect(proposedWinners(demonDead)).toEqual([])
  expect(proposedWinners(kill(demonDead, 'evil_twin'))).toEqual(['townsfolk'])
})

it('good wins if the Evil Twin is poisoned', () => {
  expect(proposedWinners(kill(poison(game, 'evil_twin'), 'vortox'))).toEqual([
    'townsfolk',
  ])
})

it('executing the good twin is still a win for evil only', () => {
  const executed = resolveSpecialExecution(kill(game, 'vortox'), {
    executedPlayerId: 'artist',
    reason: 'Executed',
  })
  expect(proposedWinners(executed)).toEqual(['demon'])
})
