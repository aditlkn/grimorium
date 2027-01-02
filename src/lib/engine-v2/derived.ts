import { getPlayer, isPlayerTrulyAlive, type EngineState } from './state'
import type { AbilityOverride, TimedStatusEffect } from './types'
import { getActingPlayers } from './roles/gained'
import { getEngineRoleDefinition } from './roles/registry'

export function getDynamicAbilityOverrides(state: EngineState): AbilityOverride[] {
  return state.players.flatMap(getActingPlayers).flatMap((player) => {
    const definition = getEngineRoleDefinition(player.roleId)
    if (!definition?.getDynamicAbilityOverrides) return []
    return definition.getDynamicAbilityOverrides({ state, player })
  })
}

export function getEffectiveAbilityOverrides(state: EngineState): AbilityOverride[] {
  return [...state.abilityOverrides, ...getDynamicAbilityOverrides(state)]
}

export function getDynamicStatusEffects(state: EngineState): TimedStatusEffect[] {
  return state.players.flatMap(getActingPlayers).flatMap((player) => {
    const definition = getEngineRoleDefinition(player.roleId)
    if (!definition?.getDynamicStatusEffects) return []
    return definition.getDynamicStatusEffects({ state, player })
  })
}

/** Leaves out effects that ended along with the ability that caused them. */
function getLastingStatusEffects(state: EngineState): TimedStatusEffect[] {
  const unconditional = state.statusEffects.filter(
    ({ lastsWhile }) => !lastsWhile,
  )
  if (unconditional.length === state.statusEffects.length) return unconditional

  // Two players can poison each other, so neither is checked against the other.
  const base = { ...state, statusEffects: unconditional }
  return state.statusEffects.filter(({ lastsWhile }) => {
    if (!lastsWhile) return true

    const source = getPlayer(base, lastsWhile.playerId)
    return (
      source?.roleId === lastsWhile.roleId &&
      state.nightSequence === lastsWhile.nightSequence &&
      !hasEffectiveStatusEffect(base, source.id, 'poisoned') &&
      !hasEffectiveStatusEffect(base, source.id, 'drunk') &&
      (isPlayerTrulyAlive(source) ||
        getEffectiveAbilityOverrides(base).some(
          (override) =>
            override.playerId === source.id && override.allowWhileDead,
        ))
    )
  })
}

export function getEffectiveStatusEffects(state: EngineState): TimedStatusEffect[] {
  return [...getLastingStatusEffects(state), ...getDynamicStatusEffects(state)]
}

export function hasEffectiveStatusEffect(
  state: EngineState,
  playerId: string,
  type: TimedStatusEffect['type'],
): boolean {
  return getEffectiveStatusEffects(state).some(
    (effect) => effect.targetPlayerId === playerId && effect.type === type,
  )
}

export function hasStaticStatusEffect(
  state: EngineState,
  playerId: string,
  type: TimedStatusEffect['type'],
): boolean {
  return getLastingStatusEffects(state).some(
    (effect) => effect.targetPlayerId === playerId && effect.type === type,
  )
}
