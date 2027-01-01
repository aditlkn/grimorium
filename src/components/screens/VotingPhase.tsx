import { useMemo, useState } from 'react'
import { GameState, PlayerState, hasEffect } from '../../lib/types'
import { getEffect } from '../../lib/effects'
import { useI18n, interpolate, getRoleTranslations } from '../../lib/i18n'
import { Button, Icon, BackButton } from '../atoms'
import { PlayerCard, PlayerCardGrid } from '../inputs'
import { ScreenFooter } from '../layouts/ScreenFooter'
import { cn } from '../../lib/utils'
import { BlockStatus, getVoteThreshold } from '../../lib/game'

type Props = {
  state: GameState
  nomineeId: string
  blockStatus: BlockStatus
  /** The most votes today, which may have been a tie. */
  votesToBeat: number
  onVoteComplete: (
    voteCount: number,
    votedIds?: string[],
  ) => void
  onCancel: () => void
}

/**
 * Get the Butler's master player name, if this player has the butler_master effect.
 * Returns null if the player is not the Butler or has no master assigned.
 */
function getButlerMaster(
  player: PlayerState,
  state: GameState,
): PlayerState | null {
  const butlerEffect = player.effects.find((e) => e.type === 'butler_master')
  if (!butlerEffect?.data?.masterId) return null
  return state.players.find((p) => p.id === butlerEffect.data!.masterId) ?? null
}

export function VotingPhase({
  state,
  nomineeId,
  blockStatus,
  votesToBeat,
  onVoteComplete,
  onCancel,
}: Props) {
  const { t, language } = useI18n()
  const butlerT = getRoleTranslations('butler', language)
  const nominee = state.players.find((p) => p.id === nomineeId)

  const canPlayerVote = (player: PlayerState, currentVotes?: Record<string, boolean>): boolean => {
    // Check all effects for voting restrictions
    for (const effect of player.effects) {
      const def = getEffect(effect.type)
      if (!def) continue
      if (def.preventsVoting) {
        // If the effect has a canVote function, defer to it (e.g., dead players get one vote)
        if (def.canVote) {
          return def.canVote(player, state, currentVotes)
        }
        return false
      }
    }
    return true
  }

  const sortedPlayers = useMemo(() => {
    const idx = state.players.findIndex((p) => p.id === nomineeId)
    if (idx === -1) return state.players
    // Start with the player after the nominee, then wrap around to end with the nominee
    return [...state.players.slice(idx + 1), ...state.players.slice(0, idx + 1)]
  }, [state.players, nomineeId])

  const threshold = getVoteThreshold(state)

  // ========================================================================
  // VOTE STATE — binary: voted or not
  // ========================================================================

  const initialVotes = useMemo(() => {
    const init: Record<string, boolean> = {}
    for (const voter of sortedPlayers) {
      init[voter.id] = false
    }
    return init
  }, [sortedPlayers])

  const [votes, setVotes] = useState<Record<string, boolean>>(initialVotes)

  const handleToggleVote = (playerId: string) => {
    const player = state.players.find((p) => p.id === playerId)
    // We pass the current votes to check if the toggle is valid
    if (!player || !canPlayerVote(player, votes)) return

    const next = { ...votes, [playerId]: !votes[playerId] }
    // Taking back a vote can rule out another that relied on it (the Butler).
    for (const voter of state.players) {
      if (next[voter.id] && !canPlayerVote(voter, next)) next[voter.id] = false
    }
    setVotes(next)
  }

  // Whoever couldn't vote even if everyone else did is named below the cards.
  const everyoneVoting = Object.fromEntries(
    state.players.map((player) => [player.id, true]),
  )
  const voters = sortedPlayers.filter((p) => canPlayerVote(p, everyoneVoting))
  const nonVoters = sortedPlayers.filter((p) => !voters.includes(p))

  const voteCount = Object.values(votes).filter(Boolean).length
  const meetsThreshold = voteCount >= threshold

  // Determine execution preview
  type VoteOutcome = 'goes_on_block' | 'replaces_block' | 'tied' | 'not_enough' | 'below_block'
  const getOutcome = (): VoteOutcome => {
    if (!meetsThreshold) return 'not_enough'
    if (voteCount > votesToBeat)
      return blockStatus ? 'replaces_block' : 'goes_on_block'
    if (voteCount === votesToBeat) return 'tied'
    return 'below_block'
  }
  const outcome = getOutcome()

  const handleConfirm = () => {
    const votedIds = Object.entries(votes)
      .filter(([_, voted]) => voted)
      .map(([id]) => id)
    onVoteComplete(votedIds.length, votedIds)
  }

  if (!nominee) return null

  return (
    <div className='min-h-app bg-gradient-to-b from-red-950 via-grimoire-blood to-grimoire-darker flex flex-col'>
      {/* Header */}
      <div className='bg-gradient-to-b from-red-900/50 to-transparent px-4 py-4'>
        <div className='max-w-lg mx-auto'>
          {/* Back button row */}
          <div className='flex items-center mb-4'>
            <BackButton onClick={onCancel} />
            <span className='text-parchment-500 text-xs ml-1'>
              {t.game.cancelNomination}
            </span>
          </div>

          {/* Title section */}
          <div className='text-center'>
            <div className='flex justify-center mb-2'>
              <Icon name='scale' size='3xl' className='text-red-400' />
            </div>
            <h1 className='font-tarot text-xl text-parchment-100 tracking-wider uppercase'>
              {interpolate(t.game.executePlayer, {
                player: nominee.name,
              })}
            </h1>
            <p className='text-parchment-400 text-sm'>
              {interpolate(t.game.votesNeeded, { count: threshold })}
            </p>
          </div>
        </div>
      </div>

      {/* Vote tally and result, kept in view while the cards scroll */}
      <div className='sticky top-0 z-10 bg-red-950/95 backdrop-blur-sm border-b border-white/10 px-4 py-2'>
        <div className='max-w-lg mx-auto flex justify-around'>
          <div className='text-center'>
            <div className={cn(
              'text-3xl font-bold',
              meetsThreshold ? 'text-green-400' : 'text-red-400',
            )}>
              {voteCount}
            </div>
            <div className='text-parchment-400/70 text-xs uppercase tracking-wider'>
              {t.game.votesCount}
            </div>
          </div>
          <div className='text-center'>
            <div className='text-3xl font-bold text-parchment-500'>
              {threshold}
            </div>
            <div className='text-parchment-500/70 text-xs uppercase tracking-wider'>
              {interpolate(t.game.voteThreshold, { threshold })}
            </div>
          </div>
        </div>
        <p
          className={cn(
            'mt-1 text-center text-sm',
            outcome === 'goes_on_block' || outcome === 'replaces_block'
              ? 'text-green-300'
              : outcome === 'tied'
                ? 'text-amber-300'
                : 'text-red-200',
          )}
        >
          {outcome === 'goes_on_block' || outcome === 'replaces_block'
            ? interpolate(t.game.goesOnBlock, { player: nominee.name })
            : outcome === 'tied'
              ? t.game.tiedNoExecution
              : t.game.notEnoughVotes}
        </p>
      </div>

      {/* Current Block Info */}
      {votesToBeat > 0 && (
        <div className='px-4 max-w-lg mx-auto w-full'>
          <div className='bg-amber-900/20 border border-amber-500/30 rounded-lg p-3 mt-3'>
            <div className='flex items-center gap-2'>
              <Icon name='swords' size='sm' className='text-amber-400' />
              <span className='text-amber-200 text-sm'>
                {blockStatus
                  ? interpolate(t.game.currentBlock, {
                      player: blockStatus.playerName,
                      count: blockStatus.voteCount,
                    })
                  : interpolate(t.game.tiedBlock, { count: votesToBeat })}
              </span>
            </div>
            <p className='text-amber-400/60 text-xs mt-1 ml-6'>
              {interpolate(t.game.needMoreThan, { count: votesToBeat })}
            </p>
          </div>
        </div>
      )}

      {/* Vote Input Area */}
      <div className='flex-1 px-4 py-3 pb-4 max-w-lg mx-auto w-full'>
        <PlayerCardGrid>
          {voters.map((player) => {
            const isDead = hasEffect(player, 'dead')
            const master = isDead ? null : getButlerMaster(player, state)
            const isNominee = player.id === nomineeId

            return (
              <PlayerCard
                key={player.id}
                name={player.name}
                icon={
                  <Icon
                    name={isDead ? 'ghost' : 'userRound'}
                    size='xl'
                    className={
                      votes[player.id] ? 'text-red-300' : 'text-parchment-500'
                    }
                  />
                }
                detail={
                  isNominee
                    ? t.game.nominee
                    : isDead
                      ? t.game.ghostVoteAvailable
                      : undefined
                }
                detailClassName={isNominee ? 'text-red-300' : 'text-blue-300'}
                note={
                  master
                    ? votes[master.id]
                      ? interpolate(butlerT.masterLabel ?? '', {
                          player: master.name,
                        })
                      : interpolate(t.game.votesOnlyWith, {
                          player: master.name,
                        })
                    : undefined
                }
                isSelected={votes[player.id]}
                selectedIcon='vote'
                isDisabled={!canPlayerVote(player, votes)}
                variant='red'
                onClick={() => handleToggleVote(player.id)}
              />
            )
          })}
        </PlayerCardGrid>
        {nonVoters.length > 0 && (
          <p className='mt-2 text-xs text-parchment-500'>
            {t.game.cannotVote}: {nonVoters.map((p) => p.name).join(', ')}
          </p>
        )}
      </div>

      {/* Footer */}
      <ScreenFooter borderColor='border-red-500/30'>
        <div className='space-y-2'>
          <Button onClick={handleConfirm} fullWidth variant='evil'>
            {t.game.confirmVotes}
          </Button>
          <Button
            onClick={onCancel}
            fullWidth
            variant='ghost'
            className='text-parchment-400'
          >
            {t.game.cancelNomination}
          </Button>
        </div>
      </ScreenFooter>
    </div>
  )
}
