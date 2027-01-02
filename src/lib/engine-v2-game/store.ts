import { addHistoryEntry, endGame, type WinReasonDetails } from '../game'
import type { EngineState } from '../engine-v2/state'
import type { EffectToAdd } from '../roles/types'
import { getCurrentState } from '../types'
import type { Game, HistoryEntry, PlayerState } from '../types'
import { projectPlayers } from './projection'
import type { EngineV2Game } from './types'

export type NewEntry = Omit<HistoryEntry, 'id' | 'timestamp' | 'stateAfter'>

export function getEngine(game: Game): EngineV2Game {
  if (!game.engineV2) throw new Error('This game is not on engine v2.')
  return game.engineV2
}

/** Puts the engine's players in the latest entry, whatever effects did there. */
export function attachEngine(
  game: Game,
  state: EngineState,
  changes: Partial<EngineV2Game> = {},
): Game {
  const latest = game.history.at(-1)
  if (!latest) return game

  const players = projectPlayers(state, latest.stateAfter.players)
  return {
    ...game,
    // Notices repeat what's on screen, and the trace is only for the Lab.
    engineV2: {
      ...getEngine(game),
      ...changes,
      state: { ...state, storytellerNotices: [], lastResolutionTrace: null },
    },
    history: [
      ...game.history.slice(0, -1),
      { ...latest, stateAfter: { ...latest.stateAfter, players } },
    ],
  }
}

function getRoleChanges(before: PlayerState[], game: Game): NewEntry[] {
  return getCurrentState(game).players.flatMap<NewEntry>((player) => {
    const previous = before.find(({ id }) => id === player.id)
    if (!previous || previous.roleId === player.roleId) return []
    return [
      {
        type: 'role_changed',
        message: [
          {
            type: 'i18n',
            key: 'history.roleChanged',
            params: { player: player.id, role: player.roleId },
          },
        ],
        data: {
          playerId: player.id,
          fromRole: previous.roleId,
          toRole: player.roleId,
        },
      },
    ]
  })
}

/** Saves what the engine did, with what the history should say about it. */
export function commit(
  game: Game,
  state: EngineState,
  entries: NewEntry[] = [],
  {
    addEffects,
    ...changes
  }: Partial<EngineV2Game> & {
    addEffects?: Record<string, EffectToAdd[]>
  } = {},
): Game {
  const before = getCurrentState(game).players
  const isVisible =
    entries.length > 0 ||
    JSON.stringify(projectPlayers(state, before)) !== JSON.stringify(before)
  if (!isVisible) {
    return attachEngine(game, state, changes)
  }

  // An entry without a message keeps the change out of the history screen.
  const toAdd = entries.length
    ? entries
    : [{ type: 'effect_added' as const, message: [], data: {} }]
  const recorded = toAdd.reduce(
    (next, entry, index) =>
      addHistoryEntry(
        next,
        entry,
        undefined,
        index === toAdd.length - 1 ? addEffects : undefined,
      ),
    game,
  )
  const attached = attachEngine(recorded, state, changes)

  return getRoleChanges(before, attached).reduce(
    (next, entry) => attachEngine(addHistoryEntry(next, entry), state),
    attached,
  )
}

/** Ends the game once the Storyteller has agreed that someone won. */
export function recordOutcome(game: Game): Game {
  const { gameOutcome } = getEngine(game).state
  if (!gameOutcome.ended || !gameOutcome.winner) return game
  if (getCurrentState(game).phase === 'ended') return game

  return endGame(
    game,
    gameOutcome.winner,
    getWinReason(gameOutcome.winner, gameOutcome.sourceRoleId),
  )
}

export function getWinReason(
  winner: 'townsfolk' | 'demon',
  sourceRoleId?: string,
): WinReasonDetails {
  switch (sourceRoleId) {
    case undefined:
      return {
        code: winner === 'townsfolk' ? 'all_demons_dead' : 'final_two_alive',
      }
    case 'saint':
      return { code: 'martyrdom_execution' }
    case 'mayor':
      return { code: 'mayor_peaceful_victory' }
    default:
      return { code: 'special_ability', sourceRoleId }
  }
}
