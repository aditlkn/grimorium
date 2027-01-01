import { beforeEach, describe, expect, it } from 'vitest'
import '../roles'
import { EFFECTS } from '../effects'
import { getEffectTranslations } from '../i18n'
import { getReminderTokens } from '../reminderTokens'
import type { PlayerState } from '../types'
import {
  addEffectTo,
  makePlayer,
  makeState,
  resetPlayerCounter,
} from './helpers'

const lines = (...players: PlayerState[]) =>
  getReminderTokens(makeState({ players }), 'en').map(({ line }) => line)

const akshay = (roleId: string) =>
  makePlayer({ id: 'a', name: 'Akshay', roleId })
const priya = (roleId: string) => makePlayer({ id: 'p', name: 'Priya', roleId })

beforeEach(() => resetPlayerCounter())

describe('getReminderTokens', () => {
  it('puts each token into a plain sentence', () => {
    expect(
      lines(
        addEffectTo(akshay('empath'), 'poisoned'),
        addEffectTo(priya('chef'), 'red_herring', { fortuneTellerId: 'x' }),
      ),
    ).toEqual(['Akshay is poisoned', 'Priya is the Red Herring'])
  })

  it('tells the Drunk apart from someone who is drunk', () => {
    expect(
      lines(
        addEffectTo(akshay('monk'), 'drunk', { actualRole: 'drunk' }),
        addEffectTo(priya('chef'), 'drunk'),
      ),
    ).toEqual(['Akshay is the Drunk', 'Priya is drunk'])
  })

  it('leaves out what a character always has', () => {
    expect(
      lines(
        addEffectTo(akshay('soldier'), 'safe', { source: 'soldier' }),
        addEffectTo(priya('recluse'), 'misregister'),
      ),
    ).toEqual([])
    expect(
      lines(addEffectTo(akshay('soldier'), 'safe', { source: 'monk' })),
    ).toEqual(['Akshay is safe from the Demon'])
  })

  it("puts the Butler's token beside their master", () => {
    const [token, ...rest] = getReminderTokens(
      makeState({
        players: [
          addEffectTo(akshay('butler'), 'butler_master', { masterId: 'p' }),
          priya('chef'),
        ],
      }),
      'en',
    )
    expect(rest).toEqual([])
    expect(token).toMatchObject({
      playerId: 'p',
      label: 'Master',
      line: "Priya is Akshay's master",
    })
  })

  it('shows a one-time ability only once it is used', () => {
    expect(lines(addEffectTo(akshay('slayer'), 'slayer_bullet'))).toEqual([])
    expect(lines(akshay('slayer'))).toEqual([
      'Akshay has used their Slayer shot',
    ])
    expect(lines(addEffectTo(akshay('slayer'), 'dead'))).toEqual([])
  })

  it('puts the most important token first and drops repeats', () => {
    let player = addEffectTo(akshay('empath'), 'red_herring')
    player = addEffectTo(player, 'poisoned')
    player = addEffectTo(player, 'poisoned')
    expect(lines(player)).toEqual([
      'Akshay is poisoned',
      'Akshay is the Red Herring',
    ])
  })

  it('has words for every token in both languages', () => {
    for (const effect of Object.values(EFFECTS)) {
      if (!effect.reminder) continue
      for (const language of ['en', 'es'] as const) {
        const words = getEffectTranslations(effect.id, language)
        expect(words.token ?? words.name, effect.id).toBeTruthy()
        expect(words.tokenLine, effect.id).toContain('{player}')
        expect(words.tokenDescription ?? words.description).toBeTruthy()
      }
    }
  })
})
