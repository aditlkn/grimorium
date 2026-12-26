import { describe, expect, it } from 'vitest'
import { generatePairwiseRoleCases } from '../testing/interactionMatrix'
import {
  hasInteractionDriver,
  runInteractionCase,
} from './interactionScenarios'

describe('interaction matrix smoke', () => {
  const cases = generatePairwiseRoleCases('full').filter(hasInteractionDriver)

  it('has executable interaction cases', () => {
    expect(cases.length).toBeGreaterThan(0)
  })

  for (const testCase of cases) {
    it(`exercises ${testCase.id}`, () => runInteractionCase(testCase))
  }
})
