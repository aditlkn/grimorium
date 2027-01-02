import { expect, it, vi } from 'vitest'
import { startNight } from '../../game'
import { getRole } from '../../roles'
import type { RoleDefinition } from '../../roles/types'
import { getCurrentState } from '../../types'
import { deal, firstDay, give, player } from './play'
import { openScreen } from './screen'

vi.mock('react', async (load) =>
  (await import('./screen')).steppable(await load<object>()),
)

/** The good and evil characters offered after the Dreamer chooses `target`. */
const offered = (demon: string, target: string) => {
  const game = give(
    startNight(firstDay(deal('dreamer', 'artist', 'oracle', 'witch', demon))),
    'dreamer',
    'poisoned',
  )
  const turn = openScreen(getRole('dreamer')!.NightAction!, {
    game,
    state: getCurrentState(game),
    player: player(game, 'dreamer'),
    onComplete: () => {},
  } as never)
  const list = () =>
    turn.part<{ roles: RoleDefinition[] }>('roles').roles.map(({ id }) => id)

  turn.pick(player(game, target).id)
  turn.next()
  const good = list()
  turn.pick('sage')
  turn.next()
  return [...good, ...list()]
}

it.each(['artist', 'witch'])(
  'the %s can’t be shown as their own character',
  (target) => {
    expect(offered('vortox', target)).not.toContain(target)
  },
)

it('without a Vortox a poisoned Dreamer can be shown anything', () => {
  expect(offered('no_dashii', 'artist')).toContain('artist')
})
