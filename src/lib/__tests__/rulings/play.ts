import {
  addEffectToPlayer,
  addHistoryEntry,
  checkWinCondition,
  createGame,
  getNightRolesStatus,
  resolveNomination,
  startDay,
  startNight,
} from '../../game'
import { applyPipelineChanges, resolveIntent } from '../../pipeline'
import type { Intent, PipelineResult } from '../../pipeline/types'
import {
  buildTransformationStateChanges,
  type TransformationTarget,
} from '../../transformations'
import { getCurrentState, hasEffect, type Game } from '../../types'

/**
 * Plays out one ruling. Each player is named after the character they were
 * dealt, so `player(game, 'sage')` is that person whatever they become.
 */
export const deal = (...roleIds: string[]): Game =>
  createGame(
    'Ruling',
    'sects-and-violets',
    roleIds.map((roleId) => ({ name: roleId, roleId })),
  )
export const firstDay = (game: Game) => startDay(startNight(game))

export const player = (game: Game, name: string) =>
  getCurrentState(game).players.find((p) => p.name === name)!
export const has = (game: Game, name: string, effect: string) =>
  hasEffect(player(game, name), effect)
export const winner = (game: Game) =>
  checkWinCondition(getCurrentState(game), game)
/** Who still has a turn tonight, as `player:character`. */
export const waiting = (game: Game) =>
  getNightRolesStatus(game)
    .filter(({ status }) => status === 'pending')
    .map((turn) => `${turn.playerName}:${turn.systemStepId ?? turn.roleId}`)

function settle(game: Game, result: PipelineResult | null, choice?: unknown) {
  let settled = result
  while (settled?.type === 'needs_input') settled = settled.resume(choice)
  return settled ? applyPipelineChanges(game, settled.stateChanges) : game
}
const resolve = (game: Game, intent: Intent, choice?: unknown) =>
  settle(game, resolveIntent(intent, getCurrentState(game), game), choice)

export const kill = (game: Game, by: string, target: string, choice?: string) =>
  resolve(
    game,
    {
      type: 'kill',
      sourceId: player(game, by).id,
      targetId: player(game, target).id,
      cause: 'demon',
    },
    choice && player(game, choice).id,
  )
export const execute = (game: Game, name: string, cause = 'execution') =>
  resolve(game, { type: 'execute', playerId: player(game, name).id, cause })
export const nominate = (game: Game, by: string, nominee: string) =>
  settle(
    game,
    resolveNomination(game, player(game, by).id, player(game, nominee).id),
  )

export const give = (
  game: Game,
  name: string,
  effect: string,
  data?: Record<string, unknown>,
) => addEffectToPlayer(game, player(game, name).id, effect, data)

/** They take their turn tonight, or are told something if `step` is given. */
export const act = (game: Game, name: string, step?: string) =>
  addHistoryEntry(game, {
    type: 'night_action',
    message: [],
    data: {
      playerId: player(game, name).id,
      roleId: player(game, name).roleId,
      systemStepId: step,
    },
  })

export const become = (
  game: Game,
  changes: Record<string, Omit<TransformationTarget, 'playerId'>>,
  cause = 'pit_hag_change',
) =>
  applyPipelineChanges(
    game,
    buildTransformationStateChanges(getCurrentState(game), {
      kind: 'role_change',
      source: { cause },
      targets: Object.entries(changes).map(([name, change]) => ({
        includeNewRoleInitialEffects: true,
        ...change,
        playerId: player(game, name).id,
      })),
    }),
  )
