import { expect, it } from 'vitest'
import { resolveSpecialExecution } from '../../engine-v2'
import { kill, poison, proposedWinners, seat } from './table'

const game = seat(
  ['saint', 'sage', 'artist', 'klutz', 'witch', 'vortox'],
  'day',
)
const execution = { executedPlayerId: 'saint', reason: 'Executed.' }

it('evil wins when the Saint is executed', () => {
  expect(proposedWinners(resolveSpecialExecution(game, execution))).toEqual([
    'demon',
  ])
})

it('nothing happens if the Saint is poisoned', () => {
  expect(
    proposedWinners(resolveSpecialExecution(poison(game, 'saint'), execution)),
  ).toEqual([])
})

it('nothing happens if the Saint dies another way', () => {
  expect(proposedWinners(kill(game, 'saint'))).toEqual([])
})
