import { useState } from 'react'
import { useI18n, getRoleName, interpolate } from '../../lib/i18n'
import { getRole } from '../../lib/roles'
import { getRoleTeamId } from '../../lib/identity'
import type { PlayerView } from '../../lib/room/protocol'
import type { PlayerSession } from '../../lib/room/storage'
import type { GameState } from '../../lib/types'
import { cn } from '../../lib/utils'
import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../atoms'
import { RolePickerGrid } from '../inputs/RolePickerGrid'
import { SeatingTable, SeatToken } from '../items/SeatingTable'
import { ConfirmDialog } from './ConfirmDialog'
import { RoomLayout } from './RoomLayout'

type Tab = 'truth' | 'grimoire' | 'notes'

const NO_PLAYERS: GameState = {
  phase: 'day',
  round: 1,
  players: [],
  winner: null,
}

type Props = {
  view: PlayerView
  session: PlayerSession
  isOnline: boolean
  isGone: boolean
  onChange: (change: Partial<PlayerSession>) => void
  onLeave: () => void
}

/**
 * A player's own Grimoire: who is alive, plus whatever they choose to write
 * down. It never says what the player was told, so it is safe to be seen.
 */
export function PlayerNotebook({
  view,
  session,
  isOnline,
  isGone,
  onChange,
  onLeave,
}: Props) {
  const { t, language } = useI18n()
  const [chosenTab, setTab] = useState<Tab | null>(null)
  const [guessingId, setGuessingId] = useState<string | null>(null)
  const [isLeaving, setIsLeaving] = useState(false)

  const tab = chosenTab ?? (view.reveal ? 'truth' : 'grimoire')
  const { guesses } = session
  const guessing = view.table.find((seat) => seat.id === guessingId)
  const scriptRoles = view.scriptRoleIds.flatMap((id) => getRole(id) ?? [])
  const tabs: Array<{ id: Tab; label: string }> = [
    ...(view.reveal ? [{ id: 'truth' as const, label: t.room.truthTab }] : []),
    { id: 'grimoire', label: t.room.grimoireTab },
    { id: 'notes', label: t.room.notesTab },
  ]

  const setGuess = (seatId: string, roleId: string | null) => {
    const next = { ...guesses }
    if (roleId) next[seatId] = roleId
    else delete next[seatId]
    onChange({ guesses: next })
    setGuessingId(null)
  }

  return (
    <RoomLayout
      title={session.name}
      aside={session.code}
      isOnline={isOnline || isGone}
    >
      <div
        role='tablist'
        className='w-full max-w-lg mx-auto flex gap-1 px-4 pt-3'
      >
        {tabs.map(({ id, label }) => (
          <button
            key={id}
            type='button'
            role='tab'
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn(
              'flex-1 min-h-[44px] rounded-lg text-sm transition-colors',
              tab === id
                ? 'bg-mystic-gold/15 text-mystic-gold'
                : 'text-parchment-400',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div className='flex-1 w-full max-w-lg mx-auto px-4 py-4 flex flex-col'>
        {tab === 'notes' ? (
          <>
            <textarea
              value={session.notes}
              onChange={(event) => onChange({ notes: event.target.value })}
              placeholder={t.room.notesPlaceholder}
              aria-label={t.room.notesTab}
              className='flex-1 min-h-[50vh] w-full resize-none rounded-xl border border-parchment-500/30 bg-white/5 px-4 py-3 text-base text-parchment-100 placeholder-parchment-500 focus:outline-none focus:border-mystic-gold/50'
            />
            <div className='mt-2 flex items-center justify-between gap-3'>
              <p className='text-xs text-parchment-500'>{t.room.notesHelp}</p>
              <button
                type='button'
                onClick={() => setIsLeaving(true)}
                className='min-h-[44px] text-xs text-parchment-400 underline underline-offset-4'
              >
                {t.room.leave}
              </button>
            </div>
          </>
        ) : (
          <>
            <p className='text-center text-xs text-parchment-400 mb-4'>
              {isGone && `${t.room.roomGone} `}
              {tab === 'truth' ? t.room.truthHelp : t.room.guessHelp}
            </p>
            <SeatingTable>
              {view.table.map((seat) => {
                const truth = view.reveal?.find((item) => item.id === seat.id)
                const role = getRole(
                  (tab === 'truth' ? truth?.roleId : guesses[seat.id]) ?? '',
                )
                const isDrunk = tab === 'truth' && truth?.isDrunk
                return (
                  <SeatToken
                    key={seat.id}
                    name={seat.name}
                    roleName={
                      role
                        ? getRoleName(role.id, language) +
                          (isDrunk
                            ? ` (${getRoleName('drunk', language)})`
                            : '')
                        : '?'
                    }
                    icon={role?.icon ?? 'user'}
                    teamId={role && getRoleTeamId(role)}
                    isDead={seat.isDead}
                    tokens={
                      seat.isDead
                        ? [
                            {
                              id: 'ghost-vote',
                              label: seat.hasUsedGhostVote
                                ? t.room.ghostVoteUsed
                                : t.room.ghostVote,
                              type: seat.hasUsedGhostVote
                                ? 'marker'
                                : 'perception',
                            },
                          ]
                        : []
                    }
                    onClick={
                      tab === 'grimoire'
                        ? () => setGuessingId(seat.id)
                        : undefined
                    }
                  />
                )
              })}
            </SeatingTable>
          </>
        )}
      </div>

      {guessing && (
        <Dialog open onOpenChange={(open) => !open && setGuessingId(null)}>
          <DialogContent className='sm:mx-auto'>
            <DialogHeader className='px-12'>
              <DialogTitle className='text-lg'>
                {interpolate(t.room.guessTitle, { name: guessing.name })}
              </DialogTitle>
            </DialogHeader>
            <DialogBody className='px-4 pb-6 space-y-4'>
              {guesses[guessing.id] && (
                <Button
                  onClick={() => setGuess(guessing.id, null)}
                  fullWidth
                  variant='ghost'
                >
                  {t.room.clearGuess}
                </Button>
              )}
              <RolePickerGrid
                roles={scriptRoles}
                state={NO_PLAYERS}
                selected={guesses[guessing.id] ? [guesses[guessing.id]] : []}
                selectionCount={null}
                onSelect={(roleId) => setGuess(guessing.id, roleId)}
              />
            </DialogBody>
          </DialogContent>
        </Dialog>
      )}
      {isLeaving && (
        <ConfirmDialog
          title={t.room.leave}
          help={t.room.leaveHelp}
          stayLabel={t.room.stay}
          confirmLabel={t.room.leave}
          onStay={() => setIsLeaving(false)}
          onConfirm={onLeave}
        />
      )}
    </RoomLayout>
  )
}
