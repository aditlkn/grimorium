import { expect, it } from 'vitest'
import {
  createLethalIntent,
  resolveSpecialExecution,
  resolveStorytellerChoice,
  runLethalIntent,
  type EngineState,
} from '../../engine-v2'
import { isDead, poison, seat } from './table'

const roles = ['mayor', 'sage', 'artist', 'witch', 'vortox', 'klutz']
const attackMayor = (state: EngineState) =>
  runLethalIntent(
    state,
    createLethalIntent({
      kind: 'attack',
      sourcePlayerId: 'vortox',
      targetPlayerId: 'mayor',
      cause: 'demon_attack',
      phase: state.phase,
    }),
  ).state
const dead = (state: EngineState) => roles.filter((id) => isDead(state, id))

it('the Storyteller can have another player die instead', () => {
  const asked = attackMayor(seat(roles))
  const [choice] = asked.pendingStorytellerChoices
  expect(dead(asked)).toEqual([])
  expect(dead(resolveStorytellerChoice(asked, choice.id, 'artist'))).toEqual([
    'artist',
  ])
  expect(dead(resolveStorytellerChoice(asked, choice.id, 'mayor'))).toEqual([
    'mayor',
  ])
})

it('a poisoned Mayor just dies', () => {
  expect(dead(attackMayor(poison(seat(roles), 'mayor')))).toEqual(['mayor'])
})

it('an executed Mayor just dies', () => {
  const state = resolveSpecialExecution(seat(roles, 'day'), {
    executedPlayerId: 'mayor',
    reason: 'Executed.',
  })
  expect(dead(state)).toEqual(['mayor'])
})
