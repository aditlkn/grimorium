import { EffectDefinition } from '../../types'
import {
  ExecuteIntent,
  IntentHandler,
  KillIntent,
  NominateIntent,
} from '../../../pipeline/types'
import { hasEffect } from '../../../types'

const triggerHandler: IntentHandler = {
  intentType: ['kill', 'execute', 'nominate'],
  priority: 20,
  appliesTo: (intent, effectPlayer) => {
    const targetId =
      intent.type === 'kill'
        ? (intent as KillIntent).targetId
        : intent.type === 'execute'
          ? (intent as ExecuteIntent).playerId
          : (intent as NominateIntent).nominatorId

    return (
      targetId === effectPlayer.id &&
      // Nominating kills them only if the Witch cursed them.
      (intent.type !== 'nominate' || hasEffect(effectPlayer, 'witch_curse')) &&
      !hasEffect(effectPlayer, 'sweetheart_pending')
    )
  },
  handle: (_intent, effectPlayer) => ({
    action: 'allow',
    stateChanges: {
      entries: [],
      addEffects: {
        [effectPlayer.id]: [{ type: 'sweetheart_pending', expiresAt: 'never' }],
      },
    },
  }),
}

const definition: EffectDefinition = {
  id: 'sweetheart_trigger',
  icon: 'handHeart',
  defaultType: 'passive',
  persistence: {
    targetRoleChange: 'remove',
  },
  handlers: [triggerHandler],
}

export default definition
