import { expect, it } from 'vitest'
import {
  applyRoleAbility,
  resolvePendingMadnessConsequence,
  setEnginePhase,
  startNomination,
} from '../../engine-v2'
import { isDead, seat } from './table'

it('a madness execution is the day’s one execution', () => {
  const day = setEnginePhase(
    seat(['mutant', 'artist', 'sage', 'oracle', 'witch', 'vortox']),
    'day',
  )
  const broken = applyRoleAbility(day, 'mutant', { kind: 'break_madness' })
  const executed = resolvePendingMadnessConsequence(broken, {
    pendingId: broken.pendingMadnessConsequences[0].id,
    mode: 'execute',
  })
  expect(isDead(executed, 'mutant')).toBe(true)

  const nominate = { nominatorId: 'artist', nomineeId: 'witch' }
  expect(startNomination(executed, nominate).day.nominations).toEqual([])

  const nextDay = setEnginePhase(setEnginePhase(executed, 'other_night'), 'day')
  expect(startNomination(nextDay, nominate).day.nominations).toHaveLength(1)
})
