import { useMemo, useState } from 'react'
import { RoleDefinition } from '../../../types'
import { isAlive } from '../../../../types'
import {
  registerRoleTranslations,
  getRoleTranslations,
  useI18n,
} from '../../../../i18n'
import { DefaultRoleReveal } from '../../../../../components/items/DefaultRoleReveal'
import {
  PlayerNumberRevealScreen,
  StorytellerNumberScreen,
} from '../../../../../components/screens/SectsAndVioletsActionScreens'
import { useRegistration } from '../../../../../components/night_steps/useRegistration'
import { countDeadEvilPlayers } from '../helpers'
import { getFalseInfoMode, shouldForceFalseInfo } from '../../../runtime-helpers'

import en from './i18n/en'
import es from './i18n/es'

registerRoleTranslations('oracle', 'en', en)
registerRoleTranslations('oracle', 'es', es)

const definition: RoleDefinition = {
  id: 'oracle',
  roleTeam: 'townsfolk',
  icon: 'bookMarked',
  nightOrder: 41,
  chaos: 30,
  shouldWake: (game, player) =>
    isAlive(player) && (game.history.at(-1)?.stateAfter.round ?? 0) > 1,

  RoleReveal: DefaultRoleReveal,

  NightAction: ({ game, state, player, onComplete }) => {
    const { language } = useI18n()
    const roleT = getRoleTranslations('oracle', language)
    const registration = useRegistration({
      game,
      state,
      player,
      icon: 'bookMarked',
      targets: state.players.filter((candidate) => !isAlive(candidate)),
      context: 'alignment',
    })
    const actualCount = useMemo(
      () => countDeadEvilPlayers(registration.state, player),
      [player, registration.state],
    )
    const falseInfoMode = getFalseInfoMode(state, player)
    const malfunctioning = shouldForceFalseInfo(state, player)
    const [shownCount, setShownCount] = useState(actualCount)
    const [phase, setPhase] = useState<'configure' | 'show_result'>(
      malfunctioning ? 'configure' : 'show_result',
    )

    const revealCount = malfunctioning ? shownCount : actualCount

    const complete = () => {
      onComplete({
        entries: [
          {
            type: 'night_action',
            message: [
              {
                type: 'text',
                content: `${player.name} learned that ${revealCount} dead players are evil.`,
              },
            ],
            data: {
              roleId: 'oracle',
              playerId: player.id,
              action: 'oracle_info',
              deadEvilCount: revealCount,
              ...(malfunctioning ? { malfunctioned: true, actualCount } : {}),
            },
          },
        ],
      })
    }

    if (registration.step) return registration.step

    if (phase === 'configure') {
      return (
        <StorytellerNumberScreen
          icon='bookMarked'
          title={roleT.configureTitle}
          description={roleT.configureDescription}
          value={shownCount}
          trueValue={actualCount}
          min={0}
          max={state.players.length}
          confirmLabel={roleT.configureConfirm}
          falseInfoMode={falseInfoMode}
          onChange={setShownCount}
          onConfirm={() => setPhase('show_result')}
        />
      )
    }

    return (
      <PlayerNumberRevealScreen
        playerName={player.name}
        icon='bookMarked'
        title={roleT.countLabel}
        subtitle={player.name}
        label={roleT.infoTitle}
        value={revealCount}
        onComplete={complete}
      />
    )
  },
}

export default definition
