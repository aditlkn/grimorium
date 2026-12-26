import {
  addHistoryEntry,
  getNightActionEntries,
  getPreparedNightActionData,
} from './game'
import { getCurrentRoleTeam } from './identity'
import { getCurrentState } from './types'
import type { Game, GameState, PlayerState } from './types'

/** The player who only believes they're a Townsfolk, once one is chosen. */
export function getDrunkPlayer(state: GameState): PlayerState | undefined {
  return state.players.find((player) =>
    player.effects.some(
      (effect) =>
        effect.type === 'drunk' && effect.data?.actualRole === 'drunk',
    ),
  )
}

export function needsDrunkAssigned(game: Game): boolean {
  return (
    !!game.undealtRoleIds?.includes('drunk') &&
    !getDrunkPlayer(getCurrentState(game))
  )
}

/** Whether anyone has been woken tonight. Setup itself doesn't count. */
export function hasNightBegun(game: Game): boolean {
  for (let i = game.history.length - 1; i >= 0; i--) {
    const { type } = game.history[i]
    if (type === 'night_action') return true
    if (type === 'night_started') return false
  }
  return false
}

/** Whether a player has already been shown what was prepared for them. */
export function hasBeenTold(
  game: Game,
  player: PlayerState,
  roleId: string,
): boolean {
  // What's prepared for a Demon is their bluffs, shown with their Minions.
  const step =
    getCurrentRoleTeam(player) === 'demon' ? 'demon_info' : undefined
  return getNightActionEntries(game, player.id, roleId, step).length > 0
}

/**
 * The Drunk can move until a character has acted: from then on, someone may
 * have learned something that depends on who the Drunk is. Being told who the
 * evil team is doesn't count, as that never involves the Drunk.
 */
export function canMoveDrunk(game: Game): boolean {
  const nightStart = game.history
    .map((entry) => entry.type)
    .lastIndexOf('night_started')
  return !game.history
    .slice(nightStart + 1)
    .some((entry) => entry.type === 'night_action' && !entry.data.systemStepId)
}

/**
 * Makes a player the Drunk, in place of any earlier choice. They keep the
 * character they were dealt, which no longer works. Anything prepared that
 * this makes untrue is dropped, to be set up again.
 */
export function assignDrunk(game: Game, playerId: string): Game {
  const state = getCurrentState(game)
  const previous = getDrunkPlayer(state)
  if (previous?.id === playerId) return game
  if (!state.players.some((player) => player.id === playerId)) return game

  const changed = [playerId, previous?.id]
  const outdated = state.players.filter((player) => {
    const prepared = getPreparedNightActionData<{
      action?: string
      targetId?: string
    }>(game, player.id, player.roleId)
    if (!prepared) return false
    return (
      changed.includes(player.id) ||
      changed.includes(prepared.targetId ?? '') ||
      prepared.action === 'no_target'
    )
  })

  return addHistoryEntry(
    game,
    {
      type: 'setup_action',
      message: [
        {
          type: 'i18n',
          key: 'history.setupAction',
          params: { player: playerId, role: 'drunk' },
        },
      ],
      data: {
        playerId,
        roleId: 'drunk',
        outdatedPreparations: outdated.map((player) => player.id),
      },
    },
    undefined,
    {
      [playerId]: [
        { type: 'drunk', data: { actualRole: 'drunk' }, expiresAt: 'never' },
      ],
    },
    previous && { [previous.id]: ['drunk'] },
  )
}
