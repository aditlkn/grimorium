import { createLethalIntent } from '../../intents'
import { hasStaticStatusEffect } from '../../derived'
import { getResolvedRoleTeam } from '../../roleMetadata'
import { getPlayer, isPlayerTrulyAlive, type EngineState } from '../../state'
import type { EnginePlayer, TimedStatusEffect } from '../../types'
import type { EngineRoleDefinition } from '../types'

/** The nearest Townsfolk on each side, dead or alive. */
function getTownsfolkNeighbors(
  { players }: EngineState,
  playerId: string,
): EnginePlayer[] {
  const seat = players.findIndex(({ id }) => id === playerId)
  const clockwise = [...players.slice(seat + 1), ...players.slice(0, seat)]
  const isTownsfolk = ({ roleId }: EnginePlayer) =>
    getResolvedRoleTeam(roleId) === 'townsfolk'

  const right = clockwise.find(isTownsfolk)
  const left = [...clockwise].reverse().find(isTownsfolk)
  return [...new Set([left, right])].filter((player) => player !== undefined)
}

export const noDashiiRole: EngineRoleDefinition = {
  id: 'no_dashii',
  roleTeam: 'demon',
  abilityUsage: [
    {
      abilityId: 'kill',
      actionKind: 'kill',
      cadence: 'once_per_night',
      consumeWhen: 'on_attempt',
      allowedWhile: 'alive_only',
      malfunctionPolicy: 'fail_closed',
    },
  ],
  getDynamicStatusEffects: ({ state, player }) => {
    if (
      !isPlayerTrulyAlive(player) ||
      hasStaticStatusEffect(state, player.id, 'poisoned') ||
      hasStaticStatusEffect(state, player.id, 'drunk')
    ) {
      return []
    }

    return getTownsfolkNeighbors(state, player.id).map(
      (neighbor) =>
        ({
          id: `no_dashii:${player.id}:${neighbor.id}:poisoned`,
          type: 'poisoned',
          targetPlayerId: neighbor.id,
          sourcePlayerId: player.id,
          sourceRoleId: player.roleId,
          reason: 'Nearest Townsfolk to the No Dashii.',
        }) satisfies TimedStatusEffect,
    )
  },
  performAbility: ({ state, player }, action) => {
    if (action.kind !== 'kill' || typeof action.targetPlayerId !== 'string') {
      return state
    }

    const target = getPlayer(state, action.targetPlayerId)
    if (!target) return state

    return {
      id: `no_dashii:${player.id}:${target.id}:${state.events.length}`,
      kind: 'lethal',
      intent: createLethalIntent({
        kind: 'attack',
        sourcePlayerId: player.id,
        targetPlayerId: target.id,
        cause: 'demon_attack',
        phase: state.phase,
        reason: 'No Dashii attack',
      }),
    }
  },
}
