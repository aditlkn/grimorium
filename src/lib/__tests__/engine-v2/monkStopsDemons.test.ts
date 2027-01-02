import { expect, it } from 'vitest'
import { applyRoleAbility } from '../../engine-v2'
import { isDead, seat } from './table'

it.each(['vortox', 'vigormortis'])('the Monk stops the %s', (demon) => {
  const game = seat(['artist', 'sage', 'monk', 'witch', demon])
  const attack = { kind: 'kill', targetPlayerId: 'artist' }
  const guarded = applyRoleAbility(game, 'monk', {
    kind: 'protect',
    targetPlayerId: 'artist',
  })

  expect(isDead(applyRoleAbility(game, demon, attack), 'artist')).toBe(true)
  expect(isDead(applyRoleAbility(guarded, demon, attack), 'artist')).toBe(false)
})
