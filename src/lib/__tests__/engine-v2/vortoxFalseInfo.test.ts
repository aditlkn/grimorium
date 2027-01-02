import { expect, it } from 'vitest'
import { applyRoleAbility, type EngineRoleAction } from '../../engine-v2'
import { kill, poison, seat } from './table'

const game = seat([
  'oracle',
  'flowergirl',
  'dreamer',
  'sage',
  'artist',
  'witch',
  'vortox',
])
const answersFor = (
  state: typeof game,
  playerId: string,
  action: EngineRoleAction,
) => {
  const asked = applyRoleAbility(state, playerId, action)
  expect(asked.pendingInformation).toEqual([])
  return asked.pendingStorytellerChoices[0].candidatePlayerIds
}

it('the Oracle can’t be shown the true number', () => {
  const answers = answersFor(kill(game, 'witch'), 'oracle', {
    kind: 'learn_dead_evil_count',
  })
  expect(answers).toContain('0')
  expect(answers).not.toContain('1')
})

it('the Flowergirl can’t be told the truth', () => {
  expect(answersFor(game, 'flowergirl', { kind: 'learn_demon_voted' })).toEqual(
    ['true'],
  )
})

it('neither character the Dreamer sees is the true one', () => {
  const pairs = answersFor(game, 'dreamer', {
    kind: 'dream',
    targetPlayerId: 'artist',
  })
  expect(pairs.length).toBeGreaterThan(0)
  expect(pairs.filter((pair) => pair.split('|').includes('artist'))).toEqual([])
})

it('the Sage isn’t shown the Demon', () => {
  const killed = applyRoleAbility(game, 'vortox', {
    kind: 'kill',
    targetPlayerId: 'sage',
  })
  const choice = killed.pendingStorytellerChoices.find(
    ({ sourceRoleId }) => sourceRoleId === 'sage',
  )
  expect(choice?.candidatePlayerIds.length).toBeGreaterThan(0)
  expect(
    choice?.candidatePlayerIds.filter((pair) => pair.includes('vortox')),
  ).toEqual([])
})

it('a poisoned Vortox changes nothing', () => {
  const asked = applyRoleAbility(poison(game, 'vortox'), 'oracle', {
    kind: 'learn_dead_evil_count',
  })
  expect(asked.pendingInformation).toHaveLength(1)
})
