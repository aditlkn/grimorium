import { expect, it } from 'vitest'
import { resolveStorytellerChoice } from '../../engine-v2'
import { getBlockStatus, getNominatorsToday, getNomineesToday } from '../../game'
import { getScript } from '../../scripts'
import { getRole } from '../../roles'
import { canBeDrunk } from '../../scripts/drunk'
import { getCurrentState } from '../../types'
import type { Game } from '../../types'
import {
  chooseDrunk,
  decide,
  endDay,
  endNight,
  finishRoleReveal,
  finishTurn,
  getEngine,
  getNightTurns,
  getOpenNomination,
  getTurnStep,
  getUrgentChoice,
  nominatePlayer,
  openTurn,
  pickPlayers,
  recordVotes,
  settle,
  shoot,
} from '..'
import { reload, startGame } from './helpers'

/** The same numbers every time, so that a failure can be looked into. */
function createRandom(seed: number) {
  let value = seed
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296
    return value / 4294967296
  }
}

function playRandomGame(seed: number): Game {
  const random = createRandom(seed)
  const pick = <T>(items: T[]): T => items[Math.floor(random() * items.length)]
  const shuffle = <T>(items: T[]): T[] =>
    items
      .map((item) => ({ item, order: random() }))
      .sort((a, b) => a.order - b.order)
      .map(({ item }) => item)

  const ofTeam = (team: string) =>
    shuffle(
      (getScript('trouble-brewing')?.roles ?? []).filter(
        (roleId) => getRole(roleId)?.roleTeam === team && roleId !== 'drunk',
      ),
    )
  const hasDrunk = random() < 0.5
  const size = 6 + Math.floor(random() * 6)
  const roleIds = shuffle([
    'imp',
    ...ofTeam('minion').slice(0, 2),
    ...ofTeam('outsider').slice(0, 1),
    ...ofTeam('townsfolk').slice(0, size - 4),
  ])

  let game = startGame(roleIds, hasDrunk ? ['drunk'] : undefined)
  if (hasDrunk) {
    game = chooseDrunk(
      game,
      pick(getCurrentState(game).players.filter(({ roleId }) => canBeDrunk(roleId))).id,
    )
  }

  const decideAll = () => {
    for (;;) {
      const choice = getUrgentChoice(getEngine(game).state)
      if (!choice) break
      game = decide(game, pick(choice.candidatePlayerIds))
    }
    game = settle(reload(game))
  }
  const ids = () => getCurrentState(game).players.map(({ id }) => id)
  const isOver = () => getCurrentState(game).phase === 'ended'

  const playNight = () => {
    for (;;) {
      const told = getCurrentState(game).players.find(({ effects }) =>
        effects.some(({ type }) => type === 'pending_role_reveal'),
      )
      if (told) game = finishRoleReveal(game, told.id)

      const turn = getNightTurns(game).find(
        ({ status, systemStepId }) => status === 'pending' && !systemStepId,
      )
      if (!turn) break

      const player = getCurrentState(game).players.find(
        ({ id }) => id === turn.playerId,
      )
      expect(player?.roleId).toBe(turn.roleId)

      let state = openTurn(game, turn)
      let targetIds: string[] = []
      let step = getTurnStep(game, state, turn)
      expect(step).not.toBeNull()
      while (step && step.type !== 'show') {
        if (step.type === 'choice') {
          state = resolveStorytellerChoice(
            state,
            step.choice.id,
            pick(step.choice.candidatePlayerIds),
          )
        } else {
          targetIds = shuffle(ids()).slice(0, step.pick.count)
          state = pickPlayers(state, turn, step.pick, targetIds)
        }
        step = getTurnStep(game, state, turn)
      }
      game = finishTurn(game, state, turn, {
        targetIds,
        shown: step?.type === 'show' ? step.shown : null,
      })
      decideAll()
      if (isOver()) return
    }
    game = reload(endNight(game))
  }

  const playDay = () => {
    const slayer = getCurrentState(game).players.find(({ effects }) =>
      effects.some(({ type }) => type === 'slayer_bullet') &&
      effects.every(({ type }) => type !== 'dead'),
    )
    if (slayer && random() < 0.3) {
      game = shoot(game, slayer.id, pick(ids()))
      decideAll()
      if (isOver()) return
    }

    for (let count = 0; count < 3; count += 1) {
      const nominator = pick(
        getCurrentState(game).players.filter(
          ({ id, effects }) =>
            !getNominatorsToday(game).has(id) &&
            effects.every(({ type }) => type !== 'dead'),
        ),
      )
      const nominee = pick(
        ids().filter(
          (id) => id !== nominator?.id && !getNomineesToday(game).has(id),
        ),
      )
      if (!nominator || !nominee) break
      game = nominatePlayer(game, nominator.id, nominee)
      decideAll()
      if (isOver()) return
      if (!getOpenNomination(game)) break
      game = recordVotes(game, ids().filter(() => random() < 0.6))
      expect(getBlockStatus(game)?.playerId ?? null).toBe(
        getEngine(game).state.day.block.nomineeId,
      )
    }
    game = endDay(game)
    decideAll()
  }

  for (let round = 0; round < 15 && !isOver(); round += 1) {
    playNight()
    if (!isOver()) playDay()
  }
  return game
}

it('plays random games without getting stuck', () => {
  let finished = 0
  for (let seed = 1; seed <= 25; seed += 1) {
    const game = playRandomGame(seed)
    const { players, winner } = getCurrentState(game)
    if (winner) finished += 1

    for (const player of getEngine(game).state.players) {
      const projected = players.find(({ id }) => id === player.id)
      expect(
        projected?.effects.some(({ type }) => type === 'dead'),
      ).toBe(player.life.projection.publicState === 'dead')
    }
  }
  expect(finished).toBeGreaterThan(0)
}, 20_000)
