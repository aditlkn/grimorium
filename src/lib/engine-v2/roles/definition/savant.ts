import { createInformationIntent } from '../../intents'
import type { EngineRoleDefinition } from '../types'

const isStatement = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0

export const savantRole: EngineRoleDefinition = {
  id: 'savant',
  roleTeam: 'townsfolk',
  shouldQueueNightAction: () => false,
  abilityUsage: [
    {
      abilityId: 'learn_statements',
      actionKind: 'learn_statements',
      cadence: 'once_per_day',
      consumeWhen: 'on_success',
      allowedWhile: 'alive_only',
      // The Storyteller writes both statements, so they choose what is true.
      malfunctionPolicy: 'storyteller_arbitrary_info',
    },
  ],
  performAbility: ({ state, player }, action) => {
    const { firstStatement, secondStatement } = action
    if (
      action.kind !== 'learn_statements' ||
      !isStatement(firstStatement) ||
      !isStatement(secondStatement)
    ) {
      return state
    }

    return createInformationIntent({
      audience: 'player',
      playerId: player.id,
      title: 'Savant',
      summary: 'One of these is true and one is false.',
      fragments: [
        { kind: 'text', text: firstStatement.trim() },
        { kind: 'text', text: ' / ' },
        { kind: 'text', text: secondStatement.trim() },
      ],
      sourcePlayerId: player.id,
      sourceRoleId: player.roleId,
    })
  },
}
