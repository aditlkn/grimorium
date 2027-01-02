import { expect, it } from 'vitest'
import { applyRoleAbility, setEnginePhase } from '../../engine-v2'
import { seat, toWake } from './table'

const pitHagMakes = (newRoleId: string) =>
  applyRoleAbility(
    seat(['artist', 'sage', 'clockmaker', 'pit_hag', 'vortox']),
    'pit_hag',
    { kind: 'transform', targetPlayerId: 'artist', newRoleId },
  )

it('a Snake Charmer made by the Pit-Hag first acts the next night', () => {
  const tonight = pitHagMakes('snake_charmer')
  expect(toWake(tonight)).not.toContain('artist')

  const nextNight = setEnginePhase(
    setEnginePhase(tonight, 'day'),
    'other_night',
  )
  expect(toWake(nextNight)).toContain('artist')
})

it('a Dreamer made by the Pit-Hag acts tonight', () => {
  expect(toWake(pitHagMakes('dreamer'))).toContain('artist')
})
