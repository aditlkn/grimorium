import { useState, type CSSProperties, type ReactNode } from 'react'
import { useHostRoom } from '../../hooks/useHostRoom'
import { useWakeLock } from '../../hooks/useWakeLock'
import { useI18n, interpolate } from '../../lib/i18n'
import type { HostRoom } from '../../lib/room/storage'
import { Button, Icon } from '../atoms'
import { ConfirmDialog } from './ConfirmDialog'
import { RoomGone } from './RoomGone'
import { RoomLobby } from './RoomLobby'

type Props = {
  room: HostRoom
  isLobbyOpen: boolean
  onOpenLobby: () => void
  /** On to setting up the game. */
  onContinue: () => void
  onBack: () => void
  /** Everyone has been sent out, to deal on this phone instead. */
  onOnePhone: () => void
  /** The room is gone and players need a new code. */
  onNewRoom: () => void
  /** The new-game steps. */
  children: ReactNode
}

/** Keeps the room open, and its code within reach, during the new-game steps. */
export function SetupRoom({
  room,
  isLobbyOpen,
  onOpenLobby,
  onContinue,
  onBack,
  onOnePhone,
  onNewRoom,
  children,
}: Props) {
  const { t } = useI18n()
  const link = useHostRoom(room)
  const { view, isOnline, isGone, send } = link
  const [isEnding, setIsEnding] = useState(false)
  useWakeLock(true)

  if (isGone) {
    return <RoomGone actionLabel={t.room.newRoom} onAction={onNewRoom} />
  }

  const seatCount = view?.seats.length ?? 0
  const end = () => {
    // If offline, the room closes by itself a day later.
    send({ type: 'close_room' })
    onOnePhone()
  }

  return (
    <>
      {isLobbyOpen && (
        <RoomLobby
          room={room}
          link={link}
          onBack={onBack}
          endLabel={t.room.onePhone}
          onEnd={() => (seatCount > 0 ? setIsEnding(true) : end())}
          footer={
            <Button onClick={onContinue} fullWidth size='lg' variant='gold'>
              {t.room.setUpGame}
            </Button>
          }
        />
      )}
      {isEnding && (
        <ConfirmDialog
          title={t.room.onePhoneTitle}
          help={t.room.onePhoneHelp}
          stayLabel={t.room.keepOpen}
          confirmLabel={t.room.onePhone}
          onStay={() => setIsEnding(false)}
          onConfirm={end}
        />
      )}

      {/* Stays mounted under the lobby, so half-made choices aren't lost. */}
      <div
        hidden={isLobbyOpen}
        style={{ '--app-height': 'calc(100dvh - 2.75rem)' } as CSSProperties}
      >
        <button
          type='button'
          onClick={onOpenLobby}
          className='w-full h-11 px-4 bg-grimoire-darker border-b border-mystic-gold/20 text-xs text-parchment-300'
        >
          <span className='max-w-lg mx-auto flex items-center gap-2'>
            <Icon name='users' size='sm' className='text-mystic-gold' />
            <span className='font-tarot text-base tracking-[0.15em] text-mystic-gold'>
              {room.code}
            </span>
            <span role='status' className='flex-1 text-right'>
              {isOnline
                ? interpolate(t.room.joinedCount, {
                    count: seatCount,
                    total: room.playerCount,
                  })
                : t.room.reconnecting}
            </span>
            <Icon name='chevronRight' size='sm' />
          </span>
        </button>
        {children}
      </div>
    </>
  )
}
