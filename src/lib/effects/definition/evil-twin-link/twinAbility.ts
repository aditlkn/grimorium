import { getCurrentRoleId } from '../../../identity'
import {
  canActWhileDeadUnderVigormortis,
  isRoleMalfunctioning,
} from '../../../roles/runtime-helpers'
import { hasEffect, isAlive, type Game, type GameState } from '../../../types'

/** Whether the Evil Twin still had their ability when a twin was executed. */
export function hasTwinAbility(
  state: GameState,
  game: Game,
  executedId: string,
): boolean {
  const evilTwin = state.players.find(
    (player) =>
      getCurrentRoleId(player) === 'evil_twin' &&
      hasEffect(player, 'evil_twin_link'),
  )
  return (
    !!evilTwin &&
    !isRoleMalfunctioning(evilTwin) &&
    (evilTwin.id === executedId ||
      isAlive(evilTwin) ||
      canActWhileDeadUnderVigormortis(game, evilTwin))
  )
}
