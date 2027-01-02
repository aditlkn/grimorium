import { expect, it } from 'vitest'
import { resolveSpecialExecution, type EngineState } from '../../engine-v2'
import { kill, poison, seat } from './table'

const day = seat(
  ['scarlet_woman', 'sage', 'artist', 'klutz', 'dreamer', 'vortox'],
  'day',
)
const roleAfterExecution = (state: EngineState) =>
  resolveSpecialExecution(state, {
    executedPlayerId: 'vortox',
    reason: 'Executed.',
  }).players[0].roleId

it('the Scarlet Woman becomes the Demon who died', () => {
  expect(roleAfterExecution(day)).toBe('vortox')
  expect(roleAfterExecution(kill(day, 'sage'))).toBe('vortox')
})

it('not with fewer than five players alive', () => {
  expect(roleAfterExecution(kill(kill(day, 'sage'), 'artist'))).toBe(
    'scarlet_woman',
  )
})

it('not if poisoned or dead', () => {
  expect(roleAfterExecution(poison(day, 'scarlet_woman'))).toBe('scarlet_woman')
  expect(roleAfterExecution(kill(day, 'scarlet_woman'))).toBe('scarlet_woman')
})
