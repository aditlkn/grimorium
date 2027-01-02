import { isDemonRoleId } from './roleMetadata'
import { getEngineRoleDefinition } from './roles/registry'
import { countsAsAliveForWin, type EngineState } from './state'
import { createGameOutcomeProposalIntent } from './storyteller'
import { resolveEngineIntent } from './intents'
import type { EngineEvent } from './types'

/**
 * The two ways any game ends, whatever characters are in it. Runs once every
 * character has reacted to the events, so a new Demon counts as alive.
 */
export function checkForWinner(
  state: EngineState,
  events: EngineEvent[],
): EngineState {
  const mayEndGame = events.some(
    ({ type }) => type === 'player_died' || type === 'player_role_changed',
  )
  return mayEndGame ? proposeWinner(state) : state
}

/** Offers to end the game if either team has won as things stand. */
export function proposeWinner(state: EngineState): EngineState {
  if (state.gameOutcome.ended) return state

  const alive = state.players.filter(countsAsAliveForWin)

  if (!alive.some(({ roleId }) => isDemonRoleId(roleId))) {
    const hadDemon =
      state.players.some(({ roleId }) => isDemonRoleId(roleId)) ||
      state.events.some(
        (event) =>
          event.type === 'player_role_changed' &&
          isDemonRoleId(event.previousRoleId),
      )
    if (!hadDemon || isGoodWinBlocked(state)) return state

    return propose(state, {
      winner: 'townsfolk',
      title: 'No Demon is left',
      message: 'No Demon is alive. End the game for good, or continue anyway?',
      reason: 'No Demon is alive.',
    })
  }

  if (alive.length <= 2) {
    return propose(state, {
      winner: 'demon',
      title: 'Two players are left',
      message:
        'Only two players are alive, and one is the Demon. End the game for evil, or continue anyway?',
      reason: 'Only two players are alive.',
    })
  }

  return state
}

function propose(
  state: EngineState,
  outcome: Parameters<typeof createGameOutcomeProposalIntent>[0],
): EngineState {
  const alreadyAsked = state.pendingStorytellerChoices.some((choice) =>
    choice.onResolve?.some(
      (action) =>
        action.kind === 'resolve_game_outcome' &&
        action.reason === outcome.reason,
    ),
  )
  return alreadyAsked
    ? state
    : resolveEngineIntent(state, createGameOutcomeProposalIntent(outcome))
}

function isGoodWinBlocked(state: EngineState): boolean {
  return state.players.some((player) =>
    getEngineRoleDefinition(player.roleId)?.blocksGoodWin?.({ state, player }),
  )
}
