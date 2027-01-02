import { createInformationIntent, createRoleSelectionChoiceIntent } from '../../intents'
import {
  getInPlayRoleIdsForTeam,
  getResolvedRoleTeam,
  getScriptRoleIds,
} from '../../roleHelpers'
import { isPlayerMalfunctioning } from '../runtime'
import type {
  EngineRoleContext,
  EngineRoleDefinition,
  EngineRoleEntryTrigger,
  EngineRolePhaseTrigger,
} from '../types'

type PairSignalConfig = {
  id: string
  roleTeam: 'townsfolk'
  targetTeam: 'townsfolk' | 'outsider' | 'minion'
  title: string
  noTargetSummary: string
  roleChoiceTitle: string
  roleChoiceMessage: string
  decoyChoiceTitle: string
  decoyChoiceMessagePrefix: string
  packetTitle: string
  packetSummaryPrefix: string
}

function queueNoTargetInfo(playerId: string, title: string, summary: string, sourceRoleId: string) {
  return createInformationIntent({
    audience: 'player',
    playerId,
    title,
    summary,
    fragments: [{ kind: 'text', text: summary }],
    sourcePlayerId: playerId,
    sourceRoleId,
  })
}

function queueRoleSelection(
  playerId: string,
  sourceRoleId: string,
  config: PairSignalConfig,
  candidateRoleIds: string[],
) {
  return createRoleSelectionChoiceIntent({
    id: `${config.id}:${playerId}:shown-role`,
    resolutionMode: 'choice_required',
    title: config.roleChoiceTitle,
    message: config.roleChoiceMessage,
    sourcePlayerId: playerId,
    sourceRoleId,
    candidatePlayerIds: candidateRoleIds,
    candidateLabels: Object.fromEntries(candidateRoleIds.map((roleId) => [roleId, roleId])),
    onResolve: [
      {
        kind: 'queue_role_signal_decoy_choice',
        infoPlayerId: playerId,
        sourcePlayerId: playerId,
        sourceRoleId,
        roleChoiceTitle: config.roleChoiceTitle,
        roleChoiceMessage: config.roleChoiceMessage,
        decoyChoiceTitle: config.decoyChoiceTitle,
        decoyChoiceMessagePrefix: config.decoyChoiceMessagePrefix,
        packetTitle: config.packetTitle,
        packetSummaryPrefix: config.packetSummaryPrefix,
      },
    ],
  })
}

function createSignal(
  { state, player }: EngineRoleContext,
  config: PairSignalConfig,
) {
  if (isPlayerMalfunctioning(state, player.id)) {
    const roleIds = getScriptRoleIds(state).filter(
      (roleId) => getResolvedRoleTeam(roleId) === config.targetTeam,
    )
    return createRoleSelectionChoiceIntent({
      id: `${config.id}:${player.id}:shown-role`,
      resolutionMode: 'choice_required',
      title: config.roleChoiceTitle,
      message: 'This ability is malfunctioning. Choose any character to show.',
      sourcePlayerId: player.id,
      sourceRoleId: config.id,
      candidatePlayerIds: roleIds,
      candidateLabels: Object.fromEntries(
        roleIds.map((roleId) => [roleId, roleId]),
      ),
      onResolve: [
        {
          kind: 'queue_role_signal_any_players_choice',
          infoPlayerId: player.id,
          sourceRoleId: config.id,
          packetTitle: config.packetTitle,
          packetSummaryPrefix: config.packetSummaryPrefix,
        },
      ],
    })
  }

  const candidateRoleIds = getInPlayRoleIdsForTeam(state, config.targetTeam)
  if (candidateRoleIds.length === 0) {
    return queueNoTargetInfo(
      player.id,
      config.packetTitle,
      config.noTargetSummary,
      config.id,
    )
  }

  return queueRoleSelection(player.id, config.id, config, candidateRoleIds)
}

export function createPairedRoleSignalDefinition(
  config: PairSignalConfig,
): EngineRoleDefinition {
  return {
    id: config.id,
    roleTeam: config.roleTeam,
    shouldQueueNightAction: () => false,
    getPhaseTriggers: ({ player }): EngineRolePhaseTrigger[] => [
      {
        id: `${player.id}:${config.id}:first-night`,
        phases: ['first_night'],
        handle: (ctx) => createSignal(ctx, config),
      },
    ],
    getRoleEntryTriggers: ({ player }): EngineRoleEntryTrigger[] => [
      {
        id: `${player.id}:${config.id}:on-role-entered`,
        when: (_ctx, occurrence) =>
          occurrence.engineEvent?.type === 'player_role_changed' &&
          occurrence.engineEvent.newRoleId === config.id &&
          occurrence.engineEvent.previousRoleId !== config.id,
        handle: (ctx) => createSignal(ctx, config),
      },
    ],
  }
}
