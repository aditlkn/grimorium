import { expect, it } from 'vitest'
import {
  applyRoleAbility,
  changePlayerRole,
  getPlayer,
  isPlayerMalfunctioning,
  setEnginePhase,
} from '../../engine-v2'
import { kill, poison, seat, toWake } from './table'

const game = seat([
  'philosopher',
  'snake_charmer',
  'artist',
  'sage',
  'witch',
  'vigormortis',
])
const choose = (roleId: string) =>
  applyRoleAbility(game, 'philosopher', { kind: 'choose_ability', roleId })
const isDrunk = (state: typeof game) =>
  isPlayerMalfunctioning(state, 'snake_charmer')

it('acts as the chosen character, in that character’s turn', () => {
  const chosen = choose('snake_charmer')
  expect(toWake(chosen)[0]).toBe('philosopher')

  const charmed = applyRoleAbility(chosen, 'philosopher', {
    kind: 'charm',
    targetPlayerId: 'vigormortis',
  })
  expect(getPlayer(charmed, 'philosopher')?.roleId).toBe('vigormortis')
})

it('makes the real one drunk while the ability works', () => {
  const chosen = choose('snake_charmer')
  expect(isDrunk(game)).toBe(false)
  expect(isDrunk(chosen)).toBe(true)
  expect(isDrunk(poison(chosen, 'philosopher'))).toBe(false)
  expect(isDrunk(kill(chosen, 'philosopher'))).toBe(false)
})

it('learns what the Clockmaker starts knowing', () => {
  expect(choose('clockmaker').pendingInformation).toMatchObject([
    { playerId: 'philosopher', sourceRoleId: 'clockmaker' },
  ])
})

it('keeps an ability that works every night', () => {
  const nextNight = setEnginePhase(
    setEnginePhase(choose('oracle'), 'day'),
    'other_night',
  )
  expect(toWake(nextNight)).toContain('philosopher')
  expect(nextNight.pendingInformation.at(-1)).toMatchObject({
    playerId: 'philosopher',
    sourceRoleId: 'oracle',
  })
})

it('gains nothing while poisoned, or from an evil character', () => {
  const choice = { kind: 'choose_ability', roleId: 'snake_charmer' }
  expect(
    isDrunk(
      applyRoleAbility(poison(game, 'philosopher'), 'philosopher', choice),
    ),
  ).toBe(false)
  expect(getPlayer(choose('witch'), 'philosopher')?.gainedAbility).toBe(
    undefined,
  )
})

it('loses the ability on becoming another character', () => {
  const changed = changePlayerRole(choose('snake_charmer'), {
    playerId: 'philosopher',
    newRoleId: 'klutz',
  })
  expect(isDrunk(changed)).toBe(false)
  expect(toWake(changed)).not.toContain('philosopher')
})
