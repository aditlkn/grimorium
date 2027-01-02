import { expect, it } from 'vitest'
import {
  applyRoleAbility,
  getEngineNightQueue,
  queueInformation,
  setEnginePhase,
} from '../../engine-v2'
import { BUILTIN_SCRIPTS } from '../../scripts'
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

it('someone woken only to be told something can’t act', () => {
  const told = queueInformation(pitHagMakes('snake_charmer'), {
    id: 'new-role',
    audience: 'player',
    playerId: 'artist',
    sourceRoleId: 'snake_charmer',
    title: 'Your role has changed',
    fragments: [],
  })
  const turn = getEngineNightQueue(
    told,
    BUILTIN_SCRIPTS['sects-and-violets'],
  ).find(({ playerId }) => playerId === 'artist')
  expect(turn?.hasPendingInformation).toBe(true)
  expect(turn?.availableActionKinds).toEqual([])
})
