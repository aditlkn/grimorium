import { useState, type ReactNode } from 'react'
import type { HostRoomLink } from '../../hooks/useHostRoom'
import { useI18n, interpolate } from '../../lib/i18n'
import { findSameName } from '../../lib/playerNames'
import { MAX_NAME_LENGTH } from '../../lib/room/protocol'
import type { HostRoom } from '../../lib/room/storage'
import { Button, Icon } from '../atoms'
import type { IconName } from '../atoms/icon'
import { ScreenFooter } from '../layouts/ScreenFooter'
import { RoomInvite } from './RoomInvite'
import { RoomLayout } from './RoomLayout'
import { SeatRow } from './SeatRow'

function RowButton({
  icon,
  label,
  isDisabled,
  onClick,
}: {
  icon: IconName
  label: string
  isDisabled: boolean
  onClick: () => void
}) {
  return (
    <button
      type='button'
      onClick={onClick}
      disabled={isDisabled}
      aria-label={label}
      className='w-10 h-11 flex items-center justify-center text-parchment-400 disabled:opacity-25 touch-manipulation'
    >
      <Icon name={icon} size='md' />
    </button>
  )
}

type Props = {
  room: HostRoom
  link: HostRoomLink
  onBack: () => void
  /** The quiet link under the list, for giving up on this room. */
  endLabel: string
  onEnd: () => void
  footer: ReactNode
}

/** The code and who has joined. Safe to show around: no characters. */
export function RoomLobby({
  room,
  link,
  onBack,
  endLabel,
  onEnd,
  footer,
}: Props) {
  const { t } = useI18n()
  const { view, isOnline, send } = link
  const [newName, setNewName] = useState('')

  const seats = view?.seats ?? []
  const trimmedName = newName.trim()
  const sameName = findSameName(
    trimmedName,
    seats.map((seat) => seat.name),
  )

  return (
    <RoomLayout
      title={t.room.roomTitle}
      aside={interpolate(t.room.joinedCount, {
        count: seats.length,
        total: room.playerCount,
      })}
      isOnline={isOnline}
      onBack={onBack}
    >
      <div className='flex-1 w-full max-w-lg mx-auto px-4 py-4 space-y-4'>
        <RoomInvite code={room.code} />
        {(!room.setup || seats.length > 1) && (
          <p className='text-xs text-parchment-400'>
            {!room.setup && `${t.room.shareNow} `}
            {seats.length > 1 && t.room.seatOrderHelp}
          </p>
        )}

        <ul className='space-y-2'>
          {seats.map((seat, index) => (
            <SeatRow key={seat.id} seat={seat}>
              <RowButton
                icon='chevronUp'
                label={interpolate(t.room.moveUp, { name: seat.name })}
                isDisabled={!isOnline || index === 0}
                onClick={() =>
                  send({ type: 'move_seat', seatId: seat.id, by: -1 })
                }
              />
              <RowButton
                icon='chevronDown'
                label={interpolate(t.room.moveDown, { name: seat.name })}
                isDisabled={!isOnline || index === seats.length - 1}
                onClick={() =>
                  send({ type: 'move_seat', seatId: seat.id, by: 1 })
                }
              />
              <RowButton
                icon='x'
                label={interpolate(t.room.remove, { name: seat.name })}
                isDisabled={!isOnline}
                onClick={() => send({ type: 'remove_seat', seatId: seat.id })}
              />
            </SeatRow>
          ))}
        </ul>

        {seats.length < room.playerCount && (
          <form
            onSubmit={(event) => {
              event.preventDefault()
              if (!trimmedName || sameName) return
              if (send({ type: 'add_seat', name: trimmedName })) setNewName('')
            }}
          >
            <div className='flex gap-2'>
              <input
                type='text'
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                placeholder={t.room.addWithoutPhone}
                aria-label={t.room.addWithoutPhone}
                maxLength={MAX_NAME_LENGTH}
                autoComplete='off'
                autoCapitalize='words'
                className='flex-1 min-w-0 bg-white/5 border border-parchment-500/30 text-base text-parchment-100 placeholder-parchment-500 rounded-xl px-4 py-2 focus:outline-none focus:border-mystic-gold/50'
              />
              <Button
                type='submit'
                variant='ghost'
                disabled={!trimmedName || !!sameName || !isOnline}
              >
                {t.room.add}
              </Button>
            </div>
            <p className='mt-2 text-sm text-amber-300 empty:hidden'>
              {sameName && interpolate(t.newGame.nameTaken, { name: sameName })}
            </p>
          </form>
        )}

        <button
          type='button'
          onClick={onEnd}
          className='mx-auto block min-h-[44px] text-xs text-parchment-400 underline underline-offset-4'
        >
          {endLabel}
        </button>
      </div>

      <ScreenFooter>{footer}</ScreenFooter>
    </RoomLayout>
  )
}
