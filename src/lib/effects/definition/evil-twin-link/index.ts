import { EffectDefinition } from '../../types'
import { WinConditionCheck } from '../../../pipeline/types'
import { getCurrentRoleId } from '../../../identity'
import { isAlive } from '../../../types'
import { registerEffectTranslations } from '../../../i18n'

import en from './i18n/en'
import es from './i18n/es'

registerEffectTranslations('evil_twin_link', 'en', en)
registerEffectTranslations('evil_twin_link', 'es', es)

const evilTwinWinCondition: WinConditionCheck = {
  trigger: 'after_execution',
  check: (state, game) => {
    const lastEntry = game.history[game.history.length - 1]
    if (!lastEntry || lastEntry.type !== 'execution') return null
    const executedId = lastEntry.data.playerId as string | undefined
    if (!executedId) return null

    const executedPlayer = state.players.find((player) => player.id === executedId)
    const twinEffect = executedPlayer?.effects.find(
      (effect) => effect.type === 'evil_twin_link',
    )
    if (!twinEffect) return null

    return twinEffect.data?.isEvilTwin === true ? 'townsfolk' : 'demon'
  },
}

const definition: EffectDefinition = {
  id: 'evil_twin_link',
  icon: 'users',
  defaultType: 'passive',
  reminder: {
    describe: (instance) =>
      typeof instance.data?.counterpartId === 'string'
        ? {
            otherId: instance.data.counterpartId,
            line: instance.data.isEvilTwin ? 'tokenLineEvil' : 'tokenLine',
          }
        : null,
  },
  blocksGoodWin: (player, state) => {
    if (getCurrentRoleId(player) !== 'evil_twin' || !isAlive(player)) return false
    const { counterpartId } =
      player.effects.find((effect) => effect.type === 'evil_twin_link')?.data ?? {}
    return state.players.some((p) => p.id === counterpartId && isAlive(p))
  },
  winConditions: [evilTwinWinCondition],
}

export default definition
