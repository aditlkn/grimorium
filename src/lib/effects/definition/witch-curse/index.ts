import { EffectDefinition } from '../../types'
import { IntentHandler, NominateIntent } from '../../../pipeline/types'
import { registerEffectTranslations } from '../../../i18n'

import en from './i18n/en'
import es from './i18n/es'

registerEffectTranslations('witch_curse', 'en', en)
registerEffectTranslations('witch_curse', 'es', es)

const witchCurseHandler: IntentHandler = {
  intentType: 'nominate',
  priority: 12,
  // It's the Witch's ability, not the cursed player's.
  ignoresMalfunction: true,
  appliesTo: (intent, effectPlayer) =>
    intent.type === 'nominate' &&
    (intent as NominateIntent).nominatorId === effectPlayer.id,
  handle: (_intent, effectPlayer) => ({
    action: 'allow',
    stateChanges: {
      entries: [
        {
          type: 'execution',
          message: [
            { type: 'text', content: 'Witch curse executed: ' },
            { type: 'player', playerId: effectPlayer.id },
          ],
          data: {
            playerId: effectPlayer.id,
            cause: 'witch',
            witchTriggered: true,
          },
        },
      ],
      addEffects: {
        [effectPlayer.id]: [
          {
            type: 'dead',
            data: { cause: 'witch' },
            expiresAt: 'never',
          },
        ],
      },
      removeEffects: {
        [effectPlayer.id]: ['witch_curse'],
      },
    },
  }),
}

const definition: EffectDefinition = {
  id: 'witch_curse',
  icon: 'sparkles',
  defaultType: 'nerf',
  reminder: {},
  handlers: [witchCurseHandler],
}

export default definition
