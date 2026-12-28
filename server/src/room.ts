import { findSameName } from '../../src/lib/playerNames'
import {
  MAX_NAME_LENGTH,
  MAX_SEATS,
  type GameStage,
  isCardCount,
  type HostMessage,
  type HostView,
  type PlayerMessage,
  type PlayerView,
  type RevealedSeat,
  type RoomError,
  type RoomPhase,
  type SpectatorView,
  type TableSeat,
  type TableView,
} from '../../src/lib/room/protocol'

/** The rules of a room, with no networking or storage. */

type Seat = {
  id: string
  name: string
  /** Null for someone playing through the storyteller's phone. */
  token: string | null
  card: number | null
  hasSeenRole: boolean
}

export type Room = {
  code: string
  hostToken: string
  phase: RoomPhase
  scriptRoleIds: string[]
  cardCount: number
  /** Clockwise around the table. */
  seats: Seat[]
  /** Set once the game starts; before that everyone is simply alive. */
  table: TableSeat[] | null
  stage: GameStage | null
  reveal: RevealedSeat[] | null
}

export type Result = { room: Room } | { error: RoomError }

export function createRoom(input: {
  code: string
  hostToken: string
  cardCount: number
}): Room {
  return {
    ...input,
    phase: 'lobby',
    scriptRoleIds: [],
    seats: [],
    table: null,
    stage: null,
    reveal: null,
  }
}

/** Copied field by field, so nothing extra can slip through to players. */
function readStage(value: unknown): GameStage | null {
  const stage = (value ?? {}) as Record<string, unknown>
  const round = Number(stage.round) || 0
  switch (stage.name) {
    case 'setup':
    case 'night':
    case 'dawn':
    case 'day':
    case 'nominations':
      return { name: stage.name, round }
    case 'vote':
      return {
        name: 'vote',
        round,
        nominatorId: String(stage.nominatorId),
        nomineeId: String(stage.nomineeId),
      }
    case 'ended':
      return {
        name: 'ended',
        winner: stage.winner === 'good' ? 'good' : 'evil',
      }
    default:
      return null
  }
}

function isScript(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= 200 &&
    value.every((id) => typeof id === 'string' && id.length <= 50)
  )
}

function cleanName(name: unknown): string {
  return typeof name === 'string' ? name.trim().replace(/\s+/g, ' ') : ''
}

function updateSeat(room: Room, seatId: string, change: Partial<Seat>): Room {
  return {
    ...room,
    seats: room.seats.map((seat) =>
      seat.id === seatId ? { ...seat, ...change } : seat,
    ),
  }
}

function addSeat(
  room: Room,
  rawName: unknown,
  id: string,
  token: string | null,
): Result {
  const name = cleanName(rawName)
  if (!name || name.length > MAX_NAME_LENGTH) return { error: 'bad_name' }

  const sameName = findSameName(
    name,
    room.seats.map((seat) => seat.name),
  )
  if (sameName) {
    // Someone who has been playing without a phone can pick one up.
    const seat = room.seats.find((item) => item.name === sameName)
    return token && seat && !seat.token
      ? { room: updateSeat(room, seat.id, { token }) }
      : { error: 'name_taken' }
  }

  if (room.phase !== 'lobby') return { error: 'already_started' }
  if (room.seats.length >= room.cardCount) return { error: 'room_full' }
  return {
    room: {
      ...room,
      seats: [
        ...room.seats,
        { id, name, token, card: null, hasSeenRole: false },
      ],
    },
  }
}

export function joinRoom(
  room: Room,
  name: unknown,
  seatId: string,
  token: string,
): Result {
  return addSeat(room, name, seatId, token)
}

/** The first claim to arrive wins; asking again for your own card is fine. */
function claimCard(room: Room, seatId: string, card: unknown): Result {
  const seat = room.seats.find((item) => item.id === seatId)
  if (!seat || room.phase !== 'draw') return { error: 'not_allowed' }
  if (
    typeof card !== 'number' ||
    !Number.isInteger(card) ||
    card < 1 ||
    card > room.cardCount
  ) {
    return { error: 'not_allowed' }
  }
  if (seat.card === card) return { room }
  if (seat.card !== null) return { error: 'not_allowed' }
  if (room.seats.some((item) => item.card === card)) {
    return { error: 'card_taken' }
  }
  return { room: updateSeat(room, seatId, { card }) }
}

function markSeen(room: Room, seatId: string): Result {
  const seat = room.seats.find((item) => item.id === seatId)
  if (!seat || seat.card === null) return { error: 'not_allowed' }
  return { room: updateSeat(room, seatId, { hasSeenRole: true }) }
}

export function applyPlayerMessage(
  room: Room,
  seatId: string,
  message: PlayerMessage,
): Result {
  switch (message.type) {
    case 'claim_card':
      return claimCard(room, seatId, message.card)
    case 'mark_seen':
      return markSeen(room, seatId)
    default:
      return { error: 'not_allowed' }
  }
}

/** What the storyteller can change about a room. */
export function applyHostMessage(
  room: Room,
  message: Exclude<HostMessage, { type: 'show_role' | 'close_room' }>,
  newSeatId: string,
): Result {
  switch (message.type) {
    case 'add_seat':
      return addSeat(room, message.name, newSeatId, null)

    case 'remove_seat':
      if (room.phase !== 'lobby') return { error: 'not_allowed' }
      return {
        room: {
          ...room,
          seats: room.seats.filter((seat) => seat.id !== message.seatId),
        },
      }

    case 'move_seat': {
      const from = room.seats.findIndex((seat) => seat.id === message.seatId)
      const to = from + message.by
      if (
        (room.phase !== 'lobby' && room.phase !== 'draw') ||
        from === -1 ||
        Math.abs(message.by) !== 1 ||
        !room.seats[to]
      ) {
        return { error: 'not_allowed' }
      }
      const seats = [...room.seats]
      ;[seats[from], seats[to]] = [seats[to], seats[from]]
      return { room: { ...room, seats } }
    }

    case 'set_up': {
      const { cardCount, scriptRoleIds } = message
      if (
        room.phase !== 'lobby' ||
        !isCardCount(cardCount) ||
        !isScript(scriptRoleIds)
      ) {
        return { error: 'not_allowed' }
      }
      // More people may already be in than there are cards. The storyteller
      // decides who sits out, and can't deal until then.
      return { room: { ...room, cardCount, scriptRoleIds } }
    }

    case 'start_draw':
      if (room.phase !== 'lobby' || room.seats.length !== room.cardCount) {
        return { error: 'not_allowed' }
      }
      return {
        room: {
          ...room,
          phase: 'draw',
          seats: message.isAssigned
            ? room.seats.map((seat, index) => ({ ...seat, card: index + 1 }))
            : room.seats,
        },
      }

    case 'claim_card':
      return claimCard(room, message.seatId, message.card)

    case 'mark_seen':
      return markSeen(room, message.seatId)

    case 'show_again': {
      const seat = room.seats.find((item) => item.id === message.seatId)
      if (!seat?.token || seat.card === null) return { error: 'not_allowed' }
      return { room: updateSeat(room, seat.id, { hasSeenRole: false }) }
    }

    case 'unlink_phone':
      return { room: updateSeat(room, message.seatId, { token: null }) }

    case 'start_game':
      if (
        room.phase !== 'draw' ||
        room.seats.some((seat) => !seat.hasSeenRole)
      ) {
        return { error: 'not_allowed' }
      }
      return { room: { ...room, phase: 'playing' } }

    case 'update_table':
      if (room.phase !== 'playing' && room.phase !== 'revealed') {
        return { error: 'not_allowed' }
      }
      if (!Array.isArray(message.table) || message.table.length > MAX_SEATS) {
        return { error: 'not_allowed' }
      }
      return {
        room: {
          ...room,
          stage: readStage(message.stage),
          // Only what players may see, as above.
          table: message.table.map((seat) => ({
            id: String(seat.id),
            name: String(seat.name),
            isDead: seat.isDead === true,
            hasUsedGhostVote: seat.hasUsedGhostVote === true,
          })),
        },
      }

    case 'reveal':
      if (room.phase !== 'playing' || !Array.isArray(message.reveal)) {
        return { error: 'not_allowed' }
      }
      return {
        room: {
          ...room,
          phase: 'revealed',
          reveal: message.reveal.slice(0, MAX_SEATS).map((seat) => ({
            id: String(seat.id),
            roleId: String(seat.roleId),
            isDrunk: seat.isDrunk === true,
          })),
        },
      }

    default:
      return { error: 'not_allowed' }
  }
}

/** A player holding a card who hasn't been shown what it is. */
export function isWaitingForRole(room: Room, seatId: string): boolean {
  const seat = room.seats.find((item) => item.id === seatId)
  return !!seat && !!seat.token && seat.card !== null && !seat.hasSeenRole
}

function getTableView(room: Room): TableView {
  return {
    code: room.code,
    phase: room.phase,
    scriptRoleIds: room.scriptRoleIds,
    cardCount: room.cardCount,
    // Sorted, so the order doesn't give away who took which.
    takenCards: room.seats
      .flatMap((seat) => (seat.card === null ? [] : [seat.card]))
      .sort((a, b) => a - b),
    table:
      room.table ??
      room.seats.map(({ id, name }) => ({
        id,
        name,
        isDead: false,
        hasUsedGhostVote: false,
      })),
    // Rooms opened before stages existed have none.
    stage: room.stage ?? null,
    reveal: room.reveal,
  }
}

export function getPlayerView(room: Room, seatId: string): PlayerView | null {
  const seat = room.seats.find((item) => item.id === seatId)
  if (!seat) return null
  const { id, name, card, hasSeenRole } = seat
  return { ...getTableView(room), you: { id, name, card, hasSeenRole } }
}

export function getSpectatorView(
  room: Room,
  connectedSeatIds: ReadonlySet<string>,
): SpectatorView {
  const getPhone = ({ id, token }: Seat) =>
    !token ? 'none' : connectedSeatIds.has(id) ? 'connected' : 'away'
  return {
    ...getTableView(room),
    phones:
      room.phase === 'lobby'
        ? Object.fromEntries(
            room.seats.map((seat) => [seat.id, getPhone(seat)]),
          )
        : null,
  }
}

export function getHostView(
  room: Room,
  connectedSeatIds: ReadonlySet<string>,
): HostView {
  return {
    ...getTableView(room),
    seats: room.seats.map(({ id, name, token, card, hasSeenRole }) => ({
      id,
      name,
      hasPhone: token !== null,
      isConnected: connectedSeatIds.has(id),
      card,
      hasSeenRole,
    })),
  }
}
