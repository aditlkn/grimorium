import { hasStaticStatusEffect } from '../../derived'
import { isGoodRoleId } from '../../roleHelpers'
import { isPlayerTrulyAlive } from '../../state'
import type { TimedStatusEffect } from '../../types'
import type { EngineRoleDefinition } from '../types'

export const philosopherRole: EngineRoleDefinition = {
  id: 'philosopher',
  roleTeam: 'townsfolk',
  abilityUsage: [
    {
      abilityId: 'choose_ability',
      actionKind: 'choose_ability',
      cadence: 'once_per_game',
      consumeWhen: 'on_attempt',
      allowedWhile: 'alive_only',
      malfunctionPolicy: 'fail_closed',
    },
  ],
  /** Whoever has the chosen character is drunk while this ability works. */
  getDynamicStatusEffects: ({ state, player }) => {
    const gained = player.gainedAbility
    if (
      gained?.heldAs !== player.roleId ||
      !isPlayerTrulyAlive(player) ||
      hasStaticStatusEffect(state, player.id, 'poisoned') ||
      hasStaticStatusEffect(state, player.id, 'drunk')
    ) {
      return []
    }

    return state.players
      .filter(({ id, roleId }) => id !== player.id && roleId === gained.roleId)
      .map(
        ({ id }) =>
          ({
            id: `philosopher:${player.id}:${id}:drunk`,
            type: 'drunk',
            targetPlayerId: id,
            sourcePlayerId: player.id,
            sourceRoleId: player.roleId,
            reason: 'The Philosopher gained this ability.',
          }) satisfies TimedStatusEffect,
      )
  },
  performAbility: ({ state, player }, action) => {
    if (
      action.kind !== 'choose_ability' ||
      typeof action.roleId !== 'string' ||
      action.roleId === player.roleId ||
      !isGoodRoleId(action.roleId)
    ) {
      return state
    }

    return {
      id: `philosopher:${player.id}:${action.roleId}`,
      kind: 'gain_ability',
      playerId: player.id,
      roleId: action.roleId,
    }
  },
}
