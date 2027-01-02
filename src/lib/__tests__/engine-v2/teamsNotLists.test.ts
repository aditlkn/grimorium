import { expect, it } from 'vitest'
import {
  applyRoleAbility,
  hasEffectiveStatusEffect,
  setEnginePhase,
} from '../../engine-v2'
import { isDead, seat, toWake } from './table'

it('a Pit-Hag killed by the Vigormortis keeps acting and poisons a neighbour', () => {
  const killed = applyRoleAbility(
    seat(['oracle', 'pit_hag', 'mutant', 'klutz', 'artist', 'vigormortis']),
    'vigormortis',
    { kind: 'kill', targetPlayerId: 'pit_hag' },
  )
  expect(isDead(killed, 'pit_hag')).toBe(true)
  expect(hasEffectiveStatusEffect(killed, 'oracle', 'poisoned')).toBe(true)

  const nextNight = setEnginePhase(setEnginePhase(killed, 'day'), 'other_night')
  expect(toWake(nextNight)).toContain('pit_hag')
})
