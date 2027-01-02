import { resolveStorytellerChoice, type EngineState } from '../../engine-v2'
import { createGame, startNight } from '../../game'
import { getCurrentState } from '../../types'
import type { Game } from '../../types'
import {
  finishRoleReveal,
  finishTurn,
  getNightTurns,
  getTurnStep,
  openTurn,
  pickPlayers,
  settle,
  startEngineV2,
  type Shown,
} from '..'

/** Saved and loaded again, as happens whenever the page reloads. */
export const reload = (game: Game): Game => JSON.parse(JSON.stringify(game))

/** Players are named after their character. */
export function startGame(roleIds: string[], undealtRoleIds?: string[]): Game {
  return startEngineV2(
    startNight({
      ...createGame(
        'Test',
        'trouble-brewing',
        roleIds.map((roleId) => ({ name: roleId, roleId })),
      ),
      undealtRoleIds,
    }),
  )
}

export function id(game: Game, name: string): string {
  const player = getCurrentState(game).players.find((p) => p.name === name)
  if (!player) throw new Error(`No ${name}`)
  return player.id
}

export function player(game: Game, name: string) {
  return getCurrentState(game).players.find((p) => p.name === name)!
}

export const has = (game: Game, name: string, type: string) =>
  player(game, name).effects.some((effect) => effect.type === type)

export const waiting = (game: Game) =>
  getNightTurns(game)
    .filter(({ status, systemStepId }) => status === 'pending' && !systemStepId)
    .map(({ roleId }) => roleId)

type Plan = {
  targets?: string[]
  /** Values for the Storyteller's questions, or the first one offered. */
  answers?: string[]
}

/** Plays one player's turn the way the screen does. */
export function playTurn(
  game: Game,
  name: string,
  { targets = [], answers = [] }: Plan = {},
  roleId = player(game, name).roleId,
): { game: Game; shown: Shown | null; questions: string[] } {
  const turn = { playerId: id(game, name), roleId }
  const targetIds = targets.map((target) => id(game, target))
  const remaining = [...answers]
  const questions: string[] = []
  let state: EngineState = openTurn(game, turn)
  let shown: Shown | null = null

  for (let step = getTurnStep(game, state, turn); step; ) {
    if (step.type === 'show') {
      shown = step.shown
      break
    }
    if (step.type === 'choice') {
      questions.push(step.choice.id)
      state = resolveStorytellerChoice(
        state,
        step.choice.id,
        remaining.shift() ?? step.choice.candidatePlayerIds[0],
      )
    } else {
      state = pickPlayers(state, turn, step.pick, targetIds)
    }
    step = getTurnStep(game, state, turn)
  }

  return {
    game: settle(reload(finishTurn(game, state, turn, { targetIds, shown }))),
    shown,
    questions,
  }
}

export const revealNewRole = (game: Game, name: string) =>
  finishRoleReveal(game, id(game, name))
