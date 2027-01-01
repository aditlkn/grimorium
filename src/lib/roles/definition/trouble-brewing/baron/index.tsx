import { RoleDefinition } from '../../../types'
import { registerRoleTranslations } from '../../../../i18n'
import { DefaultRoleReveal } from '../../../../../components/items/DefaultRoleReveal'

import en from './i18n/en'
import es from './i18n/es'
import guide from './guide'

registerRoleTranslations('baron', 'en', en)
registerRoleTranslations('baron', 'es', es)

/**
 * Baron — Minion role.
 *
 * There are extra Outsiders in play. [+2 Outsiders]
 *
 * The Baron's ability only affects the game setup — when the Baron is
 * in play, the narrator should include 2 extra Outsiders (replacing
 * 2 Townsfolk) in the role distribution.
 *
 * Never wakes for itself: the evil team is shown in the shared Minion Info step.
 */
const definition: RoleDefinition = {
  id: 'baron',
  guide,
  roleTeam: 'minion',
  icon: 'hatTop',
  nightOrder: null, // Learns the evil team in the shared Minion Info step
  chaos: 40,
  distributionModifier: { outsider: 2, townsfolk: -2 },

  RoleReveal: DefaultRoleReveal,

  NightAction: null,
}

export default definition
