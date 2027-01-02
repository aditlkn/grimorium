import { expect, it } from 'vitest'
import { applyRoleAbility, createEngineState } from '../../engine-v2'
import { BUILTIN_SCRIPTS } from '../../scripts'
import { poison, seat } from './table'

const script: string[] = BUILTIN_SCRIPTS['sects-and-violets'].roles
const { players } = seat(['dreamer', 'artist', 'sage', 'witch', 'vigormortis'])
const game = createEngineState(players, 'other_night', script)
const dream = { kind: 'dream', targetPlayerId: 'artist' }

it('the Dreamer’s false character is from the script', () => {
  const [choice] = applyRoleAbility(
    game,
    'dreamer',
    dream,
  ).pendingStorytellerChoices
  expect(choice.candidatePlayerIds).toContain('vortox')
  expect(choice.candidatePlayerIds).not.toContain('imp')
  expect(script).toEqual(expect.arrayContaining(choice.candidatePlayerIds))
})

it('so are both characters shown to a poisoned Dreamer', () => {
  const [choice] = applyRoleAbility(
    poison(game, 'dreamer'),
    'dreamer',
    dream,
  ).pendingStorytellerChoices
  expect(script).toEqual(
    expect.arrayContaining(
      choice.candidatePlayerIds.flatMap((pair) => pair.split('|')),
    ),
  )
})
