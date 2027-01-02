import type { ReactNode } from 'react'
import { useI18n } from '../../lib/i18n'
import { BackButton } from '../atoms'

type Props = {
  title: string
  aside?: ReactNode
  isOnline: boolean
  onBack?: () => void
  children: ReactNode
}

/** Header and background shared by every room screen. */
export function RoomLayout({
  title,
  aside,
  isOnline,
  onBack,
  children,
}: Props) {
  const { t } = useI18n()
  return (
    <div className='min-h-app bg-gradient-to-b from-grimoire-purple via-grimoire-dark to-grimoire-darker flex flex-col'>
      <div className='sticky top-0 z-10 bg-grimoire-dark/95 backdrop-blur-sm border-b border-mystic-gold/20 px-4 py-1'>
        <div className='flex items-center gap-2 max-w-lg mx-auto min-h-[44px]'>
          {onBack && <BackButton onClick={onBack} />}
          <h1 className='flex-1 min-w-0 truncate font-tarot text-base sm:text-lg text-parchment-100 tracking-wider uppercase'>
            {title}
          </h1>
          <div className='shrink-0 text-xs text-parchment-400'>{aside}</div>
        </div>
      </div>
      {!isOnline && (
        <p
          role='status'
          className='bg-amber-900/40 px-4 py-1.5 text-center text-xs text-amber-200'
        >
          {t.room.reconnecting}
        </p>
      )}
      {children}
    </div>
  )
}
