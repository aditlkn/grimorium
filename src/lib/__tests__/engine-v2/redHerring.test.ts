import { expect, it } from 'vitest'
import {
  applyRoleAbility,
  resolveStorytellerChoice,
  setEnginePhase,
  type EngineState,
} from '../../engine-v2'
import { seat } from './table'

const night = setEnginePhase(
  seat(['fortune_teller', 'sage', 'artist', 'witch', 'imp', 'klutz'], 'setup'),
  'first_night',
)
const [choice] = night.pendingStorytellerChoices

function read(
  state: EngineState,
  firstPlayerId: string,
  secondPlayerId: string,
) {
  return applyRoleAbility(state, 'fortune_teller', {
    kind: 'read_fortune',
    firstPlayerId,
    secondPlayerId,
  }).pendingInformation.flatMap(({ fragments }) =>
    fragments.flatMap((part) => (part.kind === 'boolean' ? [part.value] : [])),
  )
}

it('the Storyteller picks a good player', () => {
  expect(choice.candidatePlayerIds).toEqual([
    'fortune_teller',
    'sage',
    'artist',
    'klutz',
  ])
})

it('the red herring looks like the Demon', () => {
  const ready = resolveStorytellerChoice(night, choice.id, 'sage')
  expect(read(ready, 'sage', 'artist')).toEqual([true])
  expect(read(ready, 'klutz', 'artist')).toEqual([false])
  expect(read(ready, 'klutz', 'imp')).toEqual([true])
})
