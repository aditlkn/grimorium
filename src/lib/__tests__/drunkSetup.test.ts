import { describe, expect, it } from 'vitest'
import { addDrunkCover, canBeDrunk, getDealtRoleIds } from '../scripts/drunk'

describe('Drunk setup', () => {
  it('never deals the Drunk itself', () => {
    expect(getDealtRoleIds(['imp', 'drunk', 'chef'])).toEqual(['imp', 'chef'])
  })

  it('lets only Townsfolk be the Drunk', () => {
    expect(canBeDrunk('chef')).toBe(true)
    expect(canBeDrunk('saint')).toBe(false)
    expect(canBeDrunk('imp')).toBe(false)
    expect(canBeDrunk(null)).toBe(false)
  })

  it('adds one unused Townsfolk to a generated pool with the Drunk', () => {
    expect(
      addDrunkCover(
        ['imp', 'drunk', 'chef'],
        ['imp', 'drunk', 'saint', 'chef', 'empath'],
        () => 0.99,
      ),
    ).toEqual(['imp', 'drunk', 'chef', 'empath'])
  })

  it('leaves pools without the Drunk alone', () => {
    expect(addDrunkCover(['imp', 'chef'], ['imp', 'chef', 'empath'])).toEqual([
      'imp',
      'chef',
    ])
  })
})
