import { useState } from 'react'
import { RoleDefinition } from '../../../types'
import {
  useI18n,
  registerRoleTranslations,
  getRoleName,
  getRoleTranslations,
} from '../../../../i18n'
import { DefaultRoleReveal } from '../../../../../components/items/DefaultRoleReveal'
import {
  NightActionLayout,
  NightStepListLayout,
  PlayerFacingScreen,
  HandbackButton,
} from '../../../../../components/layouts'
import type { NightStep } from '../../../../../components/layouts'
import { Button, Icon } from '../../../../../components/atoms'
import { PlayerGrimoire } from '../../../../../components/items'
import { isAlive } from '../../../../types'
import { isMalfunctioning } from '../../../../effects'
import { canActWhileDeadUnderVigormortis } from '../../../runtime-helpers'

import en from './i18n/en'
import es from './i18n/es'
import guide from './guide'

registerRoleTranslations('spy', 'en', en)
registerRoleTranslations('spy', 'es', es)

type Phase = 'step_list' | 'view_grimoire'

const definition: RoleDefinition = {
  id: 'spy',
  guide,
  roleTeam: 'minion',
  icon: 'hatGlasses',
  nightOrder: 36,
  chaos: 55,

  shouldWake: (game, player) =>
    isAlive(player) || canActWhileDeadUnderVigormortis(game, player),

  initialEffects: [
    {
      type: 'misregister',
      expiresAt: 'never',
      data: {
        canRegisterAs: {
          teams: ['townsfolk', 'outsider'],
          alignments: ['good'],
        },
      },
    },
  ],

  nightSteps: [
    {
      id: 'view_grimoire',
      icon: 'bookUser',
      getLabel: (t) => t.game.stepViewGrimoire,
      audience: 'player_reveal',
    },
  ],

  RoleReveal: DefaultRoleReveal,

  NightAction: ({ state, player, onComplete }) => {
    const { t, language } = useI18n()
    const [phase, setPhase] = useState<Phase>('step_list')
    const malfunctioning = isMalfunctioning(player)
    const roleT = getRoleTranslations('spy', language)

    const handleComplete = () => {
      onComplete({
        entries: [
          {
            type: 'night_action',
            message: [
              {
                type: 'i18n',
                key: 'roles.spy.history.viewedGrimoire',
                params: { player: player.id },
              },
            ],
            data: {
              roleId: 'spy',
              playerId: player.id,
              action: 'view_grimoire',
              ...(malfunctioning ? { malfunctioned: true } : {}),
            },
          },
        ],
      })
    }

    if (phase === 'step_list') {
      const steps: NightStep[] = [
        {
          id: 'view_grimoire',
          icon: 'bookUser',
          label: t.game.stepViewGrimoire,
          status: 'pending',
          audience: malfunctioning ? 'narrator' : 'player_reveal',
        },
      ]

      return (
        <NightStepListLayout
          icon='hatGlasses'
          roleName={getRoleName('spy', language)}
          playerName={player.name}
          isEvil
          steps={steps}
          onSelectStep={() => setPhase('view_grimoire')}
        />
      )
    }

    // The app only knows the true Grimoire, so it stays with the Storyteller.
    if (malfunctioning) {
      return (
        <NightActionLayout
          player={player}
          title={roleT.malfunctionTitle}
          description={roleT.malfunctionDescription}
          audience='narrator'
        >
          <Button onClick={handleComplete} fullWidth size='lg' variant='evil'>
            <Icon name='check' size='md' className='mr-2' />
            {t.common.continue}
          </Button>
        </NightActionLayout>
      )
    }

    return (
      <PlayerFacingScreen playerName={player.name}>
        <NightActionLayout
          player={player}
          title={roleT.grimoireTitle}
          description={roleT.grimoireDescription}
        >
          <div className='mb-6'>
            <PlayerGrimoire
              state={state}
              summaryTitle={roleT.grimoireSummary}
            />
          </div>

          <HandbackButton
            onClick={handleComplete}
            fullWidth
            size='lg'
            variant='evil'
          >
            <Icon name='check' size='md' className='mr-2' />
            {t.common.continue}
          </HandbackButton>
        </NightActionLayout>
      </PlayerFacingScreen>
    )
  },
}

export default definition
