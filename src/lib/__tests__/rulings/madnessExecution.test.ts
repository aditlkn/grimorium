import { expect, it } from 'vitest'
import { getBlockStatus, hasExecutionBeforeVote, resolveVote } from '../../game'
import { buildResolvePendingMadnessResult } from '../../madnessResolution'
import { applyPipelineChanges, resolveIntent } from '../../pipeline'
import { getCurrentState } from '../../types'
import { deal, firstDay, has, nominate, player } from './play'

/** The Sage is on the block when the Mutant is executed for madness. */
const executeMutant = () => {
  let game = firstDay(
    deal('mutant', 'sage', 'oracle', 'dreamer', 'witch', 'vortox'),
  )
  game = nominate(game, 'oracle', 'sage')
  game = resolveVote(game, player(game, 'sage').id, 6, [])
  const { intent, ...changes } = buildResolvePendingMadnessResult(
    {
      id: 'mutant',
      playerId: player(game, 'mutant').id,
      effectType: 'madness_break_pending',
      status: 'pending',
      icon: 'drama',
      sourceRoleId: 'mutant',
      title: '',
      description: '',
    },
    'execute',
  )
  game = applyPipelineChanges(game, changes)
  const result = resolveIntent(intent!, getCurrentState(game), game)
  if (result.type === 'needs_input') throw new Error('unexpected question')
  return applyPipelineChanges(game, result.stateChanges)
}

it('the Mutant is executed, listed once', () => {
  const game = executeMutant()
  expect(has(game, 'mutant', 'dead')).toBe(true)
  expect(game.history.filter(({ type }) => type === 'execution')).toHaveLength(
    1,
  )
})

it('nobody else can be executed that day', () => {
  expect(getBlockStatus(executeMutant())).toBeNull()
  expect(hasExecutionBeforeVote(executeMutant())).toBe(true)
})
