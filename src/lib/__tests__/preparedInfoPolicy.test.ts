import { describe, expect, it } from 'vitest'
import { canReusePreparedInfo } from '../roles/runtime-helpers'

describe('prepared information policy', () => {
  it('reuses results only when the recorded policy is unchanged', () => {
    for (const mode of [null, 'malfunction', 'vortox'] as const) {
      expect(canReusePreparedInfo({ falseInfoMode: mode }, mode)).toBe(true)
    }
    expect(canReusePreparedInfo({ malfunctioned: true, falseInfoMode: 'malfunction' }, 'vortox')).toBe(false)
    expect(canReusePreparedInfo({ malfunctioned: true, falseInfoMode: 'vortox' }, 'malfunction')).toBe(false)
    expect(canReusePreparedInfo({ falseInfoMode: null }, 'vortox')).toBe(false)
    expect(canReusePreparedInfo({ falseInfoMode: 'vortox' }, null)).toBe(false)
  })

  it('rechecks legacy false-information preparations with unknown policy', () => {
    expect(canReusePreparedInfo({ malfunctioned: true }, 'malfunction')).toBe(false)
    expect(canReusePreparedInfo({ malfunctioned: true }, 'vortox')).toBe(false)
    expect(canReusePreparedInfo({}, null)).toBe(true)
    expect(canReusePreparedInfo(null, null)).toBe(false)
  })
})
