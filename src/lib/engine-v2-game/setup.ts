import {
  createAliveLifeState,
  createEngineState,
  setEnginePhase,
  type EngineState,
} from '../engine-v2'
import { assignDrunk, canMoveDrunk, getDrunkPlayer } from '../firstNightSetup'
import { reorderPlayers } from '../game'
import { getCurrentAlignment } from '../identity'
import { getScriptForGame } from '../scripts'
import { getCurrentState } from '../types'
import type { Game } from '../types'
import { refreshNightInformation } from '../engine-v2/roleTriggers'
import { applyAnswers, getInfoChoice } from './choices'
import { readPacket, type Shown } from './packets'
import { attachEngine, getEngine } from './store'
import type { EngineV2Game, PreparedAnswer } from './types'

const SCRIPTS_ON_ENGINE_V2 = ['trouble-brewing']

export function runsOnEngineV2(scriptId: string): boolean {
  return SCRIPTS_ON_ENGINE_V2.includes(scriptId)
}

/** Keeps whatever the Storyteller has changed by hand so far. */
function createFirstNight(game: Game): EngineState {
  const state = getCurrentState(game)
  const drunkId = getDrunkPlayer(state)?.id
  const before = getEngine(game).state
  const setup = createEngineState(
    state.players.map((player) => ({
      id: player.id,
      name: player.name,
      roleId: player.id === drunkId ? 'drunk' : player.roleId,
      alignment: getCurrentAlignment(player),
      gainedAbility:
        player.id === drunkId
          ? { roleId: player.roleId, heldAs: 'drunk' }
          : undefined,
      life:
        before.players.find(({ id }) => id === player.id)?.life ??
        createAliveLifeState(),
    })),
    'setup',
    getScriptForGame(game)?.roles ?? null,
  )

  return setEnginePhase(
    {
      ...setup,
      statusEffects: before.statusEffects.filter(
        ({ sourcePlayerId }) => !sourcePlayerId,
      ),
      day: {
        ...setup.day,
        ghostVotesSpentByPlayerId: before.day.ghostVotesSpentByPlayerId,
      },
    },
    'first_night',
  )
}

/** Puts a game that has just reached its first night on engine v2. */
export function startEngineV2(game: Game): Game {
  return restartFirstNight({
    ...game,
    engineV2: { state: createEngineState([]), answers: {} },
  })
}

/** Only for before anyone has acted, as it starts the night over. */
function restartFirstNight(
  game: Game,
  answers: EngineV2Game['answers'] = getEngine(game).answers,
): Game {
  // Who the red herring is belongs in the Grimoire from the start.
  const state = createFirstNight(game)
  const settled = state.pendingStorytellerChoices.reduce(
    (next, { id, onResolve, sourcePlayerId, sourceRoleId }) =>
      onResolve?.every(({ kind }) => kind === 'set_note_selected_player') &&
      answers[id] &&
      sourcePlayerId &&
      sourceRoleId
        ? applyAnswers(next, answers, sourcePlayerId, sourceRoleId)
        : next,
    state,
  )
  return attachEngine(game, settled, { answers })
}

export function canChangeSetup(game: Game): boolean {
  return canMoveDrunk(game)
}

export function chooseDrunk(game: Game, playerId: string): Game {
  return canChangeSetup(game)
    ? restartFirstNight(assignDrunk(game, playerId))
    : game
}

export function reseat(game: Game, playerIds: string[]): Game {
  const next = reorderPlayers(game, playerIds)
  if (next === game) return game

  const { state } = getEngine(game)
  if (state.phase === 'first_night' && canChangeSetup(game)) {
    return restartFirstNight(next)
  }
  return attachEngine(
    next,
    refreshNightInformation({
      ...state,
      players: playerIds.flatMap(
        (playerId) => state.players.find(({ id }) => id === playerId) ?? [],
      ),
    }),
  )
}

export type Preparation = {
  playerId: string
  roleId: string
  /** Null while there's still something to choose. */
  result: { shown: Shown | null; redHerringId?: string } | null
}

/** Whoever the Storyteller decides something for before the first night. */
export function getPreparations(game: Game): Preparation[] {
  const { answers } = getEngine(game)
  const fresh = createFirstNight(game)
  const seats = fresh.players.map(({ id }) => id)
  const seen = new Set<string>()

  return fresh.pendingStorytellerChoices.flatMap<Preparation>((choice) => {
    const { sourcePlayerId: playerId, sourceRoleId: roleId } = choice
    if (!playerId || !roleId || !getInfoChoice(fresh, playerId, roleId)) {
      return []
    }
    if (seen.has(playerId)) return []
    seen.add(playerId)

    const answered = applyAnswers(fresh, answers, playerId, roleId)
    if (getInfoChoice(answered, playerId, roleId)) {
      return [{ playerId, roleId, result: null }]
    }

    const packet = answered.pendingInformation.find(
      (candidate) => candidate.playerId === playerId,
    )
    return [
      {
        playerId,
        roleId,
        result: {
          shown: packet ? readPacket(packet, seats) : null,
          redHerringId: packet ? undefined : answers[choice.id]?.value,
        },
      },
    ]
  })
}

/** The night before this player's questions have been answered. */
export function openPreparation(game: Game): EngineState {
  return createFirstNight(game)
}

export function savePreparation(
  game: Game,
  answers: { [choiceId: string]: PreparedAnswer },
): Game {
  return restartFirstNight(game, { ...getEngine(game).answers, ...answers })
}
