import { useState } from 'react'
import { GameState } from '../../lib/types'
import { useI18n, getRoleName, interpolate } from '../../lib/i18n'
import { Button, Icon, IconName } from '../atoms'
import { ScreenFooter } from '../layouts/ScreenFooter'
import { cn } from '../../lib/utils'
import { StorytellerGrimoireBoard } from '../items'

export type NightPrepItem = {
  playerId: string
  playerName: string
  roleId: string
  roleIcon: IconName
}

export type NightPrepSummaryItem = NightPrepItem & {
  details: string[]
  /** Why it can't be edited any more, if so. */
  lockedReason?: string
}

type Props = {
  state: GameState
  /** The Drunk is in play, but no one has been chosen yet. */
  needsDrunk: boolean
  items: NightPrepItem[]
  completedItems: NightPrepSummaryItem[]
  /** Players are already being woken, so this is only for changes. */
  nightHasBegun: boolean
  onAssignDrunk: () => void
  onOpenSetup: (playerId: string, roleId: string) => void
  onOpenPlayer?: (playerId: string) => void
  onSwapPlayers?: (sourcePlayerId: string, targetPlayerId: string) => void
  onContinue: () => void
}

/**
 * The storyteller's Grimoire between the deal and the first night, with
 * everything that has to be decided before players are woken.
 */
export function NightPrepScreen({
  state,
  needsDrunk,
  items,
  completedItems,
  nightHasBegun,
  onAssignDrunk,
  onOpenSetup,
  onOpenPlayer,
  onSwapPlayers,
  onContinue,
}: Props) {
  const { t, language } = useI18n()
  const [reseatMode, setReseatMode] = useState(false)
  const [swapSourcePlayerId, setSwapSourcePlayerId] = useState<string | null>(
    null,
  )

  const pendingCount = items.length + (needsDrunk ? 1 : 0)
  const nextItem = items[0]

  return (
    <div className='min-h-app bg-gradient-to-b from-grimoire-purple via-grimoire-dark to-grimoire-darker flex flex-col'>
      <div className='sticky top-0 z-10 bg-grimoire-dark/95 backdrop-blur-sm border-b border-mystic-gold/20 px-4 py-3'>
        <div className='flex items-center gap-2 max-w-lg mx-auto'>
          <Icon name='bookUser' size='md' className='text-mystic-gold' />
          <h1 className='flex-1 font-tarot text-base sm:text-lg text-parchment-100 tracking-wider uppercase'>
            {t.game.grimoire}
          </h1>
          <p className='shrink-0 text-xs text-parchment-500'>
            {t.game.firstNightTitle}
          </p>
        </div>
      </div>

      <div className='flex-1 px-4 py-4 max-w-lg mx-auto w-full overflow-y-auto'>
        <div className='space-y-5'>
          <StorytellerGrimoireBoard
            state={state}
            title={t.game.grimoireCircle}
            onPlayerSelect={(player) => {
              if (reseatMode) {
                setSwapSourcePlayerId((current) =>
                  current === player.id ? null : player.id,
                )
                return
              }
              onOpenPlayer?.(player.id)
            }}
            onPlayerSwap={(sourcePlayerId, targetPlayerId) => {
              onSwapPlayers?.(sourcePlayerId, targetPlayerId)
              setSwapSourcePlayerId(null)
            }}
            reseatMode={reseatMode}
            swapSourcePlayerId={swapSourcePlayerId}
            onToggleReseatMode={() => {
              setReseatMode((current) => !current)
              setSwapSourcePlayerId(null)
            }}
          />

          <section>
            <h2 className='text-xs font-medium text-parchment-500 uppercase tracking-[0.24em] mb-3'>
              {t.game.nightPrepPending}
            </h2>

            {needsDrunk && items.length > 0 && (
              <p className='mb-3 text-xs text-parchment-400'>
                {t.game.drunkFirst}
              </p>
            )}

            <div className='space-y-2'>
              {needsDrunk && (
                <button
                  onClick={onAssignDrunk}
                  className='w-full flex items-center gap-3 p-4 rounded-lg transition-colors text-left bg-amber-900/10 hover:bg-amber-900/20 border border-amber-700/30 hover:border-amber-600/50'
                >
                  <div className='w-10 h-10 rounded-full bg-amber-900/30 border border-amber-700/50 flex items-center justify-center flex-shrink-0'>
                    <Icon name='beer' size='md' className='text-amber-400' />
                  </div>
                  <div className='flex-1 min-w-0'>
                    <div className='font-medium text-sm text-parchment-100'>
                      {t.newGame.assignDrunk}
                    </div>
                    <span className='text-xs text-amber-400'>
                      {t.game.drunkPending}
                    </span>
                  </div>
                  <Icon name='sparkles' size='md' className='text-amber-400' />
                </button>
              )}
              {items.map((item) => (
                <button
                  key={`${item.playerId}-${item.roleId}`}
                  onClick={() => onOpenSetup(item.playerId, item.roleId)}
                  disabled={needsDrunk}
                  className={cn(
                    'w-full flex items-center gap-3 p-4 rounded-lg transition-colors text-left group disabled:opacity-50',
                    'bg-amber-900/10 hover:bg-amber-900/20 border border-amber-700/30 hover:border-amber-600/50',
                  )}
                >
                  <div className='w-10 h-10 rounded-full bg-amber-900/30 border border-amber-700/50 flex items-center justify-center flex-shrink-0'>
                    <Icon
                      name={item.roleIcon}
                      size='md'
                      className='text-amber-400'
                    />
                  </div>
                  <div className='flex-1 min-w-0'>
                    <div className='font-medium text-sm text-parchment-100'>
                      {item.playerName}
                    </div>
                    <span className='text-xs text-amber-400'>
                      {getRoleName(item.roleId, language)}
                    </span>
                  </div>
                  <div className='flex items-center gap-1 text-amber-400 group-hover:text-amber-300'>
                    <Icon name='sparkles' size='md' />
                  </div>
                </button>
              ))}

              {pendingCount === 0 && (
                <div className='text-center py-4'>
                  <Icon
                    name='checkCircle'
                    size='xl'
                    className='text-emerald-500 mx-auto mb-2'
                  />
                  <p className='text-parchment-400 text-sm'>
                    {t.game.firstNightDone}
                  </p>
                </div>
              )}
            </div>
          </section>

          {completedItems.length > 0 && (
            <section>
              <h2 className='text-xs font-medium text-parchment-500 uppercase tracking-[0.24em] mb-3'>
                {t.game.nightPrepSummary}
              </h2>

              <div className='space-y-2'>
                {completedItems.map((item) => (
                  <button
                    key={`${item.playerId}-${item.roleId}-done`}
                    onClick={() =>
                      item.roleId === 'drunk'
                        ? onAssignDrunk()
                        : onOpenSetup(item.playerId, item.roleId)
                    }
                    disabled={!!item.lockedReason}
                    className={cn(
                      'w-full flex items-start gap-3 p-4 rounded-lg text-left transition-colors group',
                      'bg-emerald-900/10 border border-emerald-700/25 hover:bg-emerald-900/20 hover:border-emerald-600/35',
                    )}
                  >
                    <div className='w-10 h-10 rounded-full bg-emerald-900/20 border border-emerald-700/40 flex items-center justify-center flex-shrink-0'>
                      <Icon
                        name={item.roleIcon}
                        size='md'
                        className='text-emerald-300'
                      />
                    </div>
                    <div className='flex-1 min-w-0'>
                      <div className='font-medium text-sm text-parchment-100'>
                        {item.playerName}
                      </div>
                      <div className='text-xs text-emerald-300 mb-2'>
                        {getRoleName(item.roleId, language)}
                      </div>
                      <div className='space-y-1'>
                        {item.details.map((detail, index) => (
                          <p
                            key={`${item.playerId}-${item.roleId}-detail-${index}`}
                            className='text-xs text-parchment-300'
                          >
                            {detail}
                          </p>
                        ))}
                        {item.lockedReason && (
                          <p className='text-xs text-parchment-500'>
                            {item.lockedReason}
                          </p>
                        )}
                      </div>
                    </div>
                    <Icon
                      name={item.lockedReason ? 'lock' : 'pencil'}
                      size='md'
                      className={cn(
                        'flex-shrink-0',
                        item.lockedReason
                          ? 'text-parchment-500'
                          : 'text-emerald-400 group-hover:text-emerald-300',
                      )}
                    />
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      <ScreenFooter>
        {/* Leaves room for the floating storyteller menu. */}
        <div className='pr-14'>
          {pendingCount > 0 && !nightHasBegun ? (
            <>
              <p className='mb-2 text-center text-xs text-parchment-400'>
                {interpolate(t.game.setupLeft, { count: pendingCount })}
              </p>
              <Button
                onClick={() =>
                  needsDrunk
                    ? onAssignDrunk()
                    : onOpenSetup(nextItem.playerId, nextItem.roleId)
                }
                fullWidth
                size='lg'
                variant='gold'
              >
                {needsDrunk
                  ? t.newGame.assignDrunk
                  : interpolate(t.game.setUpRole, {
                      role: getRoleName(nextItem.roleId, language),
                    })}
              </Button>
            </>
          ) : (
            <Button onClick={onContinue} fullWidth size='lg' variant='dawn'>
              <Icon name='moon' size='md' className='mr-2' />
              {nightHasBegun ? t.game.backToNight : t.game.startFirstNight}
            </Button>
          )}
        </div>
      </ScreenFooter>
    </div>
  )
}
