import { expect, it } from 'vitest'
import { applyRoleAbility } from '../../engine-v2'
import { kill, seat } from './table'

it('the Fortune Teller can choose a dead player', () => {
  const night = kill(
    seat(['fortune_teller', 'artist', 'sage', 'witch', 'imp']),
    'artist',
  )
  const { pendingInformation } = applyRoleAbility(night, 'fortune_teller', {
    kind: 'read_fortune',
    firstPlayerId: 'artist',
    secondPlayerId: 'imp',
  })
  expect(pendingInformation[0]?.fragments).toContainEqual({
    kind: 'boolean',
    value: true,
  })
})
