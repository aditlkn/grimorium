import type { EngineRoleDefinition } from '../types'
import { isRoleActive } from '../runtime'

export const soldierRole: EngineRoleDefinition = {
  id: 'soldier',
  roleTeam: 'townsfolk',
  getDynamicModifiers: ({ state, player }) =>
    isRoleActive(state, player.id)
      ? [
          {
            id: `soldier:${player.id}`,
            kind: 'attack_protection',
            sourcePlayerId: player.id,
            targetPlayerId: player.id,
            reason: 'The Soldier is safe from the Demon.',
          },
        ]
      : [],
}
