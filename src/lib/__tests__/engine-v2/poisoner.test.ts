import { expect, it } from 'vitest'
import {
  applyRoleAbility,
  isPlayerMalfunctioning,
  setEnginePhase,
} from '../../engine-v2'
import { kill, poison, seat } from './table'

const night = seat(['poisoner', 'dreamer', 'sage', 'vigormortis', 'artist'])
const act = (state = night, targetPlayerId = 'dreamer') =>
  applyRoleAbility(state, 'poisoner', { kind: 'poison', targetPlayerId })

it('poisons for the night and the next day', () => {
  const day = setEnginePhase(act(), 'day')
  expect(isPlayerMalfunctioning(day, 'dreamer')).toBe(true)

  const nextNight = setEnginePhase(day, 'other_night')
  expect(isPlayerMalfunctioning(nextNight, 'dreamer')).toBe(false)
  expect(nextNight.statusEffects).toEqual([])
})

it('the poison ends when the Poisoner dies', () => {
  const day = setEnginePhase(act(), 'day')
  expect(isPlayerMalfunctioning(kill(day, 'poisoner'), 'dreamer')).toBe(false)
})

it('a poisoned Poisoner poisons nobody', () => {
  expect(
    isPlayerMalfunctioning(act(poison(night, 'poisoner')), 'dreamer'),
  ).toBe(false)
  expect(isPlayerMalfunctioning(poison(act(), 'poisoner'), 'dreamer')).toBe(
    false,
  )
})

it('a poisoned Demon can’t kill', () => {
  const state = applyRoleAbility(act(night, 'vigormortis'), 'vigormortis', {
    kind: 'kill',
    targetPlayerId: 'sage',
  })
  expect(isPlayerMalfunctioning(state, 'vigormortis')).toBe(true)
  expect(state.players[2].life.projection.trueState).toBe('alive')
})
