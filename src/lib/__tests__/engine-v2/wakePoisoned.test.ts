import { expect, it } from 'vitest'
import { applyRoleAbility, getPlayer } from '../../engine-v2'
import { poison, seat, toWake } from './table'

const game = seat(['artist', 'sage', 'oracle', 'pit_hag', 'vortox'])

it('a poisoned Pit-Hag is woken, chooses, and changes nobody', () => {
  const poisoned = poison(game, 'pit_hag')
  expect(toWake(poisoned)).toContain('pit_hag')

  const chosen = applyRoleAbility(poisoned, 'pit_hag', {
    kind: 'transform',
    targetPlayerId: 'artist',
    newRoleId: 'mutant',
  })
  expect(getPlayer(chosen, 'artist')?.roleId).toBe('artist')
  expect(toWake(chosen)).not.toContain('pit_hag')
})
