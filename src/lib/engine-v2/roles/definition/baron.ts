import type { EngineRoleDefinition } from '../types'

/** Only changes setup, which is done before the engine starts. */
export const baronRole: EngineRoleDefinition = {
  id: 'baron',
  roleTeam: 'minion',
}
