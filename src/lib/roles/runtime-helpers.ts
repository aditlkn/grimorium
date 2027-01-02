import { getEffect, isMalfunctioning } from '../effects'
import { getCurrentRoleId, getCurrentRoleTeam } from '../identity'
import { Game, GameState, PlayerState, hasEffect, isAlive } from '../types'
import type { NightActionResult, RoleDefinition } from './types'

export type FalseInfoMode = 'malfunction' | 'vortox'

export function canReusePreparedInfo(
  prepared: { malfunctioned?: boolean; falseInfoMode?: FalseInfoMode | null } | null,
  currentMode: FalseInfoMode | null,
): boolean {
  if (!prepared) return false
  if (prepared.falseInfoMode !== undefined) {
    return prepared.falseInfoMode === currentMode
  }
  // Older false-information preparations did not record the policy.
  return !prepared.malfunctioned && currentMode === null
}

export function isRoleMalfunctioning(player: PlayerState): boolean {
  return isMalfunctioning(player)
}

/**
 * A drunk or poisoned player still takes their turn, but nothing comes of it:
 * only the choice itself is kept, for the Storyteller's history.
 */
export function onlyIfAbilityWorks(
  player: PlayerState,
  result: NightActionResult,
): NightActionResult {
  if (!isRoleMalfunctioning(player)) return result
  const [choice] = result.entries
  return {
    entries: [
      {
        ...choice,
        message: [
          ...choice.message,
          { type: 'text', content: ' Nothing happened: drunk or poisoned.' },
        ],
        data: { ...choice.data, malfunctioned: true },
      },
    ],
  }
}

export function isVortoxAlive(state: GameState): boolean {
  return state.players.some(
    (player) =>
      isAlive(player) &&
      getCurrentRoleId(player) === 'vortox' &&
      !isRoleMalfunctioning(player),
  )
}

export function shouldForceFalseInfo(
  state: GameState,
  player: PlayerState,
): boolean {
  return getFalseInfoMode(state, player) !== null
}

export function getFalseInfoMode(
  state: GameState,
  player: PlayerState,
): FalseInfoMode | null {
  if (getCurrentRoleTeam(player) === 'townsfolk' && isVortoxAlive(state)) {
    return 'vortox'
  }
  if (isRoleMalfunctioning(player)) return 'malfunction'
  return null
}

export function canActWhileDeadUnderVigormortis(
  game: Game,
  player: PlayerState,
): boolean {
  if (isAlive(player) || !hasEffect(player, 'vigormortis_killed')) return false

  const state = game.history.at(-1)?.stateAfter
  if (!state) return false

  return state.players.some(
    (candidate) =>
      isAlive(candidate) &&
      getCurrentRoleId(candidate) === 'vigormortis' &&
      !isRoleMalfunctioning(candidate),
  )
}

export function canWakeAtNight(
  game: Game,
  player: PlayerState,
  role?: Pick<RoleDefinition, 'shouldWake'>,
): boolean {
  const blockedByEffect = player.effects.some((effect) =>
    getEffect(effect.type)?.preventsNightWake === true,
  )

  if (!blockedByEffect) return true

  if (role?.shouldWake?.(game, player)) return true

  return canActWhileDeadUnderVigormortis(game, player)
}
