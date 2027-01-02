import { useEffect, useMemo, useState } from 'react'
import {
  getPublicTable,
  getStage,
  type StorytellerScreen,
} from '../lib/room/hostGame'
import { ROOMS_URL } from '../lib/room/connection'
import { getHostRoom } from '../lib/room/storage'
import type { Game } from '../lib/types'
import { useHostRoom } from './useHostRoom'

/** Keeps players' phones and any shared screen in step with the game. */
export function useGameRoom(game: Game, screen: StorytellerScreen) {
  const [room] = useState(() => {
    const saved = ROOMS_URL ? getHostRoom() : null
    return saved?.gameId === game.id ? saved : null
  })
  const { view, isOnline, isGone, send } = useHostRoom(room)

  // Deaths are held back while the storyteller is telling everyone.
  const isAnnouncing = screen.type === 'dawn' || screen.type === 'death_reveal'
  const latest = useMemo(
    () => ({
      table: room ? getPublicTable(game, room) : [],
      stage: room && getStage(game, room, screen),
    }),
    [game, room, screen],
  )

  useEffect(() => {
    if (!view || !isOnline) return
    if (view.phase === 'draw') {
      send({ type: 'start_game' })
      return
    }
    const table = isAnnouncing ? view.table : latest.table
    const stage = latest.stage ?? view.stage
    const isBehind =
      JSON.stringify([view.table, view.stage]) !==
      JSON.stringify([table, stage])
    if (isBehind) send({ type: 'update_table', table, stage })
  }, [view, isOnline, isAnnouncing, latest, send])

  return room && { room, view, isOnline, isGone, send }
}

export type GameRoomLink = NonNullable<ReturnType<typeof useGameRoom>>
