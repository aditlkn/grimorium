import { useCallback, useEffect, useRef, useState } from 'react'
import { connectToRoom, type RoomConnection } from '../lib/room/connection'
import type { HostMessage, HostView } from '../lib/room/protocol'
import type { HostRoom } from '../lib/room/storage'

const NO_SCRIPT: string[] = []

/** Keeps the storyteller's phone in its room and hands out characters. */
export function useHostRoom(room: HostRoom | null) {
  const [view, setView] = useState<HostView | null>(null)
  const [isOnline, setIsOnline] = useState(false)
  /** The room was closed or has expired. */
  const [isGone, setIsGone] = useState(false)
  const connection = useRef<RoomConnection | null>(null)
  const latestRoom = useRef(room)
  latestRoom.current = room

  useEffect(() => {
    if (!room) return
    let latest: HostView | null = null
    const current = connectToRoom({
      code: room.code,
      getHello: () => ({ type: 'hello', token: room.hostToken }),
      onOnlineChange: setIsOnline,
      onMessage: (message) => {
        if (message.type === 'host_view') {
          latest = message.view
          setView(message.view)
        } else if (message.type === 'role_wanted') {
          const { seatId } = message
          const card = latest?.seats.find((seat) => seat.id === seatId)?.card
          const roleId =
            card && latestRoom.current?.setup?.dealtRoleIds[card - 1]
          if (roleId) current.send({ type: 'show_role', seatId, roleId })
        } else if (
          message.type === 'error' &&
          (message.error === 'no_room' || message.error === 'bad_token')
        ) {
          setIsGone(true)
          current.close()
        }
      },
    })
    connection.current = current
    return () => current.close()
    // Anything else about the room can change without reconnecting.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room?.code, room?.hostToken])

  const send = useCallback(
    (message: HostMessage) => connection.current?.send(message) ?? false,
    [],
  )

  const playerCount = room?.playerCount
  const scriptRoleIds = room?.setup?.scriptRoleIds ?? NO_SCRIPT
  const isUpToDate =
    view?.cardCount === playerCount &&
    view?.scriptRoleIds.join() === scriptRoleIds.join()

  // The storyteller can change the game while offline; this catches up.
  useEffect(() => {
    if (!isOnline || view?.phase !== 'lobby' || isUpToDate || !playerCount) {
      return
    }
    send({ type: 'set_up', cardCount: playerCount, scriptRoleIds })
  }, [view, isOnline, isUpToDate, playerCount, scriptRoleIds, send])

  return { view, isOnline, isGone, send }
}

export type HostRoomLink = ReturnType<typeof useHostRoom>
