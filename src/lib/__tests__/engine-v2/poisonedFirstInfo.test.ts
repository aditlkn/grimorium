import { expect, it } from 'vitest'
import {
  createEngineState,
  resolveStorytellerChoice,
  setEnginePhase,
} from '../../engine-v2'
import { BUILTIN_SCRIPTS } from '../../scripts'
import { poison, seat } from './table'

const { players } = seat(['investigator', 'sage', 'witch', 'vortox', 'artist'])
const setup = createEngineState(
  players,
  'setup',
  BUILTIN_SCRIPTS['sects-and-violets'].roles,
)

it('a poisoned Investigator can be shown a Minion who isn’t in play', () => {
  const night = setEnginePhase(poison(setup, 'investigator'), 'first_night')
  const [role] = night.pendingStorytellerChoices
  expect([...role.candidatePlayerIds].sort()).toEqual([
    'cerenovus',
    'evil_twin',
    'pit_hag',
    'witch',
  ])

  const chosen = resolveStorytellerChoice(night, role.id, 'pit_hag')
  const [pair] = chosen.pendingStorytellerChoices
  const told = resolveStorytellerChoice(chosen, pair.id, 'sage|artist')
  expect(told.pendingInformation[0]).toMatchObject({
    playerId: 'investigator',
    fragments: expect.arrayContaining([
      { kind: 'role', roleId: 'pit_hag' },
      { kind: 'player', playerId: 'sage' },
      { kind: 'player', playerId: 'artist' },
    ]),
  })
})

it('a sober Investigator still learns about the Witch', () => {
  const [role] = setEnginePhase(setup, 'first_night').pendingStorytellerChoices
  expect(role.candidatePlayerIds).toEqual(['witch'])
})
