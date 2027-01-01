import { useMemo } from 'react'
import { GameState, PlayerState, hasEffect } from '../../lib/types'
import {
  getCurrentAlignment,
  getCurrentRole,
  getCurrentRoleId,
  getCurrentRoleTeam,
} from '../../lib/identity'
import { getRoleName, interpolate, useI18n } from '../../lib/i18n'
import { Button, Icon } from '../atoms'
import { cn } from '../../lib/utils'
import { getReminderTokens } from '../../lib/reminderTokens'
import { SeatingTable, SeatToken } from './SeatingTable'

type Props = {
  state: GameState
  title?: string
  onPlayerSelect?: (player: PlayerState) => void
  onPlayerSwap?: (sourcePlayerId: string, targetPlayerId: string) => void
  selectedPlayerId?: string | null
  reseatMode?: boolean
  swapSourcePlayerId?: string | null
  onToggleReseatMode?: () => void
  className?: string
}

export function StorytellerGrimoireBoard({
  state,
  title,
  onPlayerSelect,
  onPlayerSwap,
  selectedPlayerId,
  reseatMode = false,
  swapSourcePlayerId,
  onToggleReseatMode,
  className,
}: Props) {
  const { t, language } = useI18n()
  const tokens = useMemo(
    () => getReminderTokens(state, language),
    [state, language],
  )

  return (
    <section
      className={cn(
        'rounded-2xl border border-mystic-gold/20 bg-white/[0.03] backdrop-blur-sm px-1.5 py-3',
        className,
      )}
    >
      {title && (
        <div className='flex items-center gap-3 mb-3 px-2'>
          <div className='flex items-center gap-2 flex-1 min-w-0'>
            <Icon name='users' size='sm' className='text-mystic-gold' />
            <h2 className='font-tarot text-sm uppercase tracking-wider text-parchment-100'>
              {title}
            </h2>
          </div>
          {onToggleReseatMode && (
            <Button
              onClick={onToggleReseatMode}
              variant={reseatMode ? 'gold' : 'secondary'}
              size='sm'
            >
              <Icon name='gripVertical' size='sm' />
              {reseatMode
                ? t.game.grimoireReseatDone
                : t.game.grimoireReseatMode}
            </Button>
          )}
        </div>
      )}

      {reseatMode && (
        <div className='mb-3 mx-2 rounded-xl border border-mystic-gold/20 bg-mystic-gold/10 px-3 py-2.5'>
          <p className='text-xs text-parchment-300'>
            {swapSourcePlayerId
              ? interpolate(t.game.grimoireSwapPrompt, {
                  player:
                    state.players.find(
                      (player) => player.id === swapSourcePlayerId,
                    )?.name ?? t.ui.unknownPlayer,
                })
              : t.game.grimoireReseatHint}
          </p>
        </div>
      )}

      <SeatingTable>
        {state.players.map((player) => (
          <SeatToken
            key={player.id}
            name={player.name}
            roleName={getRoleName(getCurrentRoleId(player), language)}
            icon={getCurrentRole(player)?.icon ?? 'user'}
            teamId={getCurrentRoleTeam(player) ?? 'townsfolk'}
            tokens={tokens.filter((token) => token.playerId === player.id)}
            isEvil={getCurrentAlignment(player) === 'evil'}
            isDead={hasEffect(player, 'dead')}
            isSelected={
              player.id === selectedPlayerId || player.id === swapSourcePlayerId
            }
            onClick={() => {
              if (
                reseatMode &&
                swapSourcePlayerId &&
                swapSourcePlayerId !== player.id
              ) {
                onPlayerSwap?.(swapSourcePlayerId, player.id)
                return
              }
              onPlayerSelect?.(player)
            }}
          />
        ))}
      </SeatingTable>
    </section>
  )
}
