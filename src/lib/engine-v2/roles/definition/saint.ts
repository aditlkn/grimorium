import { createGameOutcomeProposalIntent } from '../../storyteller'
import type { EngineRoleDefinition } from '../types'

export const saintRole: EngineRoleDefinition = {
  id: 'saint',
  roleTeam: 'outsider',
  getRoleTriggers: () => [
    {
      id: 'saint:executed',
      event: 'onPlayerDied',
      scope: { subject: 'self' },
      malfunctionPolicy: 'fail_closed',
      when: (_ctx, { subject }) =>
        subject.kind === 'player' && subject.cause === 'execution',
      handle: ({ player }) =>
        createGameOutcomeProposalIntent({
          title: 'The Saint was executed',
          message: `${player.name} is the Saint and died by execution, so their team loses. End the game, or continue anyway?`,
          winner: player.alignment === 'evil' ? 'townsfolk' : 'demon',
          reason: 'The Saint was executed.',
          sourcePlayerId: player.id,
          sourceRoleId: player.roleId,
        }),
    },
  ],
}
