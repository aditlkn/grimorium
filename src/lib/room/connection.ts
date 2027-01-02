import type {
  CreateRoomRequest,
  CreateRoomResponse,
  HelloMessage,
  HostMessage,
  PlayerMessage,
  ServerMessage,
} from './protocol'

/**
 * Where the room server lives. Without one, everything about rooms stays
 * hidden and games are dealt by passing one phone around.
 */
export const ROOMS_URL: string | null =
  import.meta.env.VITE_ROOMS_URL ||
  (import.meta.env.DEV && typeof window !== 'undefined'
    ? `http://${window.location.hostname}:8787`
    : null)

const PING_EVERY_MS = 20_000
const PONG_WITHIN_MS = 6_000
const MAX_RETRY_MS = 5_000

export async function requestRoom(
  request: CreateRoomRequest,
): Promise<CreateRoomResponse> {
  const response = await fetch(`${ROOMS_URL}/rooms`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
    // Slow venue Wi-Fi shouldn't leave the storyteller waiting forever.
    signal: AbortSignal.timeout?.(10_000),
  })
  if (!response.ok) throw new Error(`Room server answered ${response.status}`)
  return response.json()
}

/** Works on plain http too, where `crypto.randomUUID` is missing. */
export function createToken(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('')
}

type Options = {
  code: string
  /** Asked for on every connection, as a player only joins once. */
  getHello: () => HelloMessage
  onMessage: (message: ServerMessage) => void
  onOnlineChange: (isOnline: boolean) => void
}

export type RoomConnection = {
  /** False when offline: nothing is queued, so the caller can try again. */
  send: (message: HostMessage | PlayerMessage) => boolean
  close: () => void
}

/**
 * Stays connected to a room. Phones drop the connection whenever they lock,
 * so this reconnects as soon as the screen is back.
 */
export function connectToRoom({
  code,
  getHello,
  onMessage,
  onOnlineChange,
}: Options): RoomConnection {
  const url = `${ROOMS_URL!.replace(/^http/, 'ws')}/rooms/${code}`
  let socket: WebSocket | null = null
  let isClosed = false
  let attempts = 0
  let retryTimer: number | undefined
  let pongTimer: number | undefined

  const drop = () => {
    window.clearTimeout(pongTimer)
    pongTimer = undefined
    const old = socket
    socket = null
    old?.close()
    onOnlineChange(false)
  }

  const retry = () => {
    drop()
    if (isClosed) return
    window.clearTimeout(retryTimer)
    const delay = Math.min(500 * 2 ** attempts, MAX_RETRY_MS)
    attempts += 1
    retryTimer = window.setTimeout(open, delay)
  }

  const open = () => {
    window.clearTimeout(retryTimer)
    const current = new WebSocket(url)
    socket = current
    // Ignores anything from a connection that has since been replaced.
    const ifCurrent =
      <T>(handler: (event: T) => void) =>
      (event: T) => {
        if (socket === current) handler(event)
      }
    current.onopen = ifCurrent(() => {
      attempts = 0
      current.send(JSON.stringify(getHello()))
      onOnlineChange(true)
    })
    current.onmessage = ifCurrent((event: MessageEvent<string>) => {
      window.clearTimeout(pongTimer)
      pongTimer = undefined
      if (event.data !== 'pong') onMessage(JSON.parse(event.data))
    })
    current.onclose = ifCurrent(retry)
  }

  // A dead connection can look open for minutes, so ask for a sign of life.
  const check = () => {
    if (socket?.readyState !== WebSocket.OPEN || pongTimer) return
    socket.send('ping')
    pongTimer = window.setTimeout(retry, PONG_WITHIN_MS)
  }

  const handleWake = () => {
    if (document.visibilityState !== 'visible') return
    if (socket?.readyState === WebSocket.OPEN) {
      check()
    } else {
      attempts = 0
      drop()
      open()
    }
  }

  const pingTimer = window.setInterval(check, PING_EVERY_MS)
  document.addEventListener('visibilitychange', handleWake)
  window.addEventListener('online', handleWake)
  open()

  return {
    send: (message) => {
      if (socket?.readyState !== WebSocket.OPEN) return false
      socket.send(JSON.stringify(message))
      return true
    },
    close: () => {
      isClosed = true
      window.clearTimeout(retryTimer)
      window.clearInterval(pingTimer)
      document.removeEventListener('visibilitychange', handleWake)
      window.removeEventListener('online', handleWake)
      drop()
    },
  }
}
