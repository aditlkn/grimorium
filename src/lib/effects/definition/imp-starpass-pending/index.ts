import { EffectDefinition } from '../../types'
import { isMalfunctioning } from '../..'
import { IntentHandler, KillIntent } from '../../../pipeline/types'
import { StarpassSelectUI } from '../../../../components/items/StarpassSelectUI'
import { getAlivePlayers, hasEffect, isAlive } from '../../../types'
import { getRole } from '../../../roles'
import { getRoleTeamId } from '../../../identity'
import { registerEffectTranslations } from '../../../i18n'
import { buildTransformationStateChanges } from '../../../transformations'

import en from './i18n/en'
import es from './i18n/es'

registerEffectTranslations('imp_starpass_pending', 'en', en)
registerEffectTranslations('imp_starpass_pending', 'es', es)

/**
 * Imp Starpass Pending effect handler.
 *
 * Added to the Imp as a direct effect when the Imp chooses to self-kill
 * with alive Minions. The handler runs inside the pipeline after protection
 * handlers (Safe at priority 10) and demon_successor (priority 15).
 *
 * If protection prevents the kill, this handler never runs and the starpass
 * fails. If the kill is allowed, this handler requests UI for the narrator
 * to select which Minion becomes the new Imp.
 *
 * Priority 20: runs after Safe (10) and demon_successor (15). If Safe
 * prevents the kill, the pipeline stops and this handler never executes.
 */
const starpassHandler: IntentHandler = {
  intentType: 'kill',
  priority: 20,
  appliesTo: (intent, effectPlayer, state) => {
    if (intent.type !== 'kill') return false
    const kill = intent as KillIntent
    if (kill.cause !== 'imp_self_kill' || kill.targetId !== effectPlayer.id)
      return false

    // With 5 or more alive the Scarlet Woman must become the Imp, and
    // demon_successor has already seen to it: there is nobody to choose.
    return !(
      getAlivePlayers(state).length >= 5 &&
      state.players.some(
        (player) =>
          isAlive(player) &&
          !isMalfunctioning(player) &&
          hasEffect(player, 'demon_successor'),
      )
    )
  },
  handle: (_intent, effectPlayer, state) => {
    // Find alive minions
    const aliveMinions = state.players.filter((p) => {
      if (!isAlive(p)) return false
      const role = getRole(p.roleId)
      return getRoleTeamId(role) === 'minion'
    })

    // No alive minions — just allow the kill (Imp dies, no starpass)
    if (aliveMinions.length === 0) {
      return { action: 'allow' }
    }

    return {
      action: 'request_ui',
      UIComponent: StarpassSelectUI,
      resume: (selectedNewImpId: unknown) => {
        const newImpId = selectedNewImpId as string

        const transformation = buildTransformationStateChanges(state, {
          kind: 'role_change',
          source: {
            cause: 'imp_starpass',
            playerId: effectPlayer.id,
            roleId: 'imp',
          },
          targets: [
            {
              playerId: newImpId,
              newRoleId: 'imp',
              reveal: 'pending',
              queuePolicy: 'skip_if_window_passed',
            },
          ],
        })

        return {
          action: 'allow',
          stateChanges: {
            ...transformation,
            removeEffects: {
              ...transformation.removeEffects,
              [effectPlayer.id]: ['imp_starpass_pending'],
            },
          },
        }
      },
    }
  },
}

const definition: EffectDefinition = {
  id: 'imp_starpass_pending',
  icon: 'sparkles',
  defaultType: 'pending',
  persistence: {
    targetRoleChange: 'remove',
  },
  handlers: [starpassHandler],
}

export default definition
