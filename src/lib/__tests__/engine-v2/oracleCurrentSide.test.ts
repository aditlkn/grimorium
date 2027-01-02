import { expect, it } from 'vitest'
import { applyRoleAbility, changePlayerAlignment } from '../../engine-v2'
import { kill, seat } from './table'

it('the Oracle counts a dead Artist who turned evil', () => {
  const evilArtist = changePlayerAlignment(
    seat(['artist', 'sage', 'dreamer', 'oracle', 'witch', 'vigormortis']),
    { playerId: 'artist', newAlignment: 'evil' },
  )
  const state = applyRoleAbility(kill(evilArtist, 'artist'), 'oracle', {
    kind: 'learn_dead_evil_count',
  })
  expect(state.pendingInformation[0].fragments).toContainEqual({
    kind: 'number',
    value: 1,
  })
})
