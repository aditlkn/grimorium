import { useEffect, useState } from 'react'
import { connectToRoom } from '../lib/room/connection'
import type { SpectatorView } from '../lib/room/protocol'

/** Follows a room from a shared screen, without taking a seat. */
export function useTableView(code: string) {
  const [view, setView] = useState<SpectatorView | null>(null)
  const [isOnline, setIsOnline] = useState(false)
  const [isGone, setIsGone] = useState(false)

  useEffect(() => {
    const connection = connectToRoom({
      code,
      getHello: () => ({ type: 'watch' }),
      onOnlineChange: setIsOnline,
      onMessage: (message) => {
        if (message.type === 'spectator_view') {
          setView(message.view)
        } else if (message.type === 'error' && message.error === 'no_room') {
          setIsGone(true)
          connection.close()
        }
      },
    })
    return () => connection.close()
  }, [code])

  return { view, isOnline, isGone }
}
