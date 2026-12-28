import { EffectDefinition } from '../../types'
import { registerEffectTranslations } from '../../../i18n'

import en from './i18n/en'
import es from './i18n/es'

registerEffectTranslations('vigormortis_killed', 'en', en)
registerEffectTranslations('vigormortis_killed', 'es', es)

const definition: EffectDefinition = {
  id: 'vigormortis_killed',
  icon: 'crown',
  defaultType: 'marker',
  reminder: {},
  persistence: {
    targetRoleChange: 'remove',
  },
}

export default definition
