import { useI18n } from '../../lib/i18n'
import { Button, Icon } from '../atoms'
import { RoomLayout } from './RoomLayout'

type Props = {
  hasFailed: boolean
  onRetry: () => void
  onOnePhone: () => void
  onBack: () => void
}

/** Shown for the moment it takes to get a code, or when there isn't one. */
export function RoomOpening({ hasFailed, onRetry, onOnePhone, onBack }: Props) {
  const { t } = useI18n()
  return (
    <RoomLayout title={t.room.roomTitle} isOnline onBack={onBack}>
      <div className='flex-1 w-full max-w-sm mx-auto px-6 flex flex-col items-center justify-center text-center gap-3'>
        <Icon name='users' size='xl' className='text-mystic-gold' />
        <p role='status' className='mb-3 text-parchment-200'>
          {hasFailed ? t.room.openFailed : t.room.openingRoom}
        </p>
        {hasFailed && (
          <Button onClick={onRetry} fullWidth variant='gold'>
            {t.room.tryAgain}
          </Button>
        )}
        <Button onClick={onOnePhone} fullWidth variant='ghost'>
          {t.room.onePhone}
        </Button>
      </div>
    </RoomLayout>
  )
}
