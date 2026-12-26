import { getRoleTeamId } from '../identity'
import { getRole } from '../roles'
import type { RoleId } from '../roles/types'

/**
 * The Drunk is never dealt: they'd learn who they are. An extra Townsfolk is
 * picked to take their place, and one Townsfolk player is secretly the Drunk.
 * So a selection with the Drunk holds one more role than there are players.
 */
export function hasDrunk(selectedRoleIds: readonly string[]): boolean {
  return selectedRoleIds.includes('drunk')
}

/** The roles that are actually handed out, one per player. */
export function getDealtRoleIds(selectedRoleIds: readonly string[]): RoleId[] {
  return (selectedRoleIds as readonly RoleId[]).filter((id) => id !== 'drunk')
}

/** Only a player holding a Townsfolk can secretly be the Drunk. */
export function canBeDrunk(roleId: string | null | undefined): boolean {
  return !!roleId && getRoleTeamId(getRole(roleId)) === 'townsfolk'
}

/** Adds the extra Townsfolk to a generated pool that includes the Drunk. */
export function addDrunkCover(
  poolRoleIds: readonly RoleId[],
  scriptRoleIds: readonly RoleId[],
  random: () => number = Math.random,
): RoleId[] {
  if (!hasDrunk(poolRoleIds)) return [...poolRoleIds]
  const spare = scriptRoleIds.filter(
    (id) => canBeDrunk(id) && !poolRoleIds.includes(id),
  )
  if (spare.length === 0) return [...poolRoleIds]
  return [...poolRoleIds, spare[Math.floor(random() * spare.length)]]
}
