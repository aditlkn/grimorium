import { CSSProperties, useMemo, useState } from 'react'
import { useI18n } from '../../lib/i18n'
import { getRecommendedDistribution } from '../../lib/scripts'
import { Button, Icon } from '../atoms'
import { ScreenFooter } from '../layouts/ScreenFooter'
import { SetupHeader } from '../layouts/SetupHeader'
import { getLastGamePlayers } from '../../lib/storage'
import { cn } from '../../lib/utils'

type Props = {
  onNext: (playerCount: number) => void
  onBack: () => void
  initialPlayerCount?: number
}

const MIN_PLAYERS = 5
const MAX_PLAYERS = 15

const PLAYER_COUNTS = Array.from(
  { length: MAX_PLAYERS - MIN_PLAYERS + 1 },
  (_, index) => MIN_PLAYERS + index,
)

function clampPlayerCount(value: number) {
  return Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, value))
}

export function PlayerEntry({
  onNext,
  onBack,
  initialPlayerCount,
}: Props) {
  const { t } = useI18n()
  const [playerCount, setPlayerCount] = useState(() => {
    if (initialPlayerCount) return clampPlayerCount(initialPlayerCount)

    const lastGameCount = getLastGamePlayers().length
    if (lastGameCount >= MIN_PLAYERS) return clampPlayerCount(lastGameCount)

    return 8
  })

  const recommended = useMemo(
    () => getRecommendedDistribution(playerCount),
    [playerCount],
  )

  const teamCards = recommended
    ? [
        {
          key: 'townsfolk',
          label: t.teams.townsfolk.name,
          count: recommended.townsfolk,
          icon: 'shield' as const,
          iconClassName: 'text-mystic-gold/70',
        },
        {
          key: 'outsider',
          label: t.teams.outsider.name,
          count: recommended.outsider,
          icon: 'ghost' as const,
          iconClassName: 'text-mystic-silver/70',
        },
        {
          key: 'minion',
          label: t.teams.minion.name,
          count: recommended.minion,
          icon: 'swords' as const,
          iconClassName: 'text-orange-400/70',
        },
        {
          key: 'demon',
          label: t.teams.demon.name,
          count: recommended.demon,
          icon: 'flame' as const,
          iconClassName: 'text-red-400/70',
        },
      ]
    : []

  return (
    <div className='min-h-app bg-gradient-to-b from-grimoire-purple via-grimoire-dark to-grimoire-darker flex flex-col'>
      <SetupHeader title={t.newGame.step1Title} step={1} onBack={onBack} />

      {/* Fits without scrolling on small phones: spacing tightens on short
          screens, and the two sections sit side by side in landscape. */}
      <div className='flex-1 w-full max-w-lg mx-auto px-5 py-8 flex flex-col gap-8 [@media(min-height:800px)]:py-12 [@media(min-height:800px)]:gap-12 [@media(max-height:640px)]:py-4 [@media(max-height:640px)]:gap-4 [@media(max-height:500px)_and_(min-width:560px)]:max-w-3xl [@media(max-height:500px)_and_(min-width:560px)]:flex-row [@media(max-height:500px)_and_(min-width:560px)]:gap-10 [@media(max-height:500px)_and_(min-width:560px)]:py-2'>
        <section className='min-w-0 [@media(max-height:500px)_and_(min-width:560px)]:grow [@media(max-height:500px)_and_(min-width:560px)]:basis-0'>
          <p className='text-sm text-parchment-500 leading-relaxed'>
            {t.newGame.playerCountHelp}
          </p>

          <output className='block mt-6 [@media(max-height:640px)]:mt-1 text-center font-tarot text-5xl leading-none text-mystic-gold'>
            {playerCount}
          </output>
          <input
            type='range'
            min={MIN_PLAYERS}
            max={MAX_PLAYERS}
            step={1}
            value={playerCount}
            onChange={(event) => setPlayerCount(Number(event.target.value))}
            aria-label={t.newGame.playerCountLabel}
            className='player-slider mt-3 [@media(max-height:640px)]:mt-1'
            style={
              {
                '--fill': (playerCount - MIN_PLAYERS) / (MAX_PLAYERS - MIN_PLAYERS),
              } as CSSProperties
            }
          />
          {/* Tapping a number jumps to it, since iPhones only move a slider by
              dragging its handle. Hidden from screen readers: the slider above
              already covers it. */}
          <div className='player-slider-marks' aria-hidden='true'>
            {PLAYER_COUNTS.map((count) => (
              <button
                key={count}
                type='button'
                tabIndex={-1}
                onClick={() => setPlayerCount(count)}
                className={cn(
                  'h-9 text-xs tabular-nums touch-manipulation transition-colors',
                  count === playerCount
                    ? 'text-mystic-gold font-semibold'
                    : 'text-parchment-500',
                )}
              >
                {count}
              </button>
            ))}
          </div>
        </section>

        <section className='min-w-0 border-t border-white/10 pt-6 [@media(max-height:640px)]:pt-4 [@media(max-height:500px)_and_(min-width:560px)]:flex-1 [@media(max-height:500px)_and_(min-width:560px)]:border-t-0 [@media(max-height:500px)_and_(min-width:560px)]:!pt-0'>
          <h2 className='text-sm text-parchment-400'>
            {t.newGame.recommendedSplit}
          </h2>
          <dl className='grid grid-cols-4 gap-2 mt-4 [@media(max-height:640px)]:mt-3'>
            {teamCards.map((team) => (
              <div key={team.key} className='flex flex-col-reverse min-w-0'>
                <dt className='text-xs text-parchment-500 mt-1 truncate'>
                  {team.label}
                </dt>
                <dd className='flex items-center gap-2 text-xl text-parchment-200 tabular-nums'>
                  <Icon
                    name={team.icon}
                    size='sm'
                    className={team.iconClassName}
                  />
                  {team.count}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <ScreenFooter>
        <Button onClick={() => onNext(playerCount)} fullWidth size='lg' variant='gold'>
          {t.scripts.selectScript}
        </Button>
      </ScreenFooter>
    </div>
  )
}
