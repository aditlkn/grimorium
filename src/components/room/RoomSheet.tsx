import { useState } from 'react'
import type { GameRoomLink } from '../../hooks/useGameRoom'
import { useI18n } from '../../lib/i18n'
import { getReveal } from '../../lib/room/hostGame'
import type { Game } from '../../lib/types'
import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Icon,
} from '../atoms'
import { ConfirmDialog } from './ConfirmDialog'
import { RoomInvite } from './RoomInvite'
import { SeatRow } from './SeatRow'

type Props = {
  link: GameRoomLink
  game: Game
  onClose: () => void
}

/** Players' phones during a game: who is connected, and the big reveal. */
export function RoomSheet({ link, game, onClose }: Props) {
  const { t } = useI18n()
  const { room, view, isOnline, isGone, send } = link
  const [isRevealing, setIsRevealing] = useState(false)
  const [movingSeatId, setMovingSeatId] = useState<string | null>(null)

  if (isRevealing) {
    return (
      <ConfirmDialog
        title={t.room.revealGrimoire}
        help={t.room.revealHelp}
        stayLabel={t.common.cancel}
        confirmLabel={t.room.revealGrimoire}
        onStay={() => setIsRevealing(false)}
        onConfirm={() => {
          send({ type: 'reveal', reveal: getReveal(game, room) })
          setIsRevealing(false)
        }}
      />
    )
  }

  if (movingSeatId) {
    return (
      <ConfirmDialog
        title={t.room.changePhone}
        help={t.room.changePhoneHelp}
        stayLabel={t.common.cancel}
        confirmLabel={t.room.changePhone}
        onStay={() => setMovingSeatId(null)}
        onConfirm={() => {
          send({ type: 'unlink_phone', seatId: movingSeatId })
          setMovingSeatId(null)
        }}
      />
    )
  }

  const status = isGone
    ? t.room.roomGone
    : !isOnline
      ? t.room.reconnecting
      : view?.phase === 'revealed'
        ? t.room.revealed
        : ''

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='sm:mx-auto'>
        <DialogHeader className='px-12'>
          <DialogTitle className='text-lg'>{t.room.playerPhones}</DialogTitle>
          <DialogDescription className='mt-2 empty:hidden'>
            {status}
          </DialogDescription>
        </DialogHeader>
        <DialogBody className='px-4 pb-6 space-y-4'>
          {!isGone && (
            <>
              <Button
                onClick={() => setIsRevealing(true)}
                disabled={!isOnline || view?.phase !== 'playing'}
                fullWidth
                variant='gold'
              >
                <Icon name='eye' size='md' className='mr-2' />
                {t.room.revealGrimoire}
              </Button>
              <ul className='space-y-2'>
                {view?.seats.map((seat) => (
                  <SeatRow key={seat.id} seat={seat}>
                    {seat.hasPhone && (
                      <Button
                        onClick={() => setMovingSeatId(seat.id)}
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
              <RoomInvite code={room.code} />
            </>
          )}
        </DialogBody>
      </DialogContent>
    </Dialog>
  )
}
