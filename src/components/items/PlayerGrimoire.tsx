import { useMemo, useState } from 'react'
import type { GameState } from '../../lib/types'
import {
  getCurrentRole,
  getCurrentRoleId,
  getCurrentRoleTeam,
} from '../../lib/identity'
import { getReminderTokens } from '../../lib/reminderTokens'
import { EFFECT_TYPE_BADGE_VARIANT } from '../../lib/effects'
import { getRoleDescription, getRoleName, useI18n } from '../../lib/i18n'
import {
  Badge,
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Icon,
} from '../atoms'
import { PlayerRoleIcon } from './PlayerRoleIcon'
import { StorytellerGrimoireBoard } from './StorytellerGrimoireBoard'

type Props = {
  state: GameState
  /** Heading for the list of tokens. */
  summaryTitle: string
}

/** The Grimoire as shown to a player, with every token put into words. */
export function PlayerGrimoire({ state, summaryTitle }: Props) {
  const { t, language } = useI18n()
  const [openPlayerId, setOpenPlayerId] = useState<string | null>(null)
  const tokens = useMemo(
    () => getReminderTokens(state, language),
    [state, language],
  )

  const player = state.players.find(({ id }) => id === openPlayerId)
  const role = player && getCurrentRole(player)
  const teamId = player && getCurrentRoleTeam(player)
  const playerTokens = tokens.filter((token) => token.playerId === openPlayerId)

  return (
    <div className='space-y-4'>
      <StorytellerGrimoireBoard
        state={state}
        onPlayerSelect={({ id }) => setOpenPlayerId(id)}
      />

      {tokens.length > 0 && (
        <section className='rounded-2xl border border-white/10 bg-white/5 p-4'>
          <h2 className='font-tarot text-sm uppercase tracking-wider text-parchment-100 mb-3'>
            {summaryTitle}
          </h2>
          <ul className='space-y-2.5'>
            {tokens.map((token) => (
              <li key={token.id} className='flex items-center gap-3'>
                <Badge
                  variant={EFFECT_TYPE_BADGE_VARIANT[token.type]}
                  className='shrink-0 px-1.5 py-1'
                >
                  <Icon name={token.icon} size='sm' />
                </Badge>
                <span className='min-w-0 break-words text-sm text-parchment-100'>
                  {token.line}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Dialog
        open={player !== undefined}
        onOpenChange={(open) => !open && setOpenPlayerId(null)}
      >
        {player && (
          <DialogContent>
            <DialogHeader>
              <div className='flex justify-center mb-4'>
                <PlayerRoleIcon player={player} size='lg' />
              </div>
              <DialogTitle>{player.name}</DialogTitle>
              {role && (
                <p className='mt-1 text-center text-sm text-parchment-400'>
                  {getRoleName(getCurrentRoleId(player), language)}
                  {teamId && ` · ${t.teams[teamId].name}`}
                </p>
              )}
            </DialogHeader>
            <DialogBody>
              {role && (
                <p className='text-sm leading-relaxed text-parchment-200'>
                  {getRoleDescription(role.id, language)}
                </p>
              )}
              {playerTokens.length > 0 && (
                <ul className='mt-4 space-y-3 border-t border-white/10 pt-4'>
                  {playerTokens.map((token) => (
                    <li key={token.id}>
                      <Badge variant={EFFECT_TYPE_BADGE_VARIANT[token.type]}>
                        {token.label}
                      </Badge>
                      <p className='mt-1.5 text-sm leading-relaxed text-parchment-300'>
                        {token.description}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </DialogBody>
          </DialogContent>
        )}
      </Dialog>
    </div>
  )
}
