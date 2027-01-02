import { applyRegistrations } from '../registration'
import { getPlayer, isPlayerTrulyAlive, type EngineState } from '../state'
import { getEffectiveAbilityOverrides, hasEffectiveStatusEffect } from '../derived'
import { resolveEngineIntent, resolveEngineIntents } from '../intents'
import { refreshNightInformation } from '../roleTriggers'
import type {
  AbilityAllowedWhile,
  AbilityOverride,
  AbilityUsagePolicy,
  DefensiveModifier,
  EngineEvent,
  EnginePlayer,
} from '../types'
import { getResolvedRoleTeam } from '../roleMetadata'
import { getEngineRoleDefinition } from './registry'
import { getActingPlayers } from './gained'
import type { EngineRoleAction, EngineRoleResult } from './types'

export function getDynamicRoleModifiers(state: EngineState): DefensiveModifier[] {
  return state.players.flatMap(getActingPlayers).flatMap((player) => {
    const definition = getEngineRoleDefinition(player.roleId)
    if (!definition?.getDynamicModifiers) return []
    return definition.getDynamicModifiers({ state, player })
  })
}

export function isRoleActive(state: EngineState, playerId: string): boolean {
  const player = getPlayer(state, playerId)
  if (!player) return false
  return isPlayerTrulyAlive(player) && !isPlayerMalfunctioning(state, player.id)
}

export function isRolePassiveActive(state: EngineState, playerId: string): boolean {
  const player = getPlayer(state, playerId)
  if (!player) {
    return false
  }

  const definition = getEngineRoleDefinition(player.roleId)
  if (!isPlayerTrulyAlive(player)) {
    return false
  }

  if (
    definition?.passiveMalfunctionPolicy === 'suppressed_passive' &&
    isPlayerMalfunctioning(state, player.id)
  ) {
    return false
  }

  return true
}

export function isPlayerMalfunctioning(state: EngineState, playerId: string): boolean {
  return (
    hasEffectiveStatusEffect(state, playerId, 'poisoned') ||
    hasEffectiveStatusEffect(state, playerId, 'drunk')
  )
}

/** Whether what this player learns has to be false, poisoned or not. */
export function mustLearnFalseInformation(
  state: EngineState,
  playerId: string,
): boolean {
  const learner = getPlayer(state, playerId)
  if (!learner || getResolvedRoleTeam(learner.roleId) !== 'townsfolk') {
    return false
  }

  return state.players.some((player) =>
    getEngineRoleDefinition(player.roleId)?.forcesFalseInformation?.({
      state,
      player,
    }),
  )
}

function canResolveUnderMalfunction(
  policy: AbilityUsagePolicy,
): boolean {
  return (
    policy.allowWhenMalfunctioning === true ||
    (policy.malfunctionPolicy !== undefined &&
      policy.malfunctionPolicy !== 'fail_closed')
  )
}

export function getAliveNeighbors(
  state: EngineState,
  playerId: string,
): [EnginePlayer | null, EnginePlayer | null] {
  const playerIndex = state.players.findIndex((player) => player.id === playerId)
  if (playerIndex === -1) return [null, null]

  let left: EnginePlayer | null = null
  for (let offset = 1; offset < state.players.length; offset += 1) {
    const index = (playerIndex - offset + state.players.length) % state.players.length
    const candidate = state.players[index]
    if (candidate.id !== playerId && isPlayerTrulyAlive(candidate)) {
      left = candidate
      break
    }
  }

  let right: EnginePlayer | null = null
  for (let offset = 1; offset < state.players.length; offset += 1) {
    const index = (playerIndex + offset) % state.players.length
    const candidate = state.players[index]
    if (candidate.id !== playerId && isPlayerTrulyAlive(candidate)) {
      right = candidate
      break
    }
  }

  return [left, right]
}

function isNightPhase(phase: EngineState['phase']): boolean {
  return phase === 'first_night' || phase === 'other_night'
}

function getAbilityUsageKey(playerId: string, abilityId: string): string {
  return `${playerId}:${abilityId}`
}

function getMatchingAbilityOverrides(
  state: EngineState,
  playerId: string,
  abilityId: string,
): AbilityOverride[] {
  return getEffectiveAbilityOverrides(state).filter(
    (override) =>
      override.playerId === playerId &&
      (!override.abilityId || override.abilityId === abilityId),
  )
}

export function applyEngineRoleResult(
  state: EngineState,
  result: EngineRoleResult,
): EngineState {
  if (
    result &&
    typeof result === 'object' &&
    'baseState' in result &&
    'intents' in result
  ) {
    return resolveEngineIntents(result.baseState, result.intents)
  }

  if (Array.isArray(result)) {
    return resolveEngineIntents(state, result)
  }

  if (result && typeof result === 'object' && 'kind' in result && 'id' in result) {
    return resolveEngineIntent(state, result)
  }

  return result
}

/** Whether the player is still this character, sober, and alive or allowed to act dead. */
export function hasWorkingAbility(
  state: EngineState,
  playerId: string,
  roleId: string,
): boolean {
  const player = getPlayer(state, playerId)
  if (!player || player.roleId !== roleId) return false
  if (isPlayerMalfunctioning(state, playerId)) return false
  if (getEngineRoleDefinition(roleId)?.losesAbility?.({ state, player })) {
    return false
  }

  return (
    isPlayerTrulyAlive(player) ||
    getEffectiveAbilityOverrides(state).some(
      (override) => override.playerId === playerId && override.allowWhileDead,
    )
  )
}

function resolveAllowedWhile(
  state: EngineState,
  playerId: string,
  policy: AbilityUsagePolicy,
): AbilityAllowedWhile {
  const base = policy.allowedWhile ?? 'alive_only'
  const overrides = getMatchingAbilityOverrides(state, playerId, policy.abilityId)
  if (base === 'alive_only' && overrides.some((override) => override.allowWhileDead)) {
    return 'alive_or_dead'
  }
  return base
}

export function hasUsedAbility(
  state: EngineState,
  playerId: string,
  abilityId: string,
): boolean {
  return Boolean(state.abilityUsage[getAbilityUsageKey(playerId, abilityId)])
}

export function canUseAbility(
  state: EngineState,
  playerId: string,
  policy: AbilityUsagePolicy,
): boolean {
  const player = getPlayer(state, playerId)
  if (!player) {
    return false
  }

  if (
    getEngineRoleDefinition(player.roleId)?.losesAbility?.({ state, player })
  ) {
    return false
  }

  const overrides = getMatchingAbilityOverrides(state, playerId, policy.abilityId)
  if (overrides.some((override) => override.suppress)) {
    return false
  }

  const allowedWhile = resolveAllowedWhile(state, playerId, policy)
  const isAlive = isPlayerTrulyAlive(player)

  if (allowedWhile === 'alive_only' && !isAlive) {
    return false
  }

  if (allowedWhile === 'dead_only' && isAlive) {
    return false
  }

  if (policy.cadence === 'at_will') {
    return true
  }

  if (policy.cadence === 'once_per_day' && state.phase !== 'day') {
    return false
  }

  const usage = state.abilityUsage[getAbilityUsageKey(playerId, policy.abilityId)]
  if (!usage) {
    return true
  }

  if (policy.cadence === 'once_per_game') {
    return usage.useCount < 1
  }

  if (policy.cadence === 'once_per_night') {
    if (!isNightPhase(state.phase)) {
      return false
    }
    return usage.lastUsedNightSequence !== state.nightSequence
  }

  if (policy.cadence === 'once_per_day') {
    return usage.lastUsedDaySequence !== state.nightSequence
  }

  return usage.useCount < (policy.maxUses ?? 1)
}

export function recordAbilityUse(
  state: EngineState,
  playerId: string,
  policy: AbilityUsagePolicy,
): EngineState {
  const usageKey = getAbilityUsageKey(playerId, policy.abilityId)
  const previous = state.abilityUsage[usageKey]
  const nextUseCount = (previous?.useCount ?? 0) + 1
  const nextUsage = {
    useCount: nextUseCount,
    lastUsedNightSequence: isNightPhase(state.phase)
      ? state.nightSequence
      : previous?.lastUsedNightSequence,
    lastUsedDaySequence:
      state.phase === 'day'
        ? state.nightSequence
        : previous?.lastUsedDaySequence,
  }

  return {
    ...state,
    abilityUsage: {
      ...state.abilityUsage,
      [usageKey]: nextUsage,
    },
    events: [
      ...state.events,
      {
        type: 'ability_use_recorded',
        playerId,
        roleId: getPlayer(state, playerId)?.roleId ?? '',
        abilityId: policy.abilityId,
        actionKind: policy.actionKind,
        useCount: nextUseCount,
        cadence: policy.cadence,
      } satisfies EngineEvent,
    ],
  }
}

export function applyRoleAbility(
  state: EngineState,
  playerId: string,
  action: EngineRoleAction,
): EngineState {
  const self = getPlayer(state, playerId)
  if (!self) return state

  const player =
    getActingPlayers(self).find(({ roleId }) =>
      getEngineRoleDefinition(roleId)?.abilityUsage?.some(
        ({ actionKind }) => actionKind === action.kind,
      ),
    ) ?? self

  const definition = getEngineRoleDefinition(player.roleId)
  if (!definition?.performAbility) return state

  const policy = definition.abilityUsage?.find(
    (candidate) => candidate.actionKind === action.kind,
  )
  if (policy && !canUseAbility(state, playerId, policy)) {
    return state
  }

  const stateForExecution =
    policy && policy.consumeWhen === 'on_attempt'
      ? recordAbilityUse(state, playerId, policy)
      : state
  const currentPlayer = getPlayer(stateForExecution, playerId)
  if (!currentPlayer) {
    return state
  }

  if (
    policy &&
    !canResolveUnderMalfunction(policy) &&
    isPlayerMalfunctioning(stateForExecution, playerId)
  ) {
    return stateForExecution
  }

  const nextState = definition.performAbility(
    {
      state: stateForExecution,
      player: { ...currentPlayer, roleId: player.roleId },
    },
    action,
  )
  const resolvedState = applyEngineRoleResult(
    stateForExecution,
    applyRegistrations(
      {
        state: stateForExecution,
        player: { ...currentPlayer, roleId: player.roleId },
      },
      nextState,
      (ctx) => definition.performAbility?.(ctx, action) ?? ctx.state,
    ),
  )

  if (policy && policy.consumeWhen === 'on_success' && resolvedState !== stateForExecution) {
    return refreshNightInformation(
      recordAbilityUse(resolvedState, playerId, policy),
    )
  }

  return refreshNightInformation(resolvedState)
}
