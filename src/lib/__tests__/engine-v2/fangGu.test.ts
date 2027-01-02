import { expect, it } from 'vitest'
import { addModifier, applyRoleAbility, getPlayer } from '../../engine-v2'
import { setEnginePhase } from '../../engine-v2'
import { isDead, poison, seat } from './table'

const game = seat([
  'artist',
  'mutant',
  'klutz',
  'sage',
  'oracle',
  'witch',
  'fang_gu',
])
const attack = (targetPlayerId: string) => ({ kind: 'kill', targetPlayerId })

it('jumps to the first Outsider and dies instead', () => {
  const jumped = applyRoleAbility(game, 'fang_gu', attack('mutant'))
  expect(getPlayer(jumped, 'mutant')).toMatchObject({
    roleId: 'fang_gu',
    alignment: 'evil',
  })
  expect(isDead(jumped, 'mutant')).toBe(false)
  expect(isDead(jumped, 'fang_gu')).toBe(true)
  expect(jumped.pendingInformation.map(({ playerId }) => playerId)).toEqual([
    'mutant',
  ])

  const nextNight = setEnginePhase(setEnginePhase(jumped, 'day'), 'other_night')
  const second = applyRoleAbility(nextNight, 'mutant', attack('klutz'))
  expect(isDead(second, 'klutz')).toBe(true)
  expect(isDead(second, 'mutant')).toBe(false)
})

it('just kills a Townsfolk', () => {
  const killed = applyRoleAbility(game, 'fang_gu', attack('artist'))
  expect(isDead(killed, 'artist')).toBe(true)
  expect(isDead(killed, 'fang_gu')).toBe(false)
})

it('does not jump to a protected Outsider, or while poisoned', () => {
  const guarded = addModifier(game, {
    id: 'guard',
    kind: 'attack_protection',
    targetPlayerId: 'mutant',
  })
  for (const state of [guarded, poison(game, 'fang_gu')]) {
    const attacked = applyRoleAbility(state, 'fang_gu', attack('mutant'))
    expect(getPlayer(attacked, 'mutant')?.roleId).toBe('mutant')
    expect(isDead(attacked, 'fang_gu')).toBe(false)
  }
})
