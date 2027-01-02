import { expect, it } from 'vitest'
import {
  applyRoleAbility,
  changePlayerAlignment,
  getPlayer,
  resolveStorytellerChoice,
} from '../../engine-v2'
import { seat } from './table'

it('the Pit-Hag makes an Evil Twin, who gets a twin and both are told', () => {
  const evilArtist = changePlayerAlignment(
    seat(['artist', 'sage', 'oracle', 'pit_hag', 'vortox']),
    { playerId: 'artist', newAlignment: 'evil' },
  )
  const changed = applyRoleAbility(evilArtist, 'pit_hag', {
    kind: 'transform',
    targetPlayerId: 'artist',
    newRoleId: 'evil_twin',
  })

  const [choice] = changed.pendingStorytellerChoices
  expect(choice?.candidatePlayerIds).toEqual(['sage', 'oracle'])

  const linked = resolveStorytellerChoice(changed, choice.id, 'sage')
  expect(getPlayer(linked, 'artist')?.notes?.evilTwinCounterpartId).toBe('sage')
  expect(
    linked.pendingInformation
      .filter(({ sourceRoleId }) => sourceRoleId === 'evil_twin')
      .map(({ playerId }) => playerId),
  ).toEqual(['artist', 'sage'])
})
