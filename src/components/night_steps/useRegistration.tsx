import { useMemo, useState } from 'react'
import type { Game, GameState, PlayerState } from '../../lib/types'
import { getRoleName, useI18n } from '../../lib/i18n'
import {
  applyPerceptionOverrides,
  getAmbiguousPlayers,
} from '../../lib/pipeline'
import type { Perception, PerceptionContext } from '../../lib/pipeline/types'
import { shouldForceFalseInfo } from '../../lib/roles/runtime-helpers'
import type { TeamId } from '../../lib/teams'
import type { IconName } from '../atoms/icon'
import { PerceptionConfigStep } from '../items/PerceptionConfigStep'

type Options = {
  game: Game
  state: GameState
  /** Whose ability it is. */
  player: PlayerState
  icon: IconName
  /** The players the ability looks at. */
  targets: PlayerState[]
  context: PerceptionContext
  /** The one team the ability looks for, if it does. */
  team?: TeamId
}

/**
 * For abilities worked out by the app: a screen asking the Storyteller how the
 * players it looks at register, while that is undecided, and the state to work
 * the answer out from.
 */
export function useRegistration({
  game,
  state,
  player,
  icon,
  targets,
  context,
  team,
}: Options) {
  const { language } = useI18n()
  const [decided, setDecided] = useState<Record<string, Partial<Perception>>>(
    {},
  )
  // False information is chosen by the Storyteller anyway.
  const undecided = shouldForceFalseInfo(state, player)
    ? []
    : getAmbiguousPlayers(targets, context, team).filter(
        (target) => !decided[target.id],
      )
  const registeredState = useMemo(
    () => applyPerceptionOverrides(state, decided),
    [state, decided],
  )

  const step =
    undecided.length > 0 ? (
      <PerceptionConfigStep
        ambiguousPlayers={undecided}
        context={context}
        team={team}
        game={game}
        state={state}
        roleIcon={icon}
        roleName={getRoleName(player.roleId, language)}
        playerName={player.name}
        onComplete={(overrides) =>
          setDecided((prev) => ({
            ...prev,
            ...Object.fromEntries(
              undecided.map(({ id }) => [id, overrides[id] ?? {}]),
            ),
          }))
        }
      />
    ) : null

  return { step, state: registeredState }
}
