import type { EnginePlayer } from '../types'

/**
 * The player as each character whose ability they have: their own, and one
 * they gained. Ends by itself when they stop being the character who gained it.
 */
export function getActingPlayers(player: EnginePlayer): EnginePlayer[] {
  const gained = player.gainedAbility
  return gained && gained.heldAs === player.roleId
    ? [player, { ...player, roleId: gained.roleId }]
    : [player]
}
