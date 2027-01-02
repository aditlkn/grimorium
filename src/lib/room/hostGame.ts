import { getDrunkPlayer } from '../firstNightSetup'
import { getCurrentState, hasEffect, type Game } from '../types'
import type { GameStage, RevealedSeat, TableSeat } from './protocol'
import type { HostRoom } from './storage'

const getSeatId = (room: HostRoom, playerId: string) =>
  room.seatIdByPlayerId[playerId] ?? playerId

/**
 * Who is alive, as the table knows it. Night deaths are left out until the
 * day, so a phone never gives one away early.
 */
export function getPublicTable(game: Game, room: HostRoom): TableSeat[] {
  const lastPublic = [...game.history]
    .reverse()
    .find((entry) => entry.stateAfter.phase !== 'night')
  const state = lastPublic?.stateAfter ?? game.history[0].stateAfter

  return state.players.map((player) => ({
    id: getSeatId(room, player.id),
    name: player.name,
    isDead: hasEffect(player, 'dead'),
    hasUsedGhostVote: hasEffect(player, 'used_dead_vote'),
  }))
}

/** What the storyteller has open. Only the types used below matter. */
export type StorytellerScreen =
  | { type: 'voting'; nominatorId: string; nomineeId: string }
  | { type: string }

/**
 * Where the game is, for everyone to see. Null means nothing to announce yet,
 * so screens stay as they are.
 */
export function getStage(
  game: Game,
  room: HostRoom,
  screen: StorytellerScreen,
): GameStage | null {
  const { phase, round, winner } = getCurrentState(game)
  if ('nomineeId' in screen) {
    return {
      name: 'vote',
      round,
      nominatorId: getSeatId(room, screen.nominatorId),
      nomineeId: getSeatId(room, screen.nomineeId),
    }
  }
  switch (screen.type) {
    // Always the first stop after the deal, so it hints at no character.
    case 'night_prep':
    case 'night_prep_action':
      return { name: 'setup', round }
    case 'dawn':
      return { name: 'dawn', round }
    case 'death_reveal':
      return game.history[game.history.length - 1].type === 'day_started'
        ? { name: 'dawn', round }
        : null
    case 'nomination':
      return { name: 'nominations', round }
  }
  return phase === 'ended'
    ? { name: 'ended', winner: winner === 'townsfolk' ? 'good' : 'evil' }
    : { name: phase, round }
}

/** The true Grimoire, for the storyteller to reveal. */
export function getReveal(game: Game, room: HostRoom): RevealedSeat[] {
  const state = getCurrentState(game)
  const drunkId = getDrunkPlayer(state)?.id
  return state.players.map((player) => ({
    id: getSeatId(room, player.id),
    roleId: player.roleId,
    isDrunk: player.id === drunkId,
  }))
}
