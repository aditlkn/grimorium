import {
  Game,
  GameState,
  HistoryEntry,
  PlayerState,
  isAlive,
} from '../../../types'
import { perceive } from '../../../pipeline'
import { getNominatorsToday, getVotersToday } from '../../../game'
import { getCurrentRoleId } from '../../../identity'

export const GOOD_ROLE_IDS = new Set([
  'villager',
  'washerwoman',
  'librarian',
  'investigator',
  'chef',
  'empath',
  'fortune_teller',
  'undertaker',
  'monk',
  'ravenkeeper',
  'soldier',
  'virgin',
  'slayer',
  'mayor',
  'saint',
  'recluse',
  'drunk',
  'butler',
  'sweetheart',
  'sage',
  'klutz',
  'mutant',
  'barber',
  'clockmaker',
  'oracle',
  'seamstress',
  'flowergirl',
  'town_crier',
  'mathematician',
  'dreamer',
  'snake_charmer',
  'savant',
  'philosopher',
  'artist',
])

export const EVIL_ROLE_IDS = new Set([
  'imp',
  'scarlet_woman',
  'poisoner',
  'baron',
  'spy',
  'evil_twin',
  'witch',
  'cerenovus',
  'pit_hag',
  'fang_gu',
  'vigormortis',
  'no_dashii',
  'vortox',
])

const DEMON_ROLE_IDS = new Set([
  'imp',
  'fang_gu',
  'vigormortis',
  'no_dashii',
  'vortox',
])
const MINION_ROLE_IDS = new Set([
  'poisoner',
  'scarlet_woman',
  'baron',
  'spy',
  'evil_twin',
  'witch',
  'cerenovus',
  'pit_hag',
])

export function isGoodRoleId(roleId: string): boolean {
  return GOOD_ROLE_IDS.has(roleId)
}

export function isEvilRoleId(roleId: string): boolean {
  return EVIL_ROLE_IDS.has(roleId)
}

export function isRoleMalfunctioning(player: PlayerState): boolean {
  return player.effects.some(
    (effect) => effect.type === 'poisoned' || effect.type === 'drunk',
  )
}

export function countClosestMinionDistance(state: GameState): number {
  const demonIndices = state.players
    .map((player, index) => ({ player, index }))
    .filter(({ player }) => DEMON_ROLE_IDS.has(getCurrentRoleId(player)))
    .map(({ index }) => index)
  const minionIndices = state.players
    .map((player, index) => ({ player, index }))
    .filter(({ player }) => MINION_ROLE_IDS.has(getCurrentRoleId(player)))
    .map(({ index }) => index)

  if (demonIndices.length === 0 || minionIndices.length === 0) {
    return 0
  }

  const playerCount = state.players.length
  let closest = Number.MAX_SAFE_INTEGER

  for (const demonIndex of demonIndices) {
    for (const minionIndex of minionIndices) {
      const diff = Math.abs(demonIndex - minionIndex)
      closest = Math.min(closest, diff, playerCount - diff)
    }
  }

  return closest === Number.MAX_SAFE_INTEGER ? 0 : closest
}

export function countDeadEvilPlayers(
  state: GameState,
  observer: PlayerState,
): number {
  return state.players.filter((player) => {
    if (isAlive(player)) return false
    return perceive(player, observer, 'alignment', state).alignment === 'evil'
  }).length
}

export function playersShareAlignment(
  state: GameState,
  observer: PlayerState,
  firstPlayerId: string,
  secondPlayerId: string,
): boolean {
  const firstPlayer = state.players.find((player) => player.id === firstPlayerId)
  const secondPlayer = state.players.find((player) => player.id === secondPlayerId)
  if (!firstPlayer || !secondPlayer) return false

  return (
    perceive(firstPlayer, observer, 'alignment', state).alignment ===
    perceive(secondPlayer, observer, 'alignment', state).alignment
  )
}

/** The player with the character they had at the last such moment today. */
function asTheyWere(
  game: Game,
  player: PlayerState,
  didAct: (entry: HistoryEntry) => boolean,
): PlayerState {
  const then = [...game.history]
    .reverse()
    .find(didAct)
    ?.stateAfter.players.find(({ id }) => id === player.id)
  return then ? { ...player, roleId: then.roleId } : player
}

export function didDemonVoteToday(
  game: Game,
  observer: PlayerState,
  state: GameState,
): boolean {
  const voters = getVotersToday(game)
  return state.players.some(
    (player) =>
      voters.has(player.id) &&
      perceive(
        asTheyWere(
          game,
          player,
          ({ type, data }) =>
            type === 'vote' && (data.votedIds as string[]).includes(player.id),
        ),
        observer,
        'roleTeam',
        state,
      ).roleTeam === 'demon',
  )
}

export function didMinionNominateToday(
  game: Game,
  observer: PlayerState,
  state: GameState,
): boolean {
  const nominators = getNominatorsToday(game)
  return state.players.some(
    (player) =>
      nominators.has(player.id) &&
      perceive(
        asTheyWere(
          game,
          player,
          ({ type, data }) =>
            type === 'nomination' && data.nominatorId === player.id,
        ),
        observer,
        'roleTeam',
        state,
      ).roleTeam === 'minion',
  )
}
