import { useState } from 'react'
import { useHostRoom } from '../../hooks/useHostRoom'
import { useWakeLock } from '../../hooks/useWakeLock'
import { useI18n, interpolate } from '../../lib/i18n'
import type { HostSeat } from '../../lib/room/protocol'
import type { HostRoom } from '../../lib/room/storage'
import { Button, Icon } from '../atoms'
import { ScreenFooter } from '../layouts/ScreenFooter'
import { ManualGrimoireAssignment } from '../screens/ManualGrimoireAssignment'
import { CardDrawFlow } from './CardDrawFlow'
import { ConfirmDialog } from './ConfirmDialog'
import { RoomGone } from './RoomGone'
import { RoomLayout } from './RoomLayout'
import { RoomLobby } from './RoomLobby'
import { SeatRow } from './SeatRow'

type Props = {
  room: HostRoom
  onChange: (room: HostRoom) => void
  /** Choose the characters, or change them. */
  onSetUp: () => void
  /** Everyone has seen their character. Seats are in seating order. */
  onStart: (seats: HostSeat[]) => void
  onExit: () => void
  onClosed: () => void
}

/** The storyteller's side of joining and choosing cards. */
export function HostRoomScreen({
  room,
  onChange,
  onSetUp,
  onStart,
  onExit,
  onClosed,
}: Props) {
  const { t } = useI18n()
  const link = useHostRoom(room)
  const { view, isOnline, isGone, send } = link
  const [handedSeatId, setHandedSeatId] = useState<string | null>(null)
  const [isAssigning, setIsAssigning] = useState(false)
  const [isClosing, setIsClosing] = useState(false)
  useWakeLock(true)

  if (isGone) {
    return <RoomGone actionLabel={t.common.mainMenu} onAction={onClosed} />
  }

  const { setup, playerCount } = room
  const seats = view?.seats ?? []
  const isLobby = view ? view.phase === 'lobby' : !room.isDealing
  const missing = playerCount - seats.length
  const isFull = isOnline && missing === 0 && view?.cardCount === playerCount

  if (setup && isLobby && isAssigning) {
    return (
      <ManualGrimoireAssignment
        playerCount={playerCount}
        selectedRoles={setup.selectedRoles}
        names={seats.map((seat) => seat.name)}
        onComplete={(assignments) => {
          if (!send({ type: 'start_draw', isAssigned: true })) return
          const drunkIndex = assignments.findIndex((item) => item.isDrunk)
          onChange({
            ...room,
            isDealing: true,
            setup: {
              ...setup,
              dealtRoleIds: assignments.map((item) => item.roleId),
              drunkSeatId: seats[drunkIndex]?.id ?? null,
            },
          })
        }}
        onBack={() => setIsAssigning(false)}
      />
    )
  }

  const handed = seats.find((seat) => seat.id === handedSeatId)
  if (view && handed && !handed.hasSeenRole) {
    return (
      <CardDrawFlow
        key={handed.id}
        playerName={handed.name}
        cardCount={view.cardCount}
        takenCards={view.takenCards}
        card={handed.card}
        roleId={(handed.card && setup?.dealtRoleIds[handed.card - 1]) || null}
        isOnline={isOnline}
        onClaim={(card) =>
          send({ type: 'claim_card', seatId: handed.id, card })
        }
        onSeen={() => send({ type: 'mark_seen', seatId: handed.id })}
      />
    )
  }

  const closeDialog = isClosing && (
    <ConfirmDialog
      title={t.room.closeTitle}
      help={t.room.closeHelp}
      stayLabel={t.room.keepOpen}
      confirmLabel={t.room.closeConfirm}
      onStay={() => setIsClosing(false)}
      onConfirm={() => {
        // If offline, the room closes by itself a day later.
        send({ type: 'close_room' })
        onClosed()
      }}
    />
  )

  if (isLobby) {
    const deal = () => {
      if (!setup) return onSetUp()
      if (setup.isByHand) return setIsAssigning(true)
      if (send({ type: 'start_draw', isAssigned: false })) {
        onChange({ ...room, isDealing: true })
      }
    }
    return (
      <>
        <RoomLobby
          room={room}
          link={link}
          onBack={setup ? onSetUp : onExit}
          endLabel={t.room.closeConfirm}
          onEnd={() => setIsClosing(true)}
          footer={
            <Button
              onClick={deal}
              disabled={!!setup && !isFull}
              fullWidth
              size='lg'
              variant='gold'
            >
              {!setup
                ? t.room.setUpGame
                : missing > 0
                  ? interpolate(t.room.waitingForPlayers, { count: missing })
                  : missing < 0
                    ? interpolate(t.room.tooManyPlayers, { count: -missing })
                    : setup.isByHand
                      ? t.room.assignCharacters
                      : t.room.dealCards}
            </Button>
          }
        />
        {closeDialog}
      </>
    )
  }

  const readyCount = seats.filter((seat) => seat.hasSeenRole).length
  return (
    <RoomLayout
      title={t.room.drawTitle}
      aside={interpolate(t.room.readyCount, {
        count: readyCount,
        total: playerCount,
      })}
      isOnline={isOnline}
      onBack={onExit}
    >
      <div className='flex-1 w-full max-w-lg mx-auto px-4 py-4 space-y-4'>
        <ul className='space-y-2'>
          {seats.map((seat) => (
            <SeatRow key={seat.id} seat={seat} showProgress>
              {!seat.hasPhone && !seat.hasSeenRole && (
                <Button
                  onClick={() => setHandedSeatId(seat.id)}
                  disabled={!isOnline}
                  size='sm'
                  variant='gold'
                >
                  {t.room.handPhone}
                </Button>
              )}
              {seat.isConnected && seat.hasSeenRole && (
                <Button
                  onClick={() => send({ type: 'show_again', seatId: seat.id })}
                  disabled={!isOnline}
                  size='sm'
                  variant='ghost'
                >
                  {t.room.showAgain}
                </Button>
              )}
              {seat.hasPhone && !seat.hasSeenRole && (
                <Button
                  onClick={() =>
                    send({ type: 'unlink_phone', seatId: seat.id })
                  }
                  disabled={!isOnline}
                  size='sm'
                  variant='ghost'
                >
                  {t.room.changePhone}
                </Button>
              )}
            </SeatRow>
          ))}
        </ul>
        <button
          type='button'
          onClick={() => setIsClosing(true)}
          className='mx-auto block min-h-[44px] text-xs text-parchment-400 underline underline-offset-4'
        >
          {t.room.closeConfirm}
        </button>
      </div>

      <ScreenFooter>
        <Button
          onClick={() => onStart(seats)}
          disabled={!view || readyCount !== playerCount}
          fullWidth
          size='lg'
          variant='gold'
        >
          <Icon name='bookUser' size='md' className='mr-2' />
          {t.newGame.openGrimoire}
        </Button>
      </ScreenFooter>
      {closeDialog}
    </RoomLayout>
  )
}
