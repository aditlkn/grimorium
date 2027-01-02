import {
  applyStatusEffect,
  createDeadLifeState,
  createTimedStatusEffect,
  refreshNightInformation,
  removeStatusEffect,
  revivePlayer,
  updatePlayer,
  type EngineState,
} from '../engine-v2'
import { addEffectToPlayer, removeEffectFromPlayer } from '../game'
import type { Game } from '../types'
import { attachEngine, getEngine } from './store'

/** What the Storyteller can correct by hand in a game on engine v2. */
export const EDITABLE_EFFECTS = ['dead', 'used_dead_vote', 'poisoned', 'drunk']

function setGhostVote(
  state: EngineState,
  playerId: string,
  isSpent: boolean,
): EngineState {
  return {
    ...state,
    day: {
      ...state.day,
      ghostVotesSpentByPlayerId: {
        ...state.day.ghostVotesSpentByPlayerId,
        [playerId]: isSpent,
      },
    },
  }
}

function addByHand(
  state: EngineState,
  playerId: string,
  effectType: string,
): EngineState {
  switch (effectType) {
    case 'dead':
      return updatePlayer(state, playerId, (player) => ({
        ...player,
        life: createDeadLifeState(),
      }))
    case 'used_dead_vote':
      return setGhostVote(state, playerId, true)
    case 'poisoned':
    case 'drunk':
      return applyStatusEffect(
        state,
        createTimedStatusEffect({ type: effectType, targetPlayerId: playerId }),
      )
    default:
      return state
  }
}

function removeByHand(
  state: EngineState,
  playerId: string,
  effectType: string,
): EngineState {
  switch (effectType) {
    case 'dead':
      return setGhostVote(
        revivePlayer(state, { targetPlayerId: playerId }),
        playerId,
        false,
      )
    case 'used_dead_vote':
      return setGhostVote(state, playerId, false)
    case 'poisoned':
    case 'drunk':
      return state.statusEffects
        .filter(
          ({ type, targetPlayerId }) =>
            type === effectType && targetPlayerId === playerId,
        )
        .reduce((next, { id }) => removeStatusEffect(next, id), state)
    default:
      return state
  }
}

export function addEffectByHand(
  game: Game,
  playerId: string,
  effectType: string,
): Game {
  const { state } = getEngine(game)
  const next = addByHand(state, playerId, effectType)
  return next === state
    ? game
    : attachEngine(
        addEffectToPlayer(game, playerId, effectType),
        refreshNightInformation(next),
      )
}

export function removeEffectByHand(
  game: Game,
  playerId: string,
  effectType: string,
): Game {
  const { state } = getEngine(game)
  const next = removeByHand(state, playerId, effectType)
  return next === state
    ? game
    : attachEngine(
        removeEffectFromPlayer(game, playerId, effectType),
        refreshNightInformation(next),
      )
}
