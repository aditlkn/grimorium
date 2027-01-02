import { expect, it } from 'vitest'
import {
  applyRoleAbility,
  setEnginePhase,
  type EngineState,
} from '../../engine-v2'
import { seat } from './table'

const nightfall = () =>
  setEnginePhase(
    seat(
      ['empath', 'witch', 'klutz', 'sage', 'assassin', 'vigormortis', 'artist'],
      'day',
    ),
    'other_night',
  )

const empathNumbers = (state: EngineState) =>
  state.pendingInformation
    .filter(({ playerId }) => playerId === 'empath')
    .flatMap(({ fragments }) =>
      fragments.flatMap((part) => (part.kind === 'number' ? [part.value] : [])),
    )

const assassinate = (state: EngineState, targetPlayerId: string) =>
  applyRoleAbility(state, 'assassin', { kind: 'assassinate', targetPlayerId })

it('the Empath is told 0 when their only evil neighbour dies first', () => {
  const night = nightfall()
  expect(empathNumbers(night)).toEqual([1])
  expect(empathNumbers(assassinate(night, 'witch'))).toEqual([0])
})

it('nothing changes when it makes no difference', () => {
  const night = nightfall()
  expect(assassinate(night, 'sage').pendingInformation).toEqual(
    night.pendingInformation,
  )
})

it('information already given is not given again', () => {
  const night = nightfall()
  const given = { ...night, pendingInformation: [] }
  expect(empathNumbers(assassinate(given, 'witch'))).toEqual([])
})
