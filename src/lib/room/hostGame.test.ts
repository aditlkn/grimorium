import { describe, expect, it } from 'vitest'
import { addEffectTo, makePlayer, makeState } from '../__tests__/helpers'
import type { Game, GameState } from '../types'
import { getPublicTable, getReveal, getStage } from './hostGame'
import type { HostRoom } from './storage'

const room: HostRoom = {
  code: 'BCDF',
  hostToken: 'host',
  playerCount: 2,
  setup: null,
  isDealing: true,
  gameId: 'game',
  seatIdByPlayerId: { p1: 'seat-1', p2: 'seat-2' },
}

function gameWith(states: GameState[]): Game {
  return {
    id: 'game',
    name: 'Game',
    scriptId: 'trouble-brewing',
    createdAt: 0,
    storytellerNotes: '',
    history: states.map((stateAfter, index) => ({
      id: String(index),
      timestamp: index,
      type: 'effect_added',
      message: [],
      data: {},
      stateAfter,
    })),
  }
}

const imp = makePlayer({ id: 'p1', name: 'Akshay', roleId: 'imp' })
const chef = makePlayer({ id: 'p2', name: 'Priya', roleId: 'chef' })
const deadChef = addEffectTo(chef, 'dead')
const day = (players = [imp, chef]) => makeState({ phase: 'day', players })
const night = (players = [imp, chef]) => makeState({ phase: 'night', players })

describe('what phones show about the table', () => {
  it('keeps a night death secret until the day', () => {
    const killed = [day(), night(), night([imp, deadChef])]
    expect(getPublicTable(gameWith(killed), room)[1].isDead).toBe(false)

    const morning = [...killed, day([imp, deadChef])]
    expect(getPublicTable(gameWith(morning), room)[1].isDead).toBe(true)
  })

  it('still shows an execution once the next night starts', () => {
    const history = [day(), day([imp, deadChef]), night([imp, deadChef])]
    expect(getPublicTable(gameWith(history), room)[1].isDead).toBe(true)
  })

  it('shows a spent ghost vote', () => {
    const spent = addEffectTo(deadChef, 'used_dead_vote')
    const [, seat] = getPublicTable(gameWith([day([imp, spent])]), room)
    expect(seat).toEqual({
      id: 'seat-2',
      name: 'Priya',
      isDead: true,
      hasUsedGhostVote: true,
    })
  })

  it('never includes a character', () => {
    const table = JSON.stringify(getPublicTable(gameWith([day()]), room))
    expect(table).not.toMatch(/imp|chef/)
  })
})

it('reveals the current characters and who was the Drunk', () => {
  const drunk = addEffectTo(chef, 'drunk', { actualRole: 'drunk' })
  expect(getReveal(gameWith([day([imp, drunk])]), room)).toEqual([
    { id: 'seat-1', roleId: 'imp', isDrunk: false },
    { id: 'seat-2', roleId: 'chef', isDrunk: true },
  ])
})

describe('the stage of the game', () => {
  const at = (state: GameState, type: string) =>
    getStage(gameWith([state]), room, { type })

  it('follows the storyteller', () => {
    expect(at(night(), 'night_prep')).toEqual({ name: 'setup', round: 1 })
    expect(at(night(), 'night_action')).toEqual({ name: 'night', round: 1 })
    expect(at(day(), 'dawn')).toEqual({ name: 'dawn', round: 1 })
    expect(at(day(), 'day')).toEqual({ name: 'day', round: 1 })
    expect(at(day(), 'nomination')).toEqual({ name: 'nominations', round: 1 })
    const ended = makeState({ phase: 'ended', winner: 'demon', players: [] })
    expect(at(ended, 'game_over')).toEqual({ name: 'ended', winner: 'evil' })
  })

  it('names a vote by seat', () => {
    const screen = { type: 'voting', nominatorId: 'p1', nomineeId: 'p2' }
    expect(getStage(gameWith([day()]), room, screen)).toEqual({
      name: 'vote',
      round: 1,
      nominatorId: 'seat-1',
      nomineeId: 'seat-2',
    })
  })

  it('is dawn while night deaths are announced, and waits for other deaths', () => {
    const game = gameWith([night(), day()])
    game.history[1].type = 'day_started'
    const reveal = { type: 'death_reveal' }
    expect(getStage(game, room, reveal)?.name).toBe('dawn')
    expect(getStage(gameWith([day()]), room, reveal)).toBeNull()
  })
})
