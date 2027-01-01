import { useState, useMemo } from 'react'
import { RoleDefinition, NightActionProps } from '../../../types'
import {
  useI18n,
  registerRoleTranslations,
  getRoleName,
  getRoleTranslations,
} from '../../../../i18n'
import { DefaultRoleReveal } from '../../../../../components/items/DefaultRoleReveal'
import {
  NightStepListLayout,
  NarratorSetupLayout,
  PlayerFacingScreen,
  HandbackCardLink,
} from '../../../../../components/layouts'
import type { NightStep } from '../../../../../components/layouts'
import {
  PairRegistrationStep,
  MalfunctionConfigStep,
  OracleCard,
  NumberReveal,
  TeamBackground,
} from '../../../../../components/items'
import { isAlive } from '../../../../types'
import { isMalfunctioning } from '../../../../effects'
import { getPreparedNightActionData } from '../../../../game'
import { canReusePreparedInfo, getFalseInfoMode, shouldForceFalseInfo } from '../../../runtime-helpers'

import { arePreparedPairsCurrent, getEvilPairs } from './pairs'
import en from './i18n/en'
import es from './i18n/es'
import guide from './guide'

registerRoleTranslations('chef', 'en', en)
registerRoleTranslations('chef', 'es', es)

type Phase =
  | 'step_list'
  | 'configure_perceptions'
  | 'configure_malfunction'
  | 'show_result'

export { countEvilPairs } from './pairs'

const definition: RoleDefinition = {
  id: 'chef',
  guide,
  roleTeam: 'townsfolk',
  icon: 'chefHat',
  nightOrder: 13,
  chaos: 20,
  shouldWake: (game, player) =>
    isAlive(player) && game.history.at(-1)?.stateAfter.round === 1,

  nightSteps: [
    {
      id: 'configure_malfunction',
      icon: 'flask',
      getLabel: (t) => t.game.stepConfigureMalfunction,
      condition: (_game, player) => isMalfunctioning(player),
      audience: 'narrator',
    },
    {
      id: 'configure_perceptions',
      icon: 'hatGlasses',
      getLabel: (t) => t.game.stepConfigurePerceptions,
      condition: (_game, player, state) =>
        !isMalfunctioning(player) &&
        getEvilPairs(state, player).some((pair) => pair.isOpen),
      audience: 'narrator',
    },
    {
      id: 'show_result',
      icon: 'chefHat',
      getLabel: (t) => t.game.stepShowResult,
      audience: 'player_reveal',
    },
  ],

  RoleReveal: DefaultRoleReveal,

  NightAction: ({
    game,
    state,
    player,
    onComplete,
    mode = 'night',
  }: NightActionProps & { mode?: 'night' | 'prepare' }) => {
    const { t, language } = useI18n()
    const preparedData =
      mode === 'night'
        ? getPreparedNightActionData<{
            evilPairs: number
            malfunctioned?: boolean
            falseInfoMode?: 'malfunction' | 'vortox' | null
            actualEvilPairs?: number
            pairChoices?: Record<string, boolean>
          }>(game, player.id, 'chef')
        : null
    // The Storyteller's decision for each pair that could count or not
    const [pairChoices, setPairChoices] = useState<Record<string, boolean>>({})
    const [malfunctionValue, setMalfunctionValue] = useState<number | null>(
      null,
    )

    const falseInfoMode = getFalseInfoMode(state, player)
    const falseInfo = shouldForceFalseInfo(state, player)
    const pairs = useMemo(() => getEvilPairs(state, player), [state, player])
    const openPairs = falseInfo ? [] : pairs.filter((pair) => pair.isOpen)
    const shouldUsePreparedData =
      canReusePreparedInfo(preparedData, falseInfoMode) &&
      (falseInfo || arePreparedPairsCurrent(pairs, preparedData?.pairChoices))

    const needsPerceptionConfig = openPairs.length > 0
    const [phase, setPhase] = useState<Phase>(() => {
      if (mode === 'prepare') {
        if (falseInfo) return 'configure_malfunction'
        if (needsPerceptionConfig) return 'configure_perceptions'
        return 'show_result'
      }
      return 'step_list'
    })

    // Track which steps are done
    const [perceptionConfigDone, setPerceptionConfigDone] = useState(false)
    const [malfunctionConfigDone, setMalfunctionConfigDone] = useState(false)

    // Role-specific translations via registry
    const roleT = getRoleTranslations('chef', language)

    // Build steps for the step list
    const steps: NightStep[] = useMemo(() => {
      const result: NightStep[] = []

      if (falseInfo) {
        result.push({
          id: 'configure_malfunction',
          icon: 'flask',
          label: t.game.stepConfigureMalfunction,
          status: malfunctionConfigDone ? 'done' : 'pending',
          audience: 'narrator' as const,
        })
      }

      if (needsPerceptionConfig) {
        result.push({
          id: 'configure_perceptions',
          icon: 'hatGlasses',
          label: t.game.stepConfigurePerceptions,
          status: perceptionConfigDone ? 'done' : 'pending',
          audience: 'narrator' as const,
        })
      }

      result.push({
        id: 'show_result',
        icon: 'chefHat',
        label: t.game.stepShowResult,
        status: 'pending',
        audience: 'player_reveal' as const,
      })

      return result
    }, [
      falseInfo,
      needsPerceptionConfig,
      perceptionConfigDone,
      malfunctionConfigDone,
      t,
    ])

    const handleSelectStep = (stepId: string) => {
      if (stepId === 'configure_malfunction') {
        setPhase('configure_malfunction')
      } else if (stepId === 'configure_perceptions') {
        setPhase('configure_perceptions')
      } else if (stepId === 'show_result') {
        setPhase('show_result')
      }
    }

    const handlePerceptionComplete = (choices: Record<string, boolean>) => {
      setPairChoices(choices)
      if (mode === 'prepare') {
        setPhase('show_result')
        return
      }
      setPerceptionConfigDone(true)
      setPhase('step_list')
    }

    const handleMalfunctionComplete = (value: number) => {
      setMalfunctionValue(value)
      if (mode === 'prepare') {
        setMalfunctionConfigDone(true)
        setPhase('show_result')
        return
      }
      setMalfunctionConfigDone(true)
      setPhase('step_list')
    }

    const calculatedEvilPairs = pairs.filter(
      (pair) => pairChoices[pair.id] ?? pair.isEvil,
    ).length

    // Use malfunction value if set, otherwise use calculated value
    const displayedEvilPairs = malfunctionValue ?? calculatedEvilPairs

    const handleComplete = () => {
      onComplete({
        entries: [
          {
            type: 'night_action',
            message: [
              {
                type: 'i18n',
                key: 'roles.chef.history.sawEvilPairs',
                params: {
                  player: player.id,
                  count: displayedEvilPairs.toString(),
                },
              },
            ],
            data: {
              roleId: 'chef',
              playerId: player.id,
              action: 'count_evil_pairs',
              evilPairs: displayedEvilPairs,
              ...(falseInfo
                ? {
                    malfunctioned: true,
                    actualEvilPairs: calculatedEvilPairs,
                  }
                : {}),
              falseInfoMode,
              pairChoices:
                openPairs.length > 0
                  ? Object.fromEntries(
                      openPairs.map((pair) => [
                        pair.id,
                        pairChoices[pair.id] ?? pair.isEvil,
                      ]),
                    )
                  : undefined,
            },
          },
        ],
      })
    }

    if (shouldUsePreparedData && preparedData) {
      const resultTeam = preparedData.evilPairs > 0 ? 'minion' : 'townsfolk'

      return (
        <PlayerFacingScreen playerName={player.name}>
          <TeamBackground teamId={resultTeam}>
            <OracleCard
              icon='chefHat'
              teamId={resultTeam}
              title={roleT.info}
              subtitle={getRoleName('chef', language)}
            >
              <NumberReveal
                value={preparedData.evilPairs}
                label={roleT.evilPairsCount}
                teamId={resultTeam}
              />
            </OracleCard>
            <HandbackCardLink
              onClick={() =>
                onComplete({
                  entries: [
                    {
                      type: 'night_action',
                      message: [
                        {
                          type: 'i18n',
                          key: 'roles.chef.history.sawEvilPairs',
                          params: {
                            player: player.id,
                            count: preparedData.evilPairs.toString(),
                          },
                        },
                      ],
                      data: {
                        roleId: 'chef',
                        playerId: player.id,
                        action: 'count_evil_pairs',
                        evilPairs: preparedData.evilPairs,
                        ...(preparedData.malfunctioned
                          ? {
                              malfunctioned: true,
                              actualEvilPairs: preparedData.actualEvilPairs,
                            }
                          : {}),
                        pairChoices: preparedData.pairChoices,
                      },
                    },
                  ],
                })
              }
              isEvil={resultTeam !== 'townsfolk'}
            >
              {t.common.continue}
            </HandbackCardLink>
          </TeamBackground>
        </PlayerFacingScreen>
      )
    }

    // Phase: Step List
    if (phase === 'step_list') {
      return (
        <NightStepListLayout
          icon='chefHat'
          roleName={getRoleName('chef', language)}
          playerName={player.name}
          steps={steps}
          onSelectStep={handleSelectStep}
        />
      )
    }

    // Phase: Configure Malfunction
    if (phase === 'configure_malfunction') {
      return (
        <MalfunctionConfigStep
          type='number'
          roleIcon='chefHat'
          roleName={getRoleName('chef', language)}
          playerName={player.name}
          falseInfoMode={falseInfoMode}
          numberRange={{
            min: 0,
            max: Math.floor(state.players.filter(isAlive).length / 2),
          }}
          onComplete={handleMalfunctionComplete}
        />
      )
    }

    // Phase: Configure Perceptions
    if (phase === 'configure_perceptions') {
      return (
        <PairRegistrationStep
          pairs={openPairs}
          roleIcon='chefHat'
          roleName={getRoleName('chef', language)}
          playerName={player.name}
          onComplete={handlePerceptionComplete}
        />
      )
    }

    // Phase: Show Result — dynamic theme based on result
    const resultTeam = displayedEvilPairs > 0 ? 'minion' : 'townsfolk'

    if (mode === 'prepare') {
      return (
        <NarratorSetupLayout
          audience='narrator'
          icon='chefHat'
          roleName={getRoleName('chef', language)}
          playerName={player.name}
          falseInfoMode={falseInfoMode}
          onShowToPlayer={handleComplete}
          showToPlayerLabel={t.common.confirm}
        >
          <OracleCard
            icon='chefHat'
            teamId={resultTeam}
            title={roleT.info}
            subtitle={getRoleName('chef', language)}
          >
            <NumberReveal
              value={displayedEvilPairs}
              label={roleT.evilPairsCount}
              teamId={resultTeam}
            />
          </OracleCard>
        </NarratorSetupLayout>
      )
    }

    return (
      <PlayerFacingScreen playerName={player.name}>
        <TeamBackground teamId={resultTeam}>
          <OracleCard
            icon='chefHat'
            teamId={resultTeam}
            title={roleT.info}
            subtitle={getRoleName('chef', language)}
          >
            <NumberReveal
              value={displayedEvilPairs}
              label={roleT.evilPairsCount}
              teamId={resultTeam}
            />
          </OracleCard>
          <HandbackCardLink
            onClick={handleComplete}
            isEvil={resultTeam !== 'townsfolk'}
          >
            {t.common.continue}
          </HandbackCardLink>
        </TeamBackground>
      </PlayerFacingScreen>
    )
  },
}

export default definition
