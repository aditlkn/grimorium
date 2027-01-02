import { createLethalIntent } from '../../intents'
import { mayRegisterAsTeam } from '../../registration'
import { isDemonRoleId } from '../../roleMetadata'
import { getPlayer } from '../../state'
import {
  createAutomaticOutcomeNoticeIntent,
  createPlayerSelectionPromptIntent,
} from '../../storyteller'
import { hasUsedAbility } from '../runtime'
import type { EngineRoleDefinition } from '../types'

export const slayerRole: EngineRoleDefinition = {
  id: 'slayer',
  roleTeam: 'townsfolk',
  shouldQueueNightAction: () => false,
  abilityUsage: [
    {
      abilityId: 'slay',
      actionKind: 'slay',
      cadence: 'once_per_game',
      consumeWhen: 'on_attempt',
      allowedWhile: 'alive_only',
      malfunctionPolicy: 'fail_closed',
    },
  ],
  getReminders: ({ state, player }) =>
    hasUsedAbility(state, player.id, 'slay')
      ? []
      : [{ playerId: player.id, type: 'slayer_bullet' }],
  performAbility: ({ state, player }, action) => {
    const target =
      typeof action.targetPlayerId === 'string'
        ? getPlayer(state, action.targetPlayerId)
        : undefined
    if (!target) return state

    const id = `slayer:${player.id}:${target.id}:${state.events.length}`
    const source = { sourcePlayerId: player.id, sourceRoleId: player.roleId }
    const isHit =
      action.kind === 'slay_registered' ||
      (action.kind === 'slay' && isDemonRoleId(target.roleId))

    if (isHit) {
      return {
        id,
        kind: 'lethal',
        intent: createLethalIntent({
          kind: 'kill',
          sourcePlayerId: player.id,
          targetPlayerId: target.id,
          cause: 'role_ability',
          phase: state.phase,
          reason: 'Slain by the Slayer.',
        }),
      }
    }
    if (action.kind !== 'slay') return state

    if (mayRegisterAsTeam(state, target, 'demon')) {
      return createPlayerSelectionPromptIntent({
        id,
        resolutionMode: 'choice_required',
        title: 'Does the Slayer’s ability work?',
        message: `${target.name} may register as the Demon. If they do, they die.`,
        ...source,
        candidatePlayerIds: [target.id, 'nobody'],
        candidateLabels: {
          [target.id]: `${target.name} dies`,
          nobody: 'Nothing happens',
        },
        onResolve: [
          {
            kind: 'use_ability',
            playerId: player.id,
            actionKind: 'slay_registered',
          },
        ],
      })
    }

    return createAutomaticOutcomeNoticeIntent({
      id,
      title: 'Nothing happens',
      message: `${target.name} isn’t the Demon.`,
      playerIds: [player.id, target.id],
      ...source,
    })
  },
}
