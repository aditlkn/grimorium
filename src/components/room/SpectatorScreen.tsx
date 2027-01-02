import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useTableView } from '../../hooks/useTableView'
import { useWakeLock } from '../../hooks/useWakeLock'
import {
  useI18n,
  getRoleName,
  interpolate,
  type Translations,
} from '../../lib/i18n'
import { getRoleTeamId } from '../../lib/identity'
import { getRole } from '../../lib/roles'
import { getCircle, SEAT_HEIGHT, SEAT_WIDTH } from '../../lib/room/circle'
import type {
  RevealedSeat,
  SeatPhone,
  SpectatorView,
  TableSeat,
  TableView,
} from '../../lib/room/protocol'
import { getTeam } from '../../lib/teams'
import { cn } from '../../lib/utils'
import { Button, Icon } from '../atoms'
import type { IconName } from '../atoms/icon'
import { RoomLayout } from './RoomLayout'
import { RoomQr } from './RoomQr'

/** Sized from the seat, so it can be read across a room on any screen. */
function CircleSeat({
  seat,
  truth,
  isNominated,
  size,
}: {
  seat: TableSeat
  isNominated: boolean
  truth?: RevealedSeat
  size: number
}) {
  const { t, language } = useI18n()
  const role = truth && getRole(truth.roleId)
  const team = role && getTeam(getRoleTeamId(role) ?? 'townsfolk')
  const detail = role
    ? getRoleName(role.id, language) +
      (truth.isDrunk ? ` (${getRoleName('drunk', language)})` : '')
    : seat.isDead &&
      (seat.hasUsedGhostVote ? t.room.ghostVoteUsed : t.room.ghostVote)

  return (
    <div className='flex h-full flex-col items-center justify-center text-center leading-tight'>
      <span
        className={cn(
          'relative flex items-center justify-center rounded-full border-2',
          team
            ? team.colors.cardIconBg
            : seat.isDead
              ? 'border-parchment-500/20 bg-black/40'
              : 'border-mystic-gold/50 bg-mystic-gold/10',
          isNominated && 'ring-4 ring-red-500/80 border-red-400',
        )}
        style={{ width: size * 0.46, height: size * 0.46 }}
      >
        <Icon
          name={role?.icon ?? (seat.isDead ? 'skull' : 'user')}
          className={cn(
            'w-[56%] h-[56%]',
            team
              ? team.colors.cardWinAccent
              : seat.isDead
                ? 'text-parchment-500'
                : 'text-mystic-gold',
          )}
        />
        {role && seat.isDead && (
          <span
            className='absolute -left-1 -top-1 flex items-center justify-center rounded-full border border-parchment-500/40 bg-grimoire-dark'
            style={{ width: size * 0.18, height: size * 0.18 }}
          >
            <Icon name='skull' className='w-[66%] h-[66%] text-parchment-300' />
          </span>
        )}
      </span>
      <span
        className={cn(
          'w-full truncate font-medium',
          seat.isDead
            ? 'text-parchment-500 line-through'
            : 'text-parchment-100',
        )}
        style={{ fontSize: size * 0.17, marginTop: size * 0.04 }}
      >
        {seat.name}
      </span>
      {detail && (
        <span
          className={cn(
            'w-full truncate',
            role || !seat.hasUsedGhostVote
              ? 'text-parchment-200'
              : 'text-parchment-500',
          )}
          style={{ fontSize: size * 0.12 }}
        >
          {detail}
        </span>
      )}
    </div>
  )
}

function Circle({ view, children }: { view: TableView; children: ReactNode }) {
  const [area, setArea] = useState<HTMLElement | null>(null)
  const [{ width, height }, setSpace] = useState({ width: 0, height: 0 })

  useEffect(() => {
    if (!area) return
    const observer = new ResizeObserver(([{ contentRect }]) =>
      setSpace({ width: contentRect.width, height: contentRect.height }),
    )
    observer.observe(area)
    return () => observer.disconnect()
  }, [area])

  const { size, points } = useMemo(
    () => getCircle(view.table.length, width, height),
    [view.table.length, width, height],
  )

  return (
    <div ref={setArea} className='relative flex-1 min-h-0 m-[2vmin]'>
      <div className='absolute inset-0 flex flex-col items-center justify-center text-center'>
        {children}
      </div>
      {width > 0 && (
        <ul>
          {view.table.map((seat, index) => (
            <li
              key={seat.id}
              className='absolute -translate-x-1/2 -translate-y-1/2'
              style={{
                left: points[index].x,
                top: points[index].y,
                width: size * SEAT_WIDTH,
                height: size * SEAT_HEIGHT,
              }}
            >
              <CircleSeat
                seat={seat}
                isNominated={
                  view.stage?.name === 'vote' &&
                  view.stage.nomineeId === seat.id
                }
                truth={view.reveal?.find((item) => item.id === seat.id)}
                size={size}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function PhoneDot({ phone }: { phone: SeatPhone }) {
  const { t } = useI18n()
  const label = {
    none: t.room.noPhone,
    connected: t.room.connected,
    away: t.room.away,
  }[phone]
  return (
    <span
      role='img'
      aria-label={label}
      className={cn(
        'w-[0.35em] h-[0.35em] shrink-0 rounded-full',
        phone === 'connected'
          ? 'bg-emerald-400'
          : phone === 'away'
            ? 'bg-amber-400'
            : 'bg-parchment-500/50',
      )}
    />
  )
}

function Lobby({ view }: { view: SpectatorView }) {
  const { t } = useI18n()
  const missing = view.cardCount - view.table.length
  const status =
    view.scriptRoleIds.length === 0
      ? t.room.lobbySettingUp
      : missing > 0
        ? interpolate(t.room.waitingForPlayers, { count: missing })
        : t.room.lobbyReady
  return (
    <div className='flex-1 min-h-0 flex items-center justify-center gap-[6vw] p-[4vmin] portrait:flex-col portrait:gap-[4vh]'>
      <div className='shrink-0 text-center'>
        <RoomQr
          code={view.code}
          className='mx-auto w-[46vmin] h-[46vmin] rounded-2xl'
        />
        <p className='mt-[2vmin] text-[3vmin] text-parchment-300'>
          {t.room.watchJoin}
        </p>
        <p className='font-tarot text-[12vmin] leading-tight tracking-[0.15em] text-mystic-gold'>
          {view.code}
        </p>
      </div>
      <div className='min-w-0 max-w-[45vw] portrait:max-w-full portrait:text-center'>
        <p className='text-[3.5vmin] text-parchment-400'>
          {interpolate(t.room.joinedCount, {
            count: view.table.length,
            total: view.cardCount,
          })}
        </p>
        <p
          role='status'
          className='mt-[0.5vmin] text-[2.8vmin] text-mystic-gold'
        >
          {status}
        </p>
        <ul
          className={cn(
            'mt-[2vmin] text-parchment-100 leading-snug',
            view.table.length > 7
              ? 'grid grid-cols-2 gap-x-[4vmin] gap-y-[1vmin] text-[4.5vmin]'
              : 'text-[5.5vmin] portrait:w-fit portrait:mx-auto',
          )}
        >
          {view.table.map((seat) => (
            <li key={seat.id} className='min-w-0 flex items-center gap-[0.4em]'>
              {view.phones?.[seat.id] && (
                <PhoneDot phone={view.phones[seat.id]} />
              )}
              <span className='truncate'>{seat.name}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

type Headline = {
  icon: IconName
  title: string
  details: string[]
  /** Night and day look different from across the room. */
  glow: string
}

/** What the middle of the circle says: where the game is, then the numbers. */
function getHeadline(view: SpectatorView, t: Translations): Headline {
  const aliveCount = view.table.filter((seat) => !seat.isDead).length
  const alive = interpolate(t.room.watchAlive, {
    count: aliveCount,
    total: view.table.length,
  })
  const votes = interpolate(t.room.watchVotes, {
    count: Math.ceil(aliveCount / 2),
  })
  const getName = (id: string) =>
    view.table.find((seat) => seat.id === id)?.name ?? ''
  const { stage } = view

  if (stage?.name === 'ended') {
    const isGood = stage.winner === 'good'
    return {
      icon: 'trophy',
      title: isGood ? t.game.goodWins : t.game.evilWins,
      details: view.reveal ? [t.room.truthTab] : [],
      glow: isGood ? 'from-sky-900/60' : 'from-red-950',
    }
  }
  if (view.reveal) {
    return {
      icon: 'eye',
      title: t.room.truthTab,
      details: [],
      glow: 'from-transparent',
    }
  }
  if (view.phase === 'draw') {
    return {
      icon: 'sparkles',
      title: t.room.drawTitle,
      details: [
        interpolate(t.room.watchCards, {
          count: view.takenCards.length,
          total: view.cardCount,
        }),
      ],
      glow: 'from-transparent',
    }
  }

  switch (stage?.name) {
    case 'night':
      return {
        icon: 'moon',
        title: `${t.game.night} ${stage.round}`,
        details: [t.room.stageNightHelp, alive],
        glow: 'from-indigo-950',
      }
    case 'dawn':
      return {
        icon: 'sunrise',
        title: t.game.dawnTitle,
        details: [t.room.stageDawnHelp],
        glow: 'from-orange-900/70',
      }
    case 'day':
      return {
        icon: 'sun',
        title: `${t.game.day} ${stage.round}`,
        details: [alive, votes],
        glow: 'from-amber-800/50',
      }
    case 'nominations':
      return {
        icon: 'vote',
        title: t.room.stageNominations,
        details: [alive, votes],
        glow: 'from-amber-800/50',
      }
    case 'vote':
      return {
        icon: 'vote',
        title: t.room.stageVote,
        details: [
          interpolate(t.history.nominates, {
            nominator: getName(stage.nominatorId),
            nominee: getName(stage.nomineeId),
          }),
          votes,
        ],
        glow: 'from-red-950',
      }
    default:
      return {
        icon: 'settings',
        title: t.room.stageSetup,
        details: [t.room.stageSetupHelp],
        glow: 'from-transparent',
      }
  }
}

type Props = {
  code: string
  onExit: () => void
}

/**
 * The table on a projector or TV. The server only sends it what everyone at
 * the table may know.
 */
export function SpectatorScreen({ code, onExit }: Props) {
  const { t } = useI18n()
  const { view, isOnline, isGone } = useTableView(code)
  useWakeLock(true)

  if (!view) {
    return (
      <RoomLayout
        title={t.room.watchButton}
        aside={code}
        isOnline={isOnline || isGone}
        onBack={onExit}
      >
        {isGone && (
          <div className='flex-1 px-6 flex flex-col items-center justify-center text-center gap-6'>
            <p className='text-parchment-200'>{t.room.errorNoRoom}</p>
            <Button onClick={onExit} variant='gold'>
              {t.room.tryAgain}
            </Button>
          </div>
        )}
      </RoomLayout>
    )
  }

  const { icon, title, details, glow } = getHeadline(view, t)

  return (
    // The last table stays up if the room closes, so the ending isn't lost.
    <RoomLayout
      title={t.mainMenu.title}
      aside={
        <span className='font-tarot text-base tracking-[0.15em] text-mystic-gold'>
          {isGone ? t.room.roomGone : view.code}
        </span>
      }
      isOnline={isOnline || isGone}
      onBack={onExit}
    >
      {view.phase === 'lobby' ? (
        <Lobby view={view} />
      ) : (
        <div
          className={cn(
            'flex-1 min-h-0 flex flex-col bg-gradient-to-b to-transparent',
            glow,
          )}
        >
          <Circle view={view}>
            <Icon
              name={icon}
              className='mb-[1.5vmin] w-[9vmin] h-[9vmin] text-mystic-gold'
            />
            <p className='max-w-[45%] font-tarot text-[6vmin] leading-tight text-mystic-gold'>
              {title}
            </p>
            {details.map((detail) => (
              <p
                key={detail}
                className='mt-[1vmin] max-w-[45%] text-[3.5vmin] leading-tight text-parchment-300'
              >
                {detail}
              </p>
            ))}
          </Circle>
        </div>
      )}
    </RoomLayout>
  )
}
