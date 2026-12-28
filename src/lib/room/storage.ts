import type { ScriptId } from '../scripts'
import type { PlayerView } from './protocol'

const HOST_KEY = 'grimoire_room'
const PLAYER_KEY = 'grimoire_player'

/** The game being played in a room. Only kept on the storyteller's phone. */
export type RoomSetup = {
  scriptId: ScriptId
  scriptRoleIds: string[]
  selectedRoles: string[]
  /** The storyteller gives everyone a character, instead of players drawing. */
  isByHand: boolean
  /** The character on each card, starting with card 1. */
  dealtRoleIds: string[]
  drunkSeatId: string | null
}

/** What the storyteller's phone keeps about its room. */
export type HostRoom = {
  code: string
  hostToken: string
  playerCount: number
  /** Null while the storyteller is still choosing the characters. */
  setup: RoomSetup | null
  /** Players are choosing or looking at their cards, so nothing can change. */
  isDealing: boolean
  /** Set once the game starts. */
  gameId: string | null
  seatIdByPlayerId: Record<string, string>
}

/**
 * What a player's phone keeps. Nothing the storyteller showed them belongs in
 * here: whoever picks up the phone must learn nothing certain from it.
 */
export type PlayerSession = {
  code: string
  token: string
  name: string
  /** What this player thinks, by seat. */
  guesses: Record<string, string>
  notes: string
  /** The table as last seen, for when the room is gone. */
  lastView: PlayerView | null
}

function read<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') as T | null
  } catch {
    return null
  }
}

function write(key: string, value: unknown) {
  if (value) localStorage.setItem(key, JSON.stringify(value))
  else localStorage.removeItem(key)
}

export const getHostRoom = () => read<HostRoom>(HOST_KEY)
export const saveHostRoom = (room: HostRoom | null) => write(HOST_KEY, room)

/** Whether players can still join it and the storyteller can still change it. */
export const isRoomOpen = (room: HostRoom | null): room is HostRoom =>
  !!room && !room.gameId && !room.isDealing

export const getPlayerSession = () => read<PlayerSession>(PLAYER_KEY)
export const savePlayerSession = (session: PlayerSession | null) =>
  write(PLAYER_KEY, session)
