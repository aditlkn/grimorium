import { countsAsAliveForWin, isPlayerTrulyAlive } from '../../state'
import {
  createGameOutcomeProposalIntent,
  createPlayerSelectionPromptIntent,
} from '../../storyteller'
import type { EngineRoleDefinition } from '../types'
import { isRoleActive } from '../runtime'

function getAliveForWinCount(
  state: Parameters<NonNullable<EngineRoleDefinition['getRoleTriggers']>>[0]['state'],
): number {
  return state.players.filter((player) => countsAsAliveForWin(player)).length
}

export const mayorRole: EngineRoleDefinition = {
  id: 'mayor',
  roleTeam: 'townsfolk',
  redirectsDeath: ({ state, player }, intent) => {
    const isNight =
      state.phase === 'first_night' || state.phase === 'other_night'
    if (!isNight || !isRoleActive(state, player.id)) return null

    const candidates = [
      player,
      ...state.players.filter(
        (other) => other.id !== player.id && isPlayerTrulyAlive(other),
      ),
    ]
    return createPlayerSelectionPromptIntent({
      id: `mayor:${player.id}:dies-instead:${state.events.length}`,
      resolutionMode: 'choice_required',
      title: 'Choose who dies',
      message: `${player.name} is the Mayor and would die tonight. Another player may die instead.`,
      sourcePlayerId: player.id,
      sourceRoleId: player.roleId,
      candidatePlayerIds: candidates.map(({ id }) => id),
      candidateLabels: Object.fromEntries(
        candidates.map(({ id, name }) => [id, name]),
      ),
      onResolve: [{ kind: 'kill_selected_player', intent }],
    })
  },
  getRoleTriggers: () => [
    {
      id: 'mayor:on-no-execution',
      event: 'onNoExecution',
      scope: {
        subject: 'phase',
      },
      when: ({ state, player }) =>
        isRoleActive(state, player.id) && getAliveForWinCount(state) === 3,
      handle: ({ player }) =>
        createGameOutcomeProposalIntent({
          title: 'Mayor peaceful victory triggered',
          message:
            'No execution happened today and only 3 players remain alive for win conditions while a living, sober Mayor is in play. End the game for good, or continue anyway?',
          winner: 'townsfolk',
          reason: 'No execution happened with exactly 3 players alive and the Mayor in play.',
          sourcePlayerId: player.id,
          sourceRoleId: player.roleId,
        }),
    },
  ],
}
