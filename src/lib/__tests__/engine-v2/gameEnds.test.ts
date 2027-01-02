import { expect, it } from 'vitest'
import { kill, proposedWinners, seat } from './table'

it('good wins when the Demon dies', () => {
  const state = seat(['artist', 'sage', 'oracle', 'witch', 'vortox'])
  expect(proposedWinners(kill(state, 'vortox'))).toEqual(['townsfolk'])
})

it('evil wins when the Demon and one other player are left', () => {
  const four = seat(['artist', 'sage', 'oracle', 'vortox'])
  const three = kill(four, 'artist')
  expect(proposedWinners(three)).toEqual([])
  expect(proposedWinners(kill(three, 'sage'))).toEqual(['demon'])
})
