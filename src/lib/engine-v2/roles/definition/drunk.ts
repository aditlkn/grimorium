import { createRoleSelectionChoiceIntent } from '../../intents'
import { getResolvedRoleTeam, getScriptRoleIds } from '../../roleHelpers'
import type { EngineState } from '../../state'
import type { EnginePlayer } from '../../types'
import type { EngineRoleDefinition } from '../types'

function getBelievableRoleIds(state: EngineState): string[] {
  const inPlay = new Set(state.players.map(({ roleId }) => roleId))
  return getScriptRoleIds(state).filter(
    (roleId) =>
      getResolvedRoleTeam(roleId) === 'townsfolk' && !inPlay.has(roleId),
  )
}

function askWhatTheyBelieve(state: EngineState, player: EnginePlayer) {
  const roleIds = getBelievableRoleIds(state)

  return createRoleSelectionChoiceIntent({
    id: `drunk:${player.id}:believes`,
    resolutionMode: 'choice_required',
    title: 'Choose who the Drunk thinks they are',
    message: `${player.name} is the Drunk. Choose the Townsfolk they think they are.`,
    sourcePlayerId: player.id,
    sourceRoleId: 'drunk',
    candidatePlayerIds: roleIds,
    candidateLabels: Object.fromEntries(
      roleIds.map((roleId) => [roleId, roleId]),
    ),
    onResolve: [
      { kind: 'use_ability', playerId: player.id, actionKind: 'believe' },
    ],
  })
}

/** Holds the ability of the character they think they are, but never sober. */
export const drunkRole: EngineRoleDefinition = {
  id: 'drunk',
  roleTeam: 'outsider',
  passiveMalfunctionPolicy: 'suppressed_passive',
  shouldQueueNightAction: () => false,
  getDynamicStatusEffects: ({ player }) => [
    {
      id: `drunk:${player.id}`,
      type: 'drunk',
      targetPlayerId: player.id,
      sourcePlayerId: player.id,
      sourceRoleId: 'drunk',
      reason: 'The Drunk is always drunk.',
    },
  ],
  getPhaseTriggers: ({ player }) => [
    {
      id: `${player.id}:drunk-first-night`,
      phases: ['first_night'],
      when: (ctx) => ctx.player.gainedAbility?.heldAs !== 'drunk',
      handle: (ctx) => askWhatTheyBelieve(ctx.state, ctx.player),
    },
  ],
  getRoleEntryTriggers: ({ player }) => [
    {
      id: `${player.id}:became-drunk`,
      when: (_ctx, { engineEvent }) =>
        engineEvent?.type === 'player_role_changed' &&
        engineEvent.newRoleId === 'drunk',
      handle: (ctx) => askWhatTheyBelieve(ctx.state, ctx.player),
    },
  ],
  performAbility: ({ state, player }, action) => {
    if (
      action.kind !== 'believe' ||
      typeof action.targetPlayerId !== 'string' ||
      getResolvedRoleTeam(action.targetPlayerId) !== 'townsfolk'
    ) {
      return state
    }

    return {
      id: `drunk:${player.id}:${action.targetPlayerId}`,
      kind: 'gain_ability',
      playerId: player.id,
      roleId: action.targetPlayerId,
    }
  },
}
