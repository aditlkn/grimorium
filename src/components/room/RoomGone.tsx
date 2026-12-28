import { useI18n } from '../../lib/i18n'
import { Button } from '../atoms'
import { RoomLayout } from './RoomLayout'

type Props = { actionLabel: string; onAction: () => void }

/** The storyteller's room was closed or has expired. */
export function RoomGone({ actionLabel, onAction }: Props) {
  const { t } = useI18n()
  return (
    <RoomLayout title={t.room.roomTitle} isOnline>
      <div className='flex-1 px-6 flex flex-col items-center justify-center text-center gap-6'>
        <p className='text-parchment-200'>{t.room.roomGone}</p>
        <Button onClick={onAction} variant='gold'>
          {actionLabel}
        </Button>
      </div>
    </RoomLayout>
  )
}
