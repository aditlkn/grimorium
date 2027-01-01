import { describe, expect, it } from 'vitest'
import { getRole } from '.'
import { getScript } from '../scripts'

const LANGUAGES = ['en', 'es'] as const

describe('Trouble Brewing character guides', () => {
  it.each(getScript('trouble-brewing')!.roles)('covers %s', (roleId) => {
    const guide = getRole(roleId)?.guide
    expect(guide?.scenarios.length).toBeGreaterThanOrEqual(3)

    for (const { seats, text } of guide!.scenarios) {
      // The person reading is in every picture, as this character.
      const you = seats.filter((seat) => !seat.name)
      expect(you.map((seat) => seat.roleId)).toEqual([roleId])
      const names = seats.map((seat) => seat.name)
      expect(new Set(names).size).toBe(names.length)

      for (const seat of seats) {
        if (seat.roleId === 'drunk') expect(seat.believes).toBeDefined()
        expect(getRole(seat.roleId)).toBeDefined()
      }
      for (const language of LANGUAGES) {
        for (const part of Object.values(text[language])) {
          expect(part.trim()).not.toBe('')
        }
      }
    }
    expect(guide!.tips.en).toHaveLength(guide!.tips.es.length)
  })
})
