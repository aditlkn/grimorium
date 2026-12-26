import { describe, expect, it } from 'vitest'
import { generatePairwiseRoleCases } from '../testing/interactionMatrix'
import {
  hasInteractionDriver,
  runInteractionCase,
  runPoisonedMonkScenario,
} from './interactionScenarios'

describe('interaction matrix', () => {
  const cases = generatePairwiseRoleCases('full')
  const supported = cases.filter(hasInteractionDriver)
  const unsupported = cases.filter(
    (testCase) => !hasInteractionDriver(testCase),
  )

  it('tracks both executable and not-yet-implemented combinations', () => {
    expect(supported.length).toBeGreaterThan(0)
    expect(unsupported.length).toBeGreaterThan(0)
  })

  for (const testCase of supported) {
    it(`exercises ${testCase.id}`, () => runInteractionCase(testCase))
  }

  for (const testCase of unsupported) {
    it.skip(`interaction driver not implemented: ${testCase.id}`, () => {})
  }

  it('allows an Imp kill when the Monk is poisoned', () => {
    expect(runPoisonedMonkScenario('monk')).toBe(true)
  })

  it('keeps Monk protection when the target, not the Monk, is poisoned', () => {
    expect(runPoisonedMonkScenario('villager')).toBe(false)
  })
})
