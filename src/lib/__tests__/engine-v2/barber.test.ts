import { expect, it } from 'vitest'
import { applyRoleAbility, getPlayer, setEnginePhase } from '../../engine-v2'
import { kill, poison, seat, toWake } from './table'

const game = seat(['artist', 'barber', 'klutz', 'oracle', 'witch', 'vortox'])
const swap = {
  kind: 'swap',
  firstPlayerId: 'artist',
  secondPlayerId: 'witch',
}

it('the Demon kills the Barber, then swaps two characters', () => {
  expect(toWake(game)).not.toContain('barber')

  const killed = applyRoleAbility(game, 'vortox', {
    kind: 'kill',
    targetPlayerId: 'barber',
  })
  expect(toWake(killed)).toContain('barber')

  const swapped = applyRoleAbility(killed, 'barber', swap)
  expect(getPlayer(swapped, 'artist')).toMatchObject({
    roleId: 'witch',
    alignment: 'good',
  })
  expect(getPlayer(swapped, 'witch')).toMatchObject({
    roleId: 'artist',
    alignment: 'evil',
  })
  expect(toWake(swapped)).not.toContain('barber')
})

it('comes after the Demon when the Barber was executed that day', () => {
  const day = setEnginePhase(game, 'day')
  const night = setEnginePhase(kill(day, 'barber'), 'other_night')
  expect(toWake(night).indexOf('barber')).toBeGreaterThan(
    toWake(night).indexOf('vortox'),
  )
})

it('the Demon may decline, and the chance ends at dawn', () => {
  const killed = kill(game, 'barber')
  expect(
    toWake(applyRoleAbility(killed, 'barber', { kind: 'swap' })),
  ).not.toContain('barber')
  const nextNight = setEnginePhase(setEnginePhase(killed, 'day'), 'other_night')
  expect(toWake(nextNight)).not.toContain('barber')
})

it('nothing happens if the Barber was poisoned', () => {
  expect(toWake(kill(poison(game, 'barber'), 'barber'))).not.toContain('barber')
})
