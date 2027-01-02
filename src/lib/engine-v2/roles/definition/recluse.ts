import type { EngineRoleDefinition } from '../types'

export const recluseRole: EngineRoleDefinition = {
  id: 'recluse',
  roleTeam: 'outsider',
  registersAs: { roleTeams: ['minion', 'demon'], alignment: 'evil' },
}
