import { expect, it } from 'vitest'
import {
  createLethalIntent,
  runLethalIntent,
  type EngineState,
} from '../../engine-v2'
import { isDead, poison, seat } from './table'

const game = seat(['soldier', 'sage', 'witch', 'vortox'])

const harm = (state: EngineState, kind: 'attack' | 'execute') =>
  runLethalIntent(
    state,
    createLethalIntent({
      kind,
      sourcePlayerId: 'vortox',
      targetPlayerId: 'soldier',
      cause: kind === 'attack' ? 'demon_attack' : 'execution',
      phase: state.phase,
    }),
  ).state

it('the Demon can’t kill the Soldier', () => {
  expect(isDead(harm(game, 'attack'), 'soldier')).toBe(false)
})

it('a poisoned Soldier can be killed', () => {
  expect(isDead(harm(poison(game, 'soldier'), 'attack'), 'soldier')).toBe(true)
})

it('the Soldier can be executed', () => {
  expect(isDead(harm(game, 'execute'), 'soldier')).toBe(true)
})
