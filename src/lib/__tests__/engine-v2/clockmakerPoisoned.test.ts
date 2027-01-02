import { expect, it } from 'vitest'
import { resolveStorytellerChoice, setEnginePhase } from '../../engine-v2'
import { poison, seat } from './table'

it('the Storyteller picks a poisoned Clockmaker’s number', () => {
  const setup = seat(
    ['clockmaker', 'artist', 'sage', 'witch', 'vigormortis'],
    'setup',
  )
  const night = setEnginePhase(poison(setup, 'clockmaker'), 'first_night')
  expect(night.pendingInformation).toEqual([])

  const [choice] = night.pendingStorytellerChoices
  expect(choice.candidatePlayerIds).toEqual(['1', '2'])
  const shown = resolveStorytellerChoice(night, choice.id, '2')
  expect(shown.pendingInformation[0].fragments).toContainEqual({
    kind: 'number',
    value: 2,
  })
})
