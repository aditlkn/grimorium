import { expect, it } from 'vitest'
import {
  createEngineState,
  createLethalIntent,
  getEngineNightQueue,
  resolveStorytellerChoice,
  runLethalIntent,
  setEnginePhase,
} from '../../engine-v2'
import { BUILTIN_SCRIPTS } from '../../scripts'
import { isDead, seat } from './table'

const script = BUILTIN_SCRIPTS['trouble-brewing']

function firstNightAs(believedRoleId: string) {
  const { players } = seat(['drunk', 'chef', 'mayor', 'imp', 'monk'])
  const asked = setEnginePhase(
    createEngineState(players, 'setup', script.roles),
    'first_night',
  )
  const choice = asked.pendingStorytellerChoices.find(
    ({ sourceRoleId }) => sourceRoleId === 'drunk',
  )!
  return {
    choice,
    night: resolveStorytellerChoice(asked, choice.id, believedRoleId),
  }
}

it('the Drunk can think they are any Townsfolk who isn’t in play', () => {
  const { candidatePlayerIds } = firstNightAs('empath').choice
  expect(candidatePlayerIds).toContain('empath')
  expect(candidatePlayerIds).not.toContain('chef')
  expect(candidatePlayerIds).not.toContain('saint')
  expect(candidatePlayerIds).not.toContain('artist')
})

it('they are woken as that character, and told anything', () => {
  const { night } = firstNightAs('empath')
  expect(
    getEngineNightQueue(night, script).find(
      ({ playerId }) => playerId === 'drunk',
    )?.roleId,
  ).toBe('empath')

  const numbers = night.pendingStorytellerChoices.find(
    ({ sourcePlayerId, sourceRoleId }) =>
      sourcePlayerId === 'drunk' && sourceRoleId === 'empath',
  )
  expect(numbers?.candidatePlayerIds).toEqual(['0', '1', '2'])
})

it('their true character is still the Drunk', () => {
  expect(firstNightAs('empath').night.players[0].roleId).toBe('drunk')
})

it('a Drunk who thinks they are the Soldier dies like anyone else', () => {
  const state = runLethalIntent(
    firstNightAs('soldier').night,
    createLethalIntent({
      kind: 'attack',
      sourcePlayerId: 'imp',
      targetPlayerId: 'drunk',
      cause: 'demon_attack',
      phase: 'other_night',
    }),
  ).state
  expect(isDead(state, 'drunk')).toBe(true)
})
