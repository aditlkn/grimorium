import { useCallback, useEffect, useRef, useState } from 'react'
import {
  connectToRoom,
  createToken,
  type RoomConnection,
} from '../lib/room/connection'
import type { PlayerMessage, PlayerView, RoomError } from '../lib/room/protocol'
import {
  getPlayerSession,
  savePlayerSession,
  type PlayerSession,
} from '../lib/room/storage'

type Entry = { code: string; name: string; token: string }

/** Keeps a player's phone in a room. Their character is only held in memory. */
export function usePlayerRoom(linkCode: string | null) {
  const [session, setSession] = useState<PlayerSession | null>(() => {
    const saved = getPlayerSession()
    return saved && (!linkCode || saved.code === linkCode) ? saved : null
  })
  const [entry, setEntry] = useState<Entry | null>(session)
  const [view, setView] = useState<PlayerView | null>(null)
  const [roleId, setRoleId] = useState<string | null>(null)
  const [isOnline, setIsOnline] = useState(false)
  const [error, setError] = useState<RoomError | null>(null)
  const connection = useRef<RoomConnection | null>(null)

  const updateSession = useCallback(
    (change: Partial<PlayerSession>) =>
      setSession((current) => {
        if (!current) return current
        const next = { ...current, ...change }
        savePlayerSession(next)
        return next
      }),
    [],
  )

  useEffect(() => {
    if (!entry) return
    const { code, name, token } = entry
    let hasJoined = getPlayerSession()?.token === token
    const current = connectToRoom({
      code,
      getHello: () =>
        hasJoined ? { type: 'hello', token } : { type: 'join', name, token },
      onOnlineChange: setIsOnline,
      onMessage: (message) => {
        if (message.type === 'player_view') {
          const lastView = message.view
          hasJoined = true
          setView(lastView)
          if (lastView.you.hasSeenRole) setRoleId(null)
          setSession((saved) => {
            const next =
              saved?.token === token
                ? { ...saved, lastView }
                : { ...entry, guesses: {}, notes: '', lastView }
            savePlayerSession(next)
            return next
          })
        } else if (message.type === 'role') {
          setRoleId(message.roleId)
        } else if (
          message.type === 'error' &&
          message.error !== 'card_taken' &&
          message.error !== 'not_allowed'
        ) {
          setError(message.error)
          setRoleId(null)
          setEntry(null)
        }
      },
    })
    connection.current = current
    return () => current.close()
  }, [entry])

  const join = (code: string, name: string) => {
    setError(null)
    setEntry({ code, name, token: createToken() })
  }

  const leave = () => {
    savePlayerSession(null)
    setEntry(null)
    setSession(null)
    setView(null)
    setRoleId(null)
    setError(null)
  }

  const send = useCallback(
    (message: PlayerMessage) => connection.current?.send(message) ?? false,
    [],
  )

  return {
    session,
    view,
    roleId,
    isOnline,
    isJoining: !!entry && !view,
    error,
    join,
    leave,
    send,
    updateSession,
  }
}
