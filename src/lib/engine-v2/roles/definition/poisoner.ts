import { createTimedStatusIntent } from '../../intents'
import { getPlayer } from '../../state'
import type { EngineRoleDefinition } from '../types'

export const poisonerRole: EngineRoleDefinition = {
  id: 'poisoner',
  roleTeam: 'minion',
  abilityUsage: [
    {
      abilityId: 'poison',
      actionKind: 'poison',
      cadence: 'once_per_night',
      consumeWhen: 'on_attempt',
      allowedWhile: 'alive_only',
      malfunctionPolicy: 'fail_closed',
    },
  ],
  performAbility: ({ state, player }, action) => {
    if (
      action.kind !== 'poison' ||
      typeof action.targetPlayerId !== 'string' ||
      !getPlayer(state, action.targetPlayerId)
    ) {
      return state
    }

    return createTimedStatusIntent({
      type: 'poisoned',
      targetPlayerId: action.targetPlayerId,
      sourcePlayerId: player.id,
      sourceRoleId: player.roleId,
      reason: 'Poisoned by the Poisoner.',
      lastsWhile: {
        playerId: player.id,
        roleId: player.roleId,
        nightSequence: state.nightSequence,
      },
      expiresAt: { mode: 'phase', phase: 'other_night' },
    })
  },
}
