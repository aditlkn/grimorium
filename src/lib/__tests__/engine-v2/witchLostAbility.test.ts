import { expect, it } from 'vitest'
import {
  applyRoleAbility,
  setEnginePhase,
  startNomination,
  type EngineState,
} from '../../engine-v2'
import { isDead, kill, poison, seat } from './table'

const cursed = applyRoleAbility(
  seat(['artist', 'sage', 'oracle', 'witch', 'vortox']),
  'witch',
  { kind: 'curse', targetPlayerId: 'artist' },
)
const artistNominates = (state: EngineState) =>
  startNomination(setEnginePhase(state, 'day'), {
    nominatorId: 'artist',
    nomineeId: 'vortox',
  })

it('the curse works while the Witch does', () => {
  expect(isDead(artistNominates(cursed), 'artist')).toBe(true)
})

it('the curse ends when the Witch dies', () => {
  expect(isDead(artistNominates(kill(cursed, 'witch')), 'artist')).toBe(false)
})

it('the curse ends when the Witch is poisoned', () => {
  expect(isDead(artistNominates(poison(cursed, 'witch')), 'artist')).toBe(false)
})

it('the curse ends with three players left alive', () => {
  const three = kill(kill(cursed, 'sage'), 'oracle')
  expect(isDead(artistNominates(three), 'artist')).toBe(false)
})
