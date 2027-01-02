import type { ReactNode } from 'react'
import { useI18n, interpolate } from '../../lib/i18n'
import type { HostSeat } from '../../lib/room/protocol'
import { cn } from '../../lib/utils'

type Props = {
  seat: HostSeat
  /** While cards are being chosen. */
  showProgress?: boolean
  children?: ReactNode
}

/** A player as the storyteller sees them. Safe to show: no characters. */
export function SeatRow({ seat, showProgress = false, children }: Props) {
  const { t } = useI18n()
  const connection = !seat.hasPhone
    ? t.room.noPhone
    : seat.isConnected
      ? t.room.connected
      : t.room.away
  const progress = seat.hasSeenRole
    ? t.room.ready
    : seat.card
      ? interpolate(t.room.looking, { card: seat.card })
      : t.room.choosing

  return (
    <li className='flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 pl-4 pr-2 py-1.5 min-h-[3.5rem]'>
      <div className='flex-1 min-w-0'>
        <p className='truncate text-sm font-medium text-parchment-100'>
          {seat.name}
        </p>
        <p className='flex items-center gap-1.5 text-xs text-parchment-400'>
          <span
            aria-hidden='true'
            className={cn(
              'w-1.5 h-1.5 shrink-0 rounded-full',
              seat.isConnected ? 'bg-emerald-400' : 'bg-parchment-500/50',
            )}
          />
          {showProgress ? `${progress} · ${connection}` : connection}
        </p>
      </div>
      {children}
    </li>
  )
}
