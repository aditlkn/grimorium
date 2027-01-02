import { expect, it } from 'vitest'
import {
  applyRoleAbility,
  resolveStorytellerChoice,
  setEnginePhase,
  startNomination,
  type EngineState,
} from '../../engine-v2'
import { isDead, kill, poison, seat } from './table'

const roles = ['spy', 'virgin', 'sage', 'vortox', 'artist', 'klutz']
const nominateVirgin = (state: EngineState) =>
  startNomination(state, { nominatorId: 'spy', nomineeId: 'virgin' })

it('the Storyteller decides if the Spy sets off the Virgin', () => {
  const asked = nominateVirgin(seat(roles, 'day'))
  const [choice] = asked.pendingStorytellerChoices
  expect(isDead(asked, 'spy')).toBe(false)

  expect(
    isDead(resolveStorytellerChoice(asked, choice.id, 'true'), 'spy'),
  ).toBe(true)
  expect(
    isDead(resolveStorytellerChoice(asked, choice.id, 'false'), 'spy'),
  ).toBe(false)
})

it('a poisoned Spy is a Minion to the Virgin', () => {
  const state = nominateVirgin(poison(seat(roles, 'day'), 'spy'))
  expect(state.pendingStorytellerChoices).toEqual([])
  expect(isDead(state, 'spy')).toBe(false)
})

it('the Empath next to the Spy learns 1 or 0', () => {
  const night = setEnginePhase(
    seat(['empath', 'spy', 'sage', 'vigormortis', 'artist'], 'setup'),
    'first_night',
  )
  const [choice] = night.pendingStorytellerChoices
  expect(Object.values(choice.candidateLabels ?? {})).toEqual([
    'You have 1 evil alive neighbors.',
    'You have 0 evil alive neighbors.',
  ])
})

const look = (state: EngineState) =>
  applyRoleAbility(state, 'spy', { kind: 'view_grimoire' })

it('the Spy sees every character, and who is dead or poisoned', () => {
  const night = poison(kill(seat(roles), 'sage'), 'artist')
  const { fragments } = look(night).pendingInformation[0]
  expect(
    fragments.flatMap((part) => (part.kind === 'role' ? [part.roleId] : [])),
  ).toEqual(roles)
  expect(fragments).toContainEqual({ kind: 'text', text: ' (dead). ' })
  expect(fragments).toContainEqual({ kind: 'text', text: ' (poisoned). ' })
})

it('a poisoned Spy isn’t given the true Grimoire', () => {
  const state = look(poison(seat(roles), 'spy'))
  expect(state.pendingInformation).toEqual([])
  expect(state.storytellerNotices).toHaveLength(1)
})
