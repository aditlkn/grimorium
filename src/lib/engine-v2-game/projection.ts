import { getEffectiveStatusEffects } from '../engine-v2/derived'
import { getActingPlayers } from '../engine-v2/roles/gained'
import { getEngineRoleDefinition } from '../engine-v2/roles/registry'
import type { EngineReminder } from '../engine-v2/roles/types'
import { appearsDeadToTown, type EngineState } from '../engine-v2/state'
import type { EnginePlayer } from '../engine-v2/types'
import { getRole } from '../roles'
import type { EffectInstance, PlayerState } from '../types'
import { isRoleChange } from './packets'

/** Recorded when they were shown, so they're carried over from then on. */
const LASTING_MARKERS = ['shown_right', 'shown_wrong']

/** The character on a player's card, which the Drunk believes in. */
export function getBelievedRoleId(player: EnginePlayer): string {
  return player.roleId === 'drunk' && player.gainedAbility
    ? player.gainedAbility.roleId
    : player.roleId
}

function getReminders(state: EngineState): EngineReminder[] {
  return state.players.flatMap(getActingPlayers).flatMap((player) => {
    const definition = getEngineRoleDefinition(player.roleId)
    if (definition?.getReminders) {
      return definition.getReminders({ state, player })
    }
    return (getRole(player.roleId)?.initialEffects ?? []).map(
      ({ type, data }) => ({ playerId: player.id, type, data }),
    )
  })
}

function getStatuses(state: EngineState): EngineReminder[] {
  const seen = new Set<string>()
  return getEffectiveStatusEffects(state).flatMap(
    ({ type, targetPlayerId, sourceRoleId }) => {
      const key = `${type}:${targetPlayerId}:${sourceRoleId}`
      if (seen.has(key)) return []
      seen.add(key)
      return [
        {
          playerId: targetPlayerId,
          type,
          data: sourceRoleId === 'drunk' ? { actualRole: 'drunk' } : undefined,
        },
      ]
    },
  )
}

/** Players as the rest of the app knows them, worked out from engine v2. */
export function projectPlayers(
  state: EngineState,
  previous: PlayerState[],
): PlayerState[] {
  const everyReminder = [...getStatuses(state), ...getReminders(state)]

  return state.players.map((player) => {
    const before = previous.find(({ id }) => id === player.id)
    const isDead = appearsDeadToTown(player)
    const hasNewRole = state.pendingInformation.some(
      (packet) => packet.playerId === player.id && isRoleChange(packet),
    )

    const effects: Omit<EffectInstance, 'id'>[] = [
      ...(isDead ? [{ type: 'dead' }] : []),
      ...(isDead && state.day.ghostVotesSpentByPlayerId[player.id]
        ? [{ type: 'used_dead_vote' }]
        : []),
      ...(hasNewRole ? [{ type: 'pending_role_reveal' }] : []),
      ...everyReminder
        .filter(({ playerId }) => playerId === player.id)
        .map(({ type, data }) => ({ type, data })),
      ...(before?.effects ?? []).filter(({ type }) =>
        LASTING_MARKERS.includes(type),
      ),
    ]

    return {
      ...before,
      id: player.id,
      name: player.name,
      roleId: getBelievedRoleId(player),
      currentAlignment: player.alignment,
      effects: effects.map((effect, index) => ({
        ...effect,
        id: `${player.id}:${effect.type}:${index}`,
        expiresAt: 'never',
      })),
    }
  })
}
