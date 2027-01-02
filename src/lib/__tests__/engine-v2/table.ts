import {
  applyStatusEffect,
  createAliveLifeState,
  createEngineState,
  createLethalIntent,
  createTimedStatusEffect,
  getEngineNightQueue,
  isEvilRoleId,
  runLethalIntent,
  type EnginePhase,
  type EngineState,
} from '../../engine-v2'
import { BUILTIN_SCRIPTS } from '../../scripts'

/** One player per character, in seat order. Each is named after their character. */
export function seat(roleIds: string[], phase: EnginePhase = 'other_night') {
  return createEngineState(
    roleIds.map((roleId) => ({
      id: roleId,
      name: roleId,
      roleId,
      alignment: isEvilRoleId(roleId) ? 'evil' : 'good',
      life: createAliveLifeState(),
    })),
    phase,
  )
}

export function poison(state: EngineState, playerId: string) {
  return applyStatusEffect(
    state,
    createTimedStatusEffect({ type: 'poisoned', targetPlayerId: playerId }),
  )
}

export function kill(state: EngineState, playerId: string) {
  return runLethalIntent(
    state,
    createLethalIntent({
      kind: 'kill',
      targetPlayerId: playerId,
      cause: 'storyteller_arbitrary',
      phase: state.phase,
    }),
  ).state
}

/** Who the Storyteller still has to wake tonight, in order. */
export function toWake(state: EngineState) {
  return getEngineNightQueue(state, BUILTIN_SCRIPTS['sects-and-violets']).map(
    (entry) => entry.playerId,
  )
}

export function isDead(state: EngineState, playerId: string) {
  const player = state.players.find(({ id }) => id === playerId)
  return player?.life.projection.trueState === 'dead'
}

/** The winners the Storyteller has been asked to confirm. */
export function proposedWinners(state: EngineState) {
  return state.pendingStorytellerChoices.flatMap(({ onResolve }) =>
    (onResolve ?? []).flatMap((action) =>
      action.kind === 'resolve_game_outcome' ? [action.winner] : [],
    ),
  )
}
