/**
 * What phones and the room server say to each other. Shared by the app and by
 * `server/`, so keep it free of React and of anything that needs a browser.
 *
 * The room never holds a secret: a character passes through on its way to one
 * phone and isn't stored, and the true Grimoire only arrives once the
 * storyteller reveals it to everyone.
 */

export const MAX_SEATS = 20
export const MAX_NAME_LENGTH = 30
export const ROOM_CODE_LENGTH = 4
/** No vowels or lookalikes, so codes are easy to read out and never spell words. */
export const ROOM_CODE_LETTERS = 'BCDFGHJKLMNPQRSTVWXZ'

export function normalizeRoomCode(input: string): string {
  return input
    .toUpperCase()
    .split('')
    .filter((letter) => ROOM_CODE_LETTERS.includes(letter))
    .join('')
    .slice(0, ROOM_CODE_LENGTH)
}

const TOKEN_PATTERN = /^[0-9a-f]{32}$/

export function isToken(value: unknown): value is string {
  return typeof value === 'string' && TOKEN_PATTERN.test(value)
}

export type RoomPhase = 'lobby' | 'draw' | 'playing' | 'revealed'

/** What everyone at the table can see about a player. */
export type TableSeat = {
  id: string
  name: string
  isDead: boolean
  hasUsedGhostVote: boolean
}

/** Where the game is, as anyone at the table could tell. */
export type GameStage =
  | {
      name: 'setup' | 'night' | 'dawn' | 'day' | 'nominations'
      round: number
    }
  | { name: 'vote'; round: number; nominatorId: string; nomineeId: string }
  | { name: 'ended'; winner: 'good' | 'evil' }

export type RevealedSeat = {
  id: string
  roleId: string
  isDrunk: boolean
}

/** What anyone at the table may know, so it can go on a shared screen. */
export type TableView = {
  code: string
  phase: RoomPhase
  /** The script's characters, for players to guess from. Empty until chosen. */
  scriptRoleIds: string[]
  cardCount: number
  takenCards: number[]
  table: TableSeat[]
  /** Null until the game starts. */
  stage: GameStage | null
  reveal: RevealedSeat[] | null
}

export type PlayerView = TableView & {
  you: { id: string; name: string; card: number | null; hasSeenRole: boolean }
}

export type SeatPhone = 'none' | 'connected' | 'away'

export type SpectatorView = TableView & {
  /**
   * By seat, and only until the cards are dealt. Later it could give away who
   * is using their phone at night.
   */
  phones: Record<string, SeatPhone> | null
}

export type HostSeat = {
  id: string
  name: string
  hasPhone: boolean
  isConnected: boolean
  card: number | null
  hasSeenRole: boolean
}

export type HostView = TableView & { seats: HostSeat[] }

/** Cards are numbered from 1. */
export type HostMessage =
  | { type: 'add_seat'; name: string }
  | { type: 'remove_seat'; seatId: string }
  | { type: 'move_seat'; seatId: string; by: 1 | -1 }
  /** Before the cards are dealt: players can join while this changes. */
  | { type: 'set_up'; cardCount: number; scriptRoleIds: string[] }
  /** `isAssigned` gives seat 1 card 1 and so on, instead of players choosing. */
  | { type: 'start_draw'; isAssigned: boolean }
  | { type: 'claim_card'; seatId: string; card: number }
  | { type: 'mark_seen'; seatId: string }
  | { type: 'show_role'; seatId: string; roleId: string }
  | { type: 'show_again'; seatId: string }
  | { type: 'unlink_phone'; seatId: string }
  | { type: 'start_game' }
  | { type: 'update_table'; table: TableSeat[]; stage: GameStage | null }
  | { type: 'reveal'; reveal: RevealedSeat[] }
  | { type: 'close_room' }

export type PlayerMessage =
  | { type: 'claim_card'; card: number }
  | { type: 'mark_seen' }

/** The first message on every connection says who is calling. */
export type HelloMessage =
  /** A shared screen. It takes no seat and can't do anything. */
  | { type: 'watch' }
  | { type: 'hello'; token: string }
  /**
   * The phone makes up its own token, so joining again after a dropped
   * connection finds the same seat.
   */
  | { type: 'join'; name: string; token: string }

export type RoomError =
  | 'no_room'
  | 'bad_token'
  | 'bad_name'
  | 'name_taken'
  | 'room_full'
  | 'already_started'
  | 'card_taken'
  | 'not_allowed'

export type ServerMessage =
  | { type: 'host_view'; view: HostView }
  | { type: 'player_view'; view: PlayerView }
  | { type: 'spectator_view'; view: SpectatorView }
  /** To one player: their character. */
  | { type: 'role'; roleId: string }
  /** To the storyteller: this player is waiting to be shown their character. */
  | { type: 'role_wanted'; seatId: string }
  | { type: 'error'; error: RoomError }

export type CreateRoomRequest = { cardCount: number }

export function isCardCount(value: unknown): value is number {
  return (
    Number.isInteger(value) && Number(value) >= 1 && Number(value) <= MAX_SEATS
  )
}
export type CreateRoomResponse = { code: string; hostToken: string }
