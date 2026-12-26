import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'
import { Icon } from '../atoms'
import type { IconName } from '../atoms/icon'

export type PlayerCardVariant = 'gold' | 'blue' | 'red'

const variantStyles: Record<
  PlayerCardVariant,
  { selected: string; mark: string }
> = {
  gold: {
    selected: 'border-mystic-gold bg-mystic-gold/15',
    mark: 'bg-mystic-gold text-grimoire-dark',
  },
  blue: {
    selected: 'border-blue-400 bg-blue-900/50',
    mark: 'bg-blue-400 text-grimoire-dark',
  },
  red: {
    selected: 'border-red-500 bg-red-900/50',
    mark: 'bg-red-500 text-white',
  },
}

/** Holds player cards, three to a row. */
export function PlayerCardGrid({ children }: { children: ReactNode }) {
  return <div className='grid grid-cols-3 gap-2'>{children}</div>
}

type PlayerCardProps = {
  name: string
  icon: ReactNode
  /** Usually the player's character. */
  detail?: string
  detailClassName?: string
  /** Something to know before picking them. */
  note?: string
  /** Small markers in the corner, such as effects on the player. */
  markers?: IconName[]
  isSelected: boolean
  selectedIcon?: IconName
  isDisabled?: boolean
  isDead?: boolean
  variant?: PlayerCardVariant
  onClick: () => void
}

/** A player to pick. Used wherever the storyteller chooses players. */
export function PlayerCard({
  name,
  icon,
  detail,
  detailClassName,
  note,
  markers = [],
  isSelected,
  selectedIcon = 'check',
  isDisabled = false,
  isDead = false,
  variant = 'blue',
  onClick,
}: PlayerCardProps) {
  const styles = variantStyles[variant]

  return (
    <button
      type='button'
      onClick={onClick}
      disabled={isDisabled}
      aria-pressed={isSelected}
      className={cn(
        'relative min-w-0 min-h-[7.5rem] flex flex-col items-center justify-center rounded-xl border px-1.5 py-3 text-center transition-colors touch-manipulation',
        isSelected ? styles.selected : 'border-white/10 bg-white/5',
        isDisabled && !isSelected && 'opacity-40',
      )}
    >
      {markers.length > 0 && (
        <span className='absolute left-2 top-2 flex flex-col gap-1 text-parchment-400'>
          {markers.slice(0, 3).map((marker) => (
            <Icon key={marker} name={marker} size='xs' />
          ))}
        </span>
      )}
      {isSelected && (
        <span
          className={cn(
            'absolute right-1.5 top-1.5 w-6 h-6 rounded-full flex items-center justify-center',
            styles.mark,
          )}
        >
          <Icon name={selectedIcon} size='xs' />
        </span>
      )}
      {icon}
      <span
        className={cn(
          'mt-2 w-full truncate text-sm font-medium',
          isDead ? 'text-parchment-400 line-through' : 'text-parchment-100',
        )}
      >
        {name}
      </span>
      {detail && (
        <span
          className={cn(
            'w-full text-[11px] leading-tight break-words',
            detailClassName ?? 'text-parchment-400',
          )}
        >
          {detail}
        </span>
      )}
      {note && (
        <span className='mt-1 w-full text-[11px] leading-tight text-amber-300/90 break-words'>
          {note}
        </span>
      )}
    </button>
  )
}
