import { describe, expect, it } from 'vitest'
import { getFalseInfoMode } from '../roles/runtime-helpers'
import { addEffectTo, makePlayer, makeState } from './helpers'

describe('Vortox information policy', () => {
  it.each(['poisoned', 'drunk'] as const)(
    'requires false Townsfolk information even when the player is %s',
    (effect) => {
      const town = addEffectTo(makePlayer({ roleId: 'chef' }), effect)
      const vortox = makePlayer({ roleId: 'vortox' })
      expect(getFalseInfoMode(makeState({ players: [town, vortox] }), town)).toBe('vortox')
    },
  )

  it('requires false information for a sober Townsfolk', () => {
    const town = makePlayer({ roleId: 'chef' })
    const vortox = makePlayer({ roleId: 'vortox' })
    expect(getFalseInfoMode(makeState({ players: [town, vortox] }), town)).toBe('vortox')
  })

  it.each(['dead', 'poisoned', 'drunk'] as const)(
    'does not impose its information rule when the Vortox is %s',
    (effect) => {
      const town = makePlayer({ roleId: 'chef' })
      const vortox = addEffectTo(makePlayer({ roleId: 'vortox' }), effect)
      expect(getFalseInfoMode(makeState({ players: [town, vortox] }), town)).toBeNull()
      const poisonedTown = addEffectTo(town, 'poisoned')
      expect(getFalseInfoMode(makeState({ players: [poisonedTown, vortox] }), poisonedTown)).toBe('malfunction')
    },
  )

  it('does not apply its Townsfolk rule to other role types', () => {
    const outsider = addEffectTo(makePlayer({ roleId: 'saint' }), 'poisoned')
    const vortox = makePlayer({ roleId: 'vortox' })
    expect(getFalseInfoMode(makeState({ players: [outsider, vortox] }), outsider)).toBe('malfunction')
  })
})
