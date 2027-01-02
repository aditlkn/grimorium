import {
  createAlignmentChangeIntent,
  createInformationIntent,
  createLethalIntent,
  createRoleChangeIntent,
} from '../../intents'
import { resolveLethalIntent } from '../../resolution'
import { getResolvedRoleTeam } from '../../roleMetadata'
import { getPlayer, type EngineState } from '../../state'
import type { EngineRoleDefinition } from '../types'

const JUMP_REASON = 'The Fang Gu jumped to this player.'

function hasJumped(state: EngineState): boolean {
  return state.events.some(
    (event) =>
      event.type === 'player_role_changed' && event.reason === JUMP_REASON,
  )
}

export const fangGuRole: EngineRoleDefinition = {
  id: 'fang_gu',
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
  performAbility: ({ state, player }, action) => {
    if (action.kind !== 'kill' || typeof action.targetPlayerId !== 'string') {
      return state
    }

    const target = getPlayer(state, action.targetPlayerId)
    if (!target) return state

    const attack = createLethalIntent({
      kind: 'attack',
      sourcePlayerId: player.id,
      targetPlayerId: target.id,
      cause: 'demon_attack',
      phase: state.phase,
      reason: 'Fang Gu attack',
    })
    const jumps =
      getResolvedRoleTeam(target.roleId) === 'outsider' &&
      !hasJumped(state) &&
      resolveLethalIntent(state, attack).outcome.kind === 'dead'

    if (!jumps) {
      return { id: attack.id, kind: 'lethal', intent: attack }
    }

    // The new Demon comes first, so that the game always has one.
    return [
      createRoleChangeIntent({
        playerId: target.id,
        newRoleId: 'fang_gu',
        reason: JUMP_REASON,
      }),
      createAlignmentChangeIntent({
        playerId: target.id,
        newAlignment: 'evil',
        reason: JUMP_REASON,
      }),
      {
        id: `fang_gu:${player.id}:dies-instead:${state.events.length}`,
        kind: 'lethal',
        intent: createLethalIntent({
          kind: 'kill',
          sourcePlayerId: player.id,
          targetPlayerId: player.id,
          cause: 'role_ability',
          phase: state.phase,
          reason: 'The Fang Gu dies instead of the Outsider.',
        }),
      },
      createInformationIntent({
        audience: 'player',
        playerId: target.id,
        title: 'Your role has changed',
        summary: 'You are now the Demon.',
        fragments: [
          { kind: 'text', text: 'You are now ' },
          { kind: 'role', roleId: 'fang_gu' },
          { kind: 'text', text: ' and your alignment is ' },
          { kind: 'alignment', alignment: 'evil' },
          { kind: 'text', text: '.' },
        ],
        sourcePlayerId: player.id,
        sourceRoleId: player.roleId,
      }),
    ]
  },
}
