import { expect, it } from 'vitest'
import {
  applyRoleAbility,
  createEngineState,
  resolveSpecialExecution,
  resolveStorytellerChoice,
  setEnginePhase,
  type EngineState,
} from '../../engine-v2'
import { BUILTIN_SCRIPTS } from '../../scripts'
import { poison, seat } from './table'

const script: string[] = BUILTIN_SCRIPTS['trouble-brewing'].roles
const table = (roleIds: string[]) =>
  createEngineState(seat(roleIds).players, 'setup', script)

/** Every answer the Storyteller can give, or the only one. */
function answers(state: EngineState) {
  const [choice] = state.pendingStorytellerChoices
  return choice
    ? choice.candidatePlayerIds.map((id) => choice.candidateLabels?.[id])
    : state.pendingInformation.map(({ fragments }) => fragments)
}

it('the Empath next to the Recluse learns 0 or 1', () => {
  const night = setEnginePhase(
    table(['empath', 'recluse', 'sage', 'imp', 'artist']),
    'first_night',
  )
  expect(answers(night)).toEqual([
    'You have 0 evil alive neighbors.',
    'You have 1 evil alive neighbors.',
  ])

  const [choice] = night.pendingStorytellerChoices
  const told = resolveStorytellerChoice(
    night,
    choice.id,
    choice.candidatePlayerIds[1],
  )
  expect(told.pendingInformation[0]).toMatchObject({
    playerId: 'empath',
    fragments: expect.arrayContaining([{ kind: 'number', value: 1 }]),
  })
})

it('nobody is asked when it makes no difference', () => {
  const far = ['empath', 'sage', 'recluse', 'imp', 'artist']
  const night = setEnginePhase(table(far), 'first_night')
  expect(night.pendingStorytellerChoices).toEqual([])
})

it('a poisoned Recluse registers as themself', () => {
  const night = setEnginePhase(
    poison(table(['empath', 'recluse', 'sage', 'imp', 'artist']), 'recluse'),
    'first_night',
  )
  expect(night.pendingStorytellerChoices).toEqual([])
})

it('the Recluse may be the Fortune Teller’s Demon', () => {
  const night = { ...table(['fortune_teller', 'recluse', 'sage', 'imp']) }
  const state = applyRoleAbility(
    { ...night, phase: 'first_night' },
    'fortune_teller',
    { kind: 'read_fortune', firstPlayerId: 'recluse', secondPlayerId: 'sage' },
  )
  expect(answers(state)).toEqual([
    'Among recluse and sage, the answer is No.',
    'Among recluse and sage, the answer is Yes.',
  ])
})

it('the Undertaker may see any Minion or Demon on the script', () => {
  const day = setEnginePhase(
    table(['undertaker', 'recluse', 'sage', 'imp', 'artist']),
    'day',
  )
  const night = setEnginePhase(
    resolveSpecialExecution(day, {
      executedPlayerId: 'recluse',
      reason: 'Executed.',
    }),
    'other_night',
  )
  expect(answers(night).sort()).toEqual(
    ['baron', 'imp', 'poisoner', 'recluse', 'scarlet_woman', 'spy'].map(
      (roleId) => `recluse was ${roleId}.`,
    ),
  )
})

it('the Investigator may be shown the Recluse as a Minion', () => {
  const night = setEnginePhase(
    table(['investigator', 'recluse', 'sage', 'imp', 'poisoner']),
    'first_night',
  )
  const [role] = night.pendingStorytellerChoices
  expect(role.candidatePlayerIds[0]).toBe('poisoner')
  expect(role.candidatePlayerIds).toContain('baron')
  expect(role.candidatePlayerIds).not.toContain('imp')

  const baron = resolveStorytellerChoice(night, role.id, 'baron')
  const [decoy] = baron.pendingStorytellerChoices
  const told = resolveStorytellerChoice(baron, decoy.id, 'sage')
  expect(told.pendingInformation[0].fragments).toEqual(
    expect.arrayContaining([
      { kind: 'role', roleId: 'baron' },
      { kind: 'player', playerId: 'recluse' },
    ]),
  )
})
