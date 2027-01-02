import { expect, it } from 'vitest'
import {
  applyRoleAbility,
  changePlayerRole,
  isPlayerMalfunctioning,
} from '../../engine-v2'
import { isDead, kill, poison, seat, toWake } from './table'

const game = seat([
  'oracle',
  'artist',
  'mutant',
  'no_dashii',
  'witch',
  'sage',
  'dreamer',
])
const poisoned = (state: typeof game) =>
  state.players
    .filter(({ id }) => isPlayerMalfunctioning(state, id))
    .map(({ id }) => id)

it('poisons the nearest Townsfolk each way', () => {
  expect(poisoned(game)).toEqual(['artist', 'sage'])
})

it('moves the poison when a neighbour changes character', () => {
  const changed = changePlayerRole(game, {
    playerId: 'artist',
    newRoleId: 'klutz',
  })
  expect(poisoned(changed)).toEqual(['oracle', 'sage'])
})

it('stops when the No Dashii is poisoned or dies', () => {
  expect(poisoned(poison(game, 'no_dashii'))).toEqual(['no_dashii'])
  expect(poisoned(kill(game, 'no_dashii'))).toEqual([])
})

it('kills once a night', () => {
  expect(toWake(game)).toContain('no_dashii')
  const killed = applyRoleAbility(game, 'no_dashii', {
    kind: 'kill',
    targetPlayerId: 'dreamer',
  })
  expect(isDead(killed, 'dreamer')).toBe(true)
  expect(toWake(killed)).not.toContain('no_dashii')
})
