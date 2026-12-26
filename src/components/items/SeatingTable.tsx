import type { ReactNode } from 'react'
import { getTableLayout } from '../../lib/tableSeats'
import { getTeam, type TeamId } from '../../lib/teams'
import { cn } from '../../lib/utils'
import { Icon } from '../atoms'
import type { IconName } from '../atoms/icon'

type SeatingTableProps = {
  /** One element per seat, clockwise. */
  children: ReactNode[]
}

/** Lays seats out around a table, each in its own space. */
export function SeatingTable({ children }: SeatingTableProps) {
  const { columns, rows, seats } = getTableLayout(children.length)

  return (
    <div
      className='grid w-full max-w-[28rem] mx-auto gap-y-1'
      style={{
        gridTemplateColumns: `repeat(${columns * 2}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${rows}, auto)`,
      }}
    >
      {rows > 2 && (
        <div
          aria-hidden='true'
          className='m-2 rounded-[2rem] border border-mystic-gold/15 bg-mystic-gold/[0.03]'
          style={{ gridColumn: '3 / -3', gridRow: '2 / -2' }}
        />
      )}
      {seats.map(({ halfColumn, row }, index) => (
        <div
          key={index}
          className='min-w-0'
          style={{ gridColumn: `${halfColumn + 1} / span 2`, gridRow: row + 1 }}
        >
          {children[index]}
        </div>
      ))}
    </div>
  )
}

type SeatTokenProps = {
  name: string
  nameClassName?: string
  roleName: string
  icon: IconName
  /** Left out for a seat without a character. */
  teamId?: TeamId | null
  badges?: Array<{ id: string; icon: IconName; className: string }>
  isEvil?: boolean
  isDead?: boolean
  isSelected?: boolean
  onClick?: () => void
}

/** One seat: whose it is first, then the character they hold. */
export function SeatToken({
  name,
  nameClassName,
  roleName,
  icon,
  teamId,
  badges = [],
  isEvil = false,
  isDead = false,
  isSelected = false,
  onClick,
}: SeatTokenProps) {
  const team = teamId && !isDead ? getTeam(teamId) : null

  return (
    <button
      type='button'
      onClick={onClick}
      className={cn(
        'w-full h-full flex flex-col items-center rounded-xl px-0.5 py-1 text-center touch-manipulation',
        isSelected && 'bg-mystic-gold/10 ring-1 ring-mystic-gold/40',
      )}
    >
      <span className='relative block'>
        <span
          className={cn(
            'w-11 h-11 rounded-full flex items-center justify-center border',
            team
              ? team.colors.cardIconBg
              : 'bg-parchment-500/10 border-parchment-500/25',
            isEvil && !isDead && 'ring-1 ring-red-500/40',
          )}
        >
          <Icon
            name={icon}
            size='lg'
            className={team ? team.colors.cardWinAccent : 'text-parchment-500'}
          />
        </span>
        {isDead && (
          <span className='absolute -left-1.5 -top-1 w-5 h-5 rounded-full border border-parchment-500/40 bg-grimoire-dark flex items-center justify-center'>
            <Icon name='skull' size='xs' className='text-parchment-300' />
          </span>
        )}
        {badges.length > 0 && (
          <span className='absolute left-[calc(100%-0.5rem)] top-1/2 -translate-y-1/2 grid grid-flow-col grid-rows-[repeat(2,auto)] gap-0.5'>
            {badges.slice(0, 4).map((badge) => (
              <span
                key={badge.id}
                className={cn(
                  'w-[1.125rem] h-[1.125rem] rounded-full border bg-grimoire-dark flex items-center justify-center',
                  badge.className,
                )}
              >
                <Icon name={badge.icon} size='xs' className='shrink-0' />
              </span>
            ))}
          </span>
        )}
      </span>
      <span
        className={cn(
          'mt-1 w-full truncate text-[13px] leading-tight font-medium',
          isDead ? 'text-parchment-500 line-through' : 'text-parchment-100',
          nameClassName,
        )}
      >
        {name}
      </span>
      <span
        className={cn(
          'w-full text-[11px] [@media(max-width:340px)]:text-[10px] [@media(max-width:340px)]:tracking-tight leading-tight line-clamp-2 break-words',
          isDead ? 'text-parchment-500' : 'text-parchment-400',
        )}
      >
        {roleName}
      </span>
    </button>
  )
}
