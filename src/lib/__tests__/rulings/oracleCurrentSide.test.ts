import { expect, it } from 'vitest'
import {
  countDeadEvilPlayers,
  playersShareAlignment,
} from '../../roles/definition/sects-and-violets/helpers'
import { getCurrentState } from '../../types'
import { become, deal, execute, firstDay, player } from './play'

const evilArtist = () =>
  become(
    firstDay(
      deal('witch', 'pit_hag', 'oracle', 'seamstress', 'sage', 'vortox'),
    ),
    { witch: { newRoleId: 'artist', newAlignment: 'evil' } },
  )

it('the Oracle counts a dead evil Artist', () => {
  const game = execute(evilArtist(), 'witch')
  expect(
    countDeadEvilPlayers(getCurrentState(game), player(game, 'oracle')),
  ).toBe(1)
})

it('the Seamstress learns an evil Artist and the Demon are on the same side', () => {
  const game = evilArtist()
  expect(
    playersShareAlignment(
      getCurrentState(game),
      player(game, 'seamstress'),
      player(game, 'witch').id,
      player(game, 'vortox').id,
    ),
  ).toBe(true)
})
