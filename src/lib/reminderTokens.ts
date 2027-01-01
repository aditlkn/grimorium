import type { GameState, PlayerState } from './types'
import { hasEffect } from './types'
import { EFFECTS, getEffectType } from './effects'
import type { EffectDefinition, EffectType } from './effects'
import { getCurrentRole } from './identity'
import { getEffectTranslations, getRoleName, interpolate } from './i18n'
import type { Language } from './i18n'

export type ReminderToken = {
  id: string
  /** Who the token sits beside. */
  playerId: string
  type: EffectType
  icon: EffectDefinition['icon']
  /** A word or two, for the token itself. */
  label: string
  /** The same thing as a sentence: "Akshay is poisoned". */
  line: string
  description: string
}

const TYPE_ORDER: EffectType[] = [
  'nerf',
  'pending',
  'buff',
  'marker',
  'perception',
  'passive',
]

/** Every reminder token in the Grimoire, by seat, the most important first. */
export function getReminderTokens(
  state: GameState,
  language: Language,
): ReminderToken[] {
  const nameOf = (id?: string) =>
    state.players.find((player) => player.id === id)?.name

  const createToken = (
    effect: EffectDefinition,
    id: string,
    type: EffectType,
    holderId: string,
    details: { otherId?: string; roleId?: string; line?: string } = {},
  ): ReminderToken | null => {
    const player = nameOf(holderId)
    const other = nameOf(details.otherId)
    if (!player || (details.otherId && !other)) return null

    const words = getEffectTranslations(effect.id, language)
    return {
      id,
      playerId: holderId,
      type,
      icon: effect.icon,
      label: words.token ?? words.name,
      line: interpolate(words[details.line ?? 'tokenLine'], {
        player,
        other: other ?? '',
        role: details.roleId ? getRoleName(details.roleId, language) : '',
      }),
      description: words.tokenDescription ?? words.description,
    }
  }

  const getPlayerTokens = (player: PlayerState) => {
    const present = player.effects.map((instance) => {
      const effect = EFFECTS[instance.type as keyof typeof EFFECTS]
      const reminder = effect?.reminder
      if (!reminder || reminder.when === 'spent') return null
      const details = reminder.describe
        ? reminder.describe(instance, player)
        : {}
      if (!details) return null
      return createToken(
        effect,
        instance.id,
        reminder.type ?? getEffectType(instance, effect),
        details.holderId ?? player.id,
        details,
      )
    })

    // A dead player's ability is gone whether or not they used it.
    const initialEffects = hasEffect(player, 'dead')
      ? []
      : (getCurrentRole(player)?.initialEffects ?? [])
    const spent = initialEffects.map(({ type }) => {
      const effect = EFFECTS[type as keyof typeof EFFECTS]
      if (effect?.reminder?.when !== 'spent' || hasEffect(player, type)) {
        return null
      }
      return createToken(
        effect,
        `${player.id}-${type}-spent`,
        effect.reminder.type ?? 'marker',
        player.id,
      )
    })

    return [...present, ...spent]
  }

  const seen = new Set<string>()
  const tokens = state.players
    .flatMap(getPlayerTokens)
    .filter((token): token is ReminderToken => {
      if (!token) return false
      const key = `${token.playerId}:${token.line}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })

  return state.players.flatMap((player) =>
    tokens
      .filter((token) => token.playerId === player.id)
      .sort((a, b) => TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type)),
  )
}
