import { useState } from 'react'
import { RoleDefinition, type NightActionResult } from '../../../types'
import {
  useI18n,
  interpolate,
  registerRoleTranslations,
  getRoleTranslations,
} from '../../../../i18n'
import { DefaultRoleReveal } from '../../../../../components/items/DefaultRoleReveal'
import { NightActionLayout } from '../../../../../components/layouts'
import { PlayerPickerList } from '../../../../../components/inputs'
import { Button, Icon } from '../../../../../components/atoms'
import { isAlive } from '../../../../types'
import { canActWhileDeadUnderVigormortis } from '../../../runtime-helpers'

import en from './i18n/en'
import es from './i18n/es'
import guide from './guide'

registerRoleTranslations('poisoner', 'en', en)
registerRoleTranslations('poisoner', 'es', es)

export function buildPoisonerAction(
  playerId: string,
  targetId: string,
): NightActionResult {
  return {
    entries: [
      {
        type: 'night_action',
        message: [
          {
            type: 'i18n',
            key: 'roles.poisoner.history.poisonedPlayer',
            params: { player: playerId, target: targetId },
          },
        ],
        data: { roleId: 'poisoner', playerId, action: 'poison', targetId },
      },
    ],
    addEffects: {
      [targetId]: [
        {
          type: 'poisoned',
          sourcePlayerId: playerId,
          data: { source: 'poisoner' },
          expiresAt: 'end_of_day',
        },
      ],
    },
  }
}

const definition: RoleDefinition = {
  id: 'poisoner',
  guide,
  roleTeam: 'minion',
  icon: 'flask',
  nightOrder: 5,
  chaos: 45,

  shouldWake: (game, player) =>
    isAlive(player) || canActWhileDeadUnderVigormortis(game, player),

  nightSteps: [
    {
      id: 'choose_target',
      icon: 'flask',
      getLabel: (t) => t.game.stepChooseTarget,
      audience: 'player_choice',
    },
  ],

  RoleReveal: DefaultRoleReveal,

  NightAction: ({ state, player, onComplete }) => {
    const { t, language } = useI18n()
    const [selectedTarget, setSelectedTarget] = useState<string | null>(null)
    const roleT = getRoleTranslations('poisoner', language)

    const alivePlayers = state.players.filter(
      (candidate) => isAlive(candidate) && candidate.id !== player.id,
    )

    const handleConfirm = () => {
      if (!selectedTarget) return

      const target = state.players.find(
        (candidate) => candidate.id === selectedTarget,
      )
      if (!target) return

      onComplete(buildPoisonerAction(player.id, target.id))
    }

    return (
      <NightActionLayout
        player={player}
        title={roleT.info}
        description={interpolate(roleT.selectPlayerToPoison, {
          player: player.name,
        })}
        audience='player_choice'
      >
        <div className='mb-6'>
          <PlayerPickerList
            players={alivePlayers}
            selected={selectedTarget ? [selectedTarget] : []}
            onSelect={setSelectedTarget}
            selectionCount={1}
            variant='red'
          />
        </div>

        <Button
          onClick={handleConfirm}
          disabled={!selectedTarget}
          fullWidth
          size='lg'
          variant='evil'
        >
          <Icon name='flask' size='md' className='mr-2' />
          {t.common.confirm}
        </Button>
      </NightActionLayout>
    )
  },
}

export default definition
