import { RoleDefinition } from '../../../types'
import { registerRoleTranslations } from '../../../../i18n'
import { DefaultRoleReveal } from '../../../../../components/items/DefaultRoleReveal'

import en from './i18n/en'
import es from './i18n/es'
import guide from './guide'

registerRoleTranslations('scarlet_woman', 'en', en)
registerRoleTranslations('scarlet_woman', 'es', es)

/**
 * Scarlet Woman — Minion role.
 *
 * If there are 5 or more players alive and the Demon dies,
 * the Scarlet Woman becomes the Demon.
 *
 * This is a mostly passive role. The demon-succession behavior is on the
 * `demon_successor` effect, which intercepts kill and execute intents
 * targeting Demons.
 *
 * Never wakes for itself: the evil team is shown in the shared Minion Info step.
 */
const definition: RoleDefinition = {
  id: 'scarlet_woman',
  guide,
  roleTeam: 'minion',
  icon: 'rose',
  nightOrder: null, // Learns the evil team in the shared Minion Info step
  chaos: 50,

  // Scarlet Woman gets demon_successor effect at game start
  initialEffects: [{ type: 'demon_successor', expiresAt: 'never' }],

  RoleReveal: DefaultRoleReveal,

  NightAction: null,
}

export default definition
