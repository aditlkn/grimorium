import { DurableObject } from 'cloudflare:workers'
import {
  ROOM_CODE_LENGTH,
  ROOM_CODE_LETTERS,
  isCardCount,
  isToken,
  type CreateRoomRequest,
  type CreateRoomResponse,
  type HelloMessage,
  type HostMessage,
  type PlayerMessage,
  type RoomError,
  type ServerMessage,
} from '../../src/lib/room/protocol'
import {
  applyHostMessage,
  applyPlayerMessage,
  createRoom,
  getHostView,
  getPlayerView,
  getSpectatorView,
  isWaitingForRole,
  joinRoom,
  type Result,
  type Room,
} from './room'

type Env = { ROOMS: DurableObjectNamespace<GameRoom> }

/** Who a connection belongs to. It survives the room going to sleep. */
type Caller =
  | { kind: 'host' }
  | { kind: 'watcher' }
  | { kind: 'player'; seatId: string; token: string }

const ROOM_KEY = 'room'
const MAX_MESSAGE_LENGTH = 16_000
/** A room is forgotten once nothing has happened in it for this long. */
const ROOM_LIFETIME_MS = 24 * 60 * 60 * 1000

function pickRandom(alphabet: string, length: number): string {
  // Values past the last full copy of the alphabet are skipped, so every
  // letter is equally likely.
  const limit = 256 - (256 % alphabet.length)
  let result = ''
  while (result.length < length) {
    for (const byte of crypto.getRandomValues(new Uint8Array(length))) {
      if (byte < limit && result.length < length) {
        result += alphabet[byte % alphabet.length]
      }
    }
  }
  return result
}

/** One game. Messages are handled one at a time, which settles card races. */
export class GameRoom extends DurableObject<Env> {
  private room: Room | null = null

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    // Answered without waking the room, so quiet phones cost nothing.
    ctx.setWebSocketAutoResponse(
      new WebSocketRequestResponsePair('ping', 'pong'),
    )
    ctx.blockConcurrencyWhile(async () => {
      this.room = (await ctx.storage.get<Room>(ROOM_KEY)) ?? null
    })
  }

  /** Returns null when the code is already in use. */
  async create(
    code: string,
    request: CreateRoomRequest,
  ): Promise<string | null> {
    if (this.room) return null
    const hostToken = crypto.randomUUID()
    await this.save(createRoom({ code, hostToken, ...request }))
    return hostToken
  }

  async fetch(): Promise<Response> {
    const { 0: client, 1: server } = new WebSocketPair()
    this.ctx.acceptWebSocket(server)
    if (!this.room) {
      this.send(server, { type: 'error', error: 'no_room' })
      server.close(4004, 'no_room')
    }
    return new Response(null, { status: 101, webSocket: client })
  }

  async webSocketMessage(socket: WebSocket, raw: string | ArrayBuffer) {
    if (typeof raw !== 'string' || raw.length > MAX_MESSAGE_LENGTH) {
      return socket.close(1009, 'too_big')
    }
    let message: unknown
    try {
      message = JSON.parse(raw)
    } catch {
      return socket.close(1003, 'bad_message')
    }
    if (!message || typeof message !== 'object') {
      return socket.close(1003, 'bad_message')
    }
    if (!this.room) return socket.close(4004, 'no_room')

    const caller = this.getCaller(socket)
    if (!caller) return this.handleHello(socket, message as HelloMessage)
    if (caller.kind === 'host') {
      return this.handleHost(socket, message as HostMessage)
    }
    if (caller.kind === 'watcher') return
    await this.update(
      socket,
      applyPlayerMessage(this.room, caller.seatId, message as PlayerMessage),
      caller.seatId,
    )
  }

  webSocketClose(socket: WebSocket) {
    this.sendRoomViews(socket)
  }

  webSocketError(socket: WebSocket) {
    this.sendRoomViews(socket)
  }

  async alarm() {
    await this.close()
  }

  private async close() {
    for (const socket of this.ctx.getWebSockets()) socket.close(4004, 'no_room')
    this.room = null
    await this.ctx.storage.deleteAlarm()
    await this.ctx.storage.deleteAll()
  }

  private async handleHello(socket: WebSocket, message: HelloMessage) {
    const room = this.room!

    if (message.type === 'watch') {
      socket.serializeAttachment({ kind: 'watcher' })
      return this.sendRoomViews()
    }

    if (message.type === 'join') {
      const { token, name } = message
      if (!isToken(token)) return this.sendError(socket, 'not_allowed')
      if (!room.seats.some((seat) => seat.token === token)) {
        const result = joinRoom(room, name, crypto.randomUUID(), token)
        if ('error' in result) return this.sendError(socket, result.error)
        const seat = result.room.seats.find((item) => item.token === token)!
        socket.serializeAttachment({ kind: 'player', seatId: seat.id, token })
        return this.update(socket, result, seat.id)
      }
    }

    if (typeof message.token === 'string') {
      if (message.token === room.hostToken) {
        socket.serializeAttachment({ kind: 'host' })
        this.sendRoomViews()
        for (const { seatId } of this.getPlayers()) this.askForRole(seatId)
        return
      }
      const seat = room.seats.find((item) => item.token === message.token)
      if (seat) {
        const caller = { kind: 'player', seatId: seat.id, token: message.token }
        socket.serializeAttachment(caller)
        this.send(socket, {
          type: 'player_view',
          view: getPlayerView(room, seat.id)!,
        })
        this.sendRoomViews()
        return this.askForRole(seat.id)
      }
    }

    this.sendError(socket, 'bad_token')
    socket.close(4001, 'bad_token')
  }

  private async handleHost(socket: WebSocket, message: HostMessage) {
    const room = this.room!
    if (message.type === 'close_room') return this.close()
    if (message.type === 'show_role') {
      // Passed straight on to that player and never stored.
      if (!isWaitingForRole(room, message.seatId)) return
      for (const player of this.getPlayers()) {
        if (player.seatId === message.seatId) {
          this.send(player.socket, {
            type: 'role',
            roleId: String(message.roleId),
          })
        }
      }
      return
    }
    await this.update(
      socket,
      applyHostMessage(room, message, crypto.randomUUID()),
      'seatId' in message ? message.seatId : undefined,
    )
    if (message.type === 'start_draw') {
      for (const { seatId } of this.getPlayers()) this.askForRole(seatId)
    }
  }

  /** Saves a change, then tells everyone. `seatId` is whoever it was about. */
  private async update(socket: WebSocket, result: Result, seatId?: string) {
    if ('error' in result) return this.sendError(socket, result.error)
    await this.save(result.room)

    for (const player of this.getPlayers()) {
      const view = getPlayerView(result.room, player.seatId)
      const seat = result.room.seats.find((item) => item.id === player.seatId)
      if (view && seat?.token === player.token) {
        this.send(player.socket, { type: 'player_view', view })
      } else {
        // Removed from the room, or moved to another phone.
        this.sendError(player.socket, 'bad_token')
        player.socket.close(4001, 'bad_token')
      }
    }
    this.sendRoomViews()
    if (seatId) this.askForRole(seatId)
  }

  private async save(room: Room) {
    this.room = room
    await this.ctx.storage.put(ROOM_KEY, room)
    await this.ctx.storage.setAlarm(Date.now() + ROOM_LIFETIME_MS)
  }

  private askForRole(seatId: string) {
    if (!this.room || !isWaitingForRole(this.room, seatId)) return
    if (!this.getPlayers().some((player) => player.seatId === seatId)) return
    for (const host of this.getHosts()) {
      this.send(host, { type: 'role_wanted', seatId })
    }
  }

  /** To the storyteller and any shared screen, who see phones come and go. */
  private sendRoomViews(closing?: WebSocket) {
    if (!this.room) return
    const connected = new Set(
      this.getPlayers()
        .filter((player) => player.socket !== closing)
        .map((player) => player.seatId),
    )
    const view = getHostView(this.room, connected)
    for (const host of this.getHosts()) {
      if (host !== closing) this.send(host, { type: 'host_view', view })
    }
    const spectatorView = getSpectatorView(this.room, connected)
    for (const watcher of this.getWatchers()) {
      if (watcher !== closing) {
        this.send(watcher, { type: 'spectator_view', view: spectatorView })
      }
    }
  }

  private getCaller(socket: WebSocket): Caller | null {
    return socket.deserializeAttachment() as Caller | null
  }

  private getHosts(): WebSocket[] {
    return this.ctx
      .getWebSockets()
      .filter((socket) => this.getCaller(socket)?.kind === 'host')
  }

  private getWatchers(): WebSocket[] {
    return this.ctx
      .getWebSockets()
      .filter((socket) => this.getCaller(socket)?.kind === 'watcher')
  }

  private getPlayers() {
    return this.ctx.getWebSockets().flatMap((socket) => {
      const caller = this.getCaller(socket)
      return caller?.kind === 'player' ? [{ ...caller, socket }] : []
    })
  }

  private sendError(socket: WebSocket, error: RoomError) {
    this.send(socket, { type: 'error', error })
  }

  private send(socket: WebSocket, message: ServerMessage) {
    try {
      socket.send(JSON.stringify(message))
    } catch {
      // Already gone; it will catch up when it reconnects.
    }
  }
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function parseCreateRequest(body: unknown): CreateRoomRequest | null {
  const { cardCount } = (body ?? {}) as Partial<CreateRoomRequest>
  return isCardCount(cardCount) ? { cardCount } : null
}

export default {
  async fetch(request, env): Promise<Response> {
    const { pathname } = new URL(request.url)
    if (request.method === 'OPTIONS')
      return new Response(null, { headers: CORS })

    if (request.method === 'POST' && pathname === '/rooms') {
      const body = parseCreateRequest(await request.json().catch(() => null))
      if (!body)
        return new Response('Bad request', { status: 400, headers: CORS })
      for (let attempt = 0; attempt < 10; attempt++) {
        const code = pickRandom(ROOM_CODE_LETTERS, ROOM_CODE_LENGTH)
        const hostToken = await env.ROOMS.getByName(code).create(code, body)
        if (hostToken) {
          const response: CreateRoomResponse = { code, hostToken }
          return Response.json(response, { headers: CORS })
        }
      }
      return new Response('No free code', { status: 503, headers: CORS })
    }

    const code = pathname.match(/^\/rooms\/([A-Z]+)$/)?.[1]
    if (
      code?.length === ROOM_CODE_LENGTH &&
      request.headers.get('Upgrade') === 'websocket'
    ) {
      return env.ROOMS.getByName(code).fetch(request)
    }
    return new Response('Not found', { status: 404, headers: CORS })
  },
} satisfies ExportedHandler<Env>
