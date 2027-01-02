import { expect, it } from 'vitest'
import { applyRoleAbility, setEnginePhase } from '../../engine-v2'
import { seat } from './table'

const visit = {
  kind: 'learn_statements',
  firstStatement: 'The Demon sits next to you.',
  secondStatement: 'The Witch is alive.',
}

it('the Savant learns two statements once a day', () => {
  const night = seat(['savant', 'artist', 'sage', 'witch', 'vortox'])
  expect(applyRoleAbility(night, 'savant', visit).pendingInformation).toEqual(
    [],
  )

  const day = setEnginePhase(night, 'day')
  const visited = applyRoleAbility(day, 'savant', visit)
  expect(visited.pendingInformation).toHaveLength(1)
  expect(
    applyRoleAbility(visited, 'savant', visit).pendingInformation,
  ).toHaveLength(1)

  const nextDay = setEnginePhase(setEnginePhase(visited, 'other_night'), 'day')
  expect(
    applyRoleAbility(nextDay, 'savant', visit).pendingInformation,
  ).toHaveLength(2)
})
