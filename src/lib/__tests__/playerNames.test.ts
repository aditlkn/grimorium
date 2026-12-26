import { describe, expect, it } from 'vitest'
import { findSameName } from '../playerNames'

describe('findSameName', () => {
  it('ignores capitals and surrounding spaces', () => {
    expect(findSameName('  aKSHAY ', ['Priya', 'Akshay'])).toBe('Akshay')
    expect(findSameName('akshay', [' Akshay  '])).toBe('Akshay')
  })

  it('ignores extra spaces between words', () => {
    expect(findSameName('Sam  K', ['sam k'])).toBe('sam k')
  })

  it('matches accented letters however they were typed', () => {
    expect(findSameName('JOSE\u0301', ['jos\u00e9'])).toBe('jos\u00e9')
  })

  it('allows names that are only similar', () => {
    expect(findSameName('Sam', ['Samuel', 'Sam K'])).toBeUndefined()
    expect(findSameName('Jose', ['José'])).toBeUndefined()
  })

  it('never matches blank names', () => {
    expect(findSameName('  ', ['', ' '])).toBeUndefined()
  })
})
