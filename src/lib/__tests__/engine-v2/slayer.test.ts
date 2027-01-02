import { expect, it } from 'vitest'
import {
  applyRoleAbility,
  resolveStorytellerChoice,
  type EngineState,
} from '../../engine-v2'
import { isDead, poison, seat, toWake } from './table'

const roles = ['slayer', 'sage', 'recluse', 'witch', 'vortox', 'artist']
const day = seat(roles, 'day')
const slay = (state: EngineState, targetPlayerId: string) =>
  applyRoleAbility(state, 'slayer', { kind: 'slay', targetPlayerId })

it('kills the Demon', () => {
  expect(isDead(slay(day, 'vortox'), 'vortox')).toBe(true)
})

it('does nothing to anyone else, and is then spent', () => {
  const missed = slay(day, 'witch')
  expect(isDead(missed, 'witch')).toBe(false)
  expect(isDead(slay(missed, 'vortox'), 'vortox')).toBe(false)
})

it('a poisoned Slayer wastes their shot', () => {
  const wasted = slay(poison(day, 'slayer'), 'vortox')
  expect(isDead(wasted, 'vortox')).toBe(false)

  const soberAgain = { ...wasted, statusEffects: [] }
  expect(isDead(slay(soberAgain, 'vortox'), 'vortox')).toBe(false)
})

it('the Storyteller decides if the Recluse dies', () => {
  const asked = slay(day, 'recluse')
  const [choice] = asked.pendingStorytellerChoices
  expect(isDead(asked, 'recluse')).toBe(false)
  expect(
    isDead(resolveStorytellerChoice(asked, choice.id, 'recluse'), 'recluse'),
  ).toBe(true)
  expect(
    isDead(resolveStorytellerChoice(asked, choice.id, 'nobody'), 'recluse'),
  ).toBe(false)
})

it('the Slayer isn’t woken at night', () => {
  expect(toWake(seat(roles))).not.toContain('slayer')
})
