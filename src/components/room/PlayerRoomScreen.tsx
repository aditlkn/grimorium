import { useState } from 'react'
import { usePlayerRoom } from '../../hooks/usePlayerRoom'
import { useWakeLock } from '../../hooks/useWakeLock'
import { useI18n, interpolate, type Translations } from '../../lib/i18n'
import {
  MAX_NAME_LENGTH,
  ROOM_CODE_LENGTH,
  normalizeRoomCode,
  type RoomError,
} from '../../lib/room/protocol'
import { Button, Icon, LanguagePicker } from '../atoms'
import { CardDrawFlow } from './CardDrawFlow'
import { PlayerNotebook } from './PlayerNotebook'
import { RoomLayout } from './RoomLayout'

function getErrorText(t: Translations, error: RoomError, name: string) {
  switch (error) {
    case 'name_taken':
      return interpolate(t.newGame.nameTaken, { name })
    case 'room_full':
      return t.room.errorRoomFull
    case 'already_started':
      return t.room.errorStarted
    case 'bad_token':
      return t.room.errorRemoved
    case 'bad_name':
      return t.room.errorBadName
    default:
      return t.room.errorNoRoom
  }
}

const INPUT_CLASS =
  'w-full bg-white/5 border border-parchment-500/30 text-base text-center text-parchment-100 placeholder-parchment-500 rounded-xl px-4 py-3 focus:outline-none focus:border-mystic-gold/50 focus:ring-1 focus:ring-mystic-gold/30 transition-colors'

type Props = {
  /** From a scanned link. */
  linkCode: string | null
  onWatch: (code: string) => void
  onExit: () => void
}

/** Everything a player sees on their own phone. */
export function PlayerRoomScreen({ linkCode, onWatch, onExit }: Props) {
  const { t } = useI18n()
  const room = usePlayerRoom(linkCode)
  const { session, view, roleId, isOnline, isJoining, error } = room
  const [code, setCode] = useState(linkCode ?? '')
  const [name, setName] = useState(session?.name ?? '')
  const phase = view?.phase
  useWakeLock(!error && (phase === 'lobby' || phase === 'draw'))

  // Without a connection, or once the room is gone, their Grimoire still opens.
  const lastView = view ?? session?.lastView
  const isPlaying =
    !!lastView &&
    (lastView.you.hasSeenRole ||
      lastView.phase === 'playing' ||
      lastView.phase === 'revealed')
  if (session && lastView && isPlaying && (lastView.you.hasSeenRole || error)) {
    return (
      <PlayerNotebook
        // Starts afresh on the reveal, so everyone sees it at once.
        key={lastView.phase}
        view={lastView}
        session={session}
        isOnline={isOnline}
        isGone={!!error}
        onChange={room.updateSession}
        onLeave={() => {
          room.leave()
          onExit()
        }}
      />
    )
  }

  if (session && view && !error) {
    if (view.phase !== 'lobby') {
      return (
        <CardDrawFlow
          playerName={view.you.name}
          cardCount={view.cardCount}
          takenCards={view.takenCards}
          card={view.you.card}
          roleId={roleId}
          isOnline={isOnline}
          onClaim={(card) => room.send({ type: 'claim_card', card })}
          onSeen={() => room.send({ type: 'mark_seen' })}
        />
      )
    }

    return (
      <RoomLayout
        title={t.room.joinTitle}
        aside={session.code}
        isOnline={isOnline}
      >
        <div className='flex-1 w-full max-w-sm mx-auto px-6 py-10 flex flex-col items-center text-center'>
          <Icon name='moon' size='xl' className='text-mystic-gold mb-4' />
          <h2 className='font-tarot text-2xl text-parchment-100 break-words'>
            {interpolate(t.room.youAreIn, { name: view.you.name })}
          </h2>
          <p className='text-sm text-parchment-400 mt-2'>
            {t.room.waitForDeal}
          </p>
          <p className='mt-8 text-xs text-parchment-500'>
            {interpolate(t.room.joinedCount, {
              count: view.table.length,
              total: view.cardCount,
            })}
          </p>
          <p className='mt-2 text-sm text-parchment-200 break-words'>
            {view.table.map((seat) => seat.name).join(' · ')}
          </p>
        </div>
      </RoomLayout>
    )
  }

  const trimmedName = name.trim()
  const canJoin = code.length === ROOM_CODE_LENGTH && !!trimmedName
  return (
    <RoomLayout
      title={t.room.joinTitle}
      aside={<LanguagePicker />}
      isOnline
      onBack={onExit}
    >
      {/* Kept at the top, clear of the keyboard. */}
      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (canJoin && !isJoining) room.join(code, trimmedName)
        }}
        className='w-full max-w-sm mx-auto px-5 pt-8 space-y-3 [@media(max-height:600px)]:pt-4'
      >
        <input
          type='text'
          value={code}
          onChange={(event) => setCode(normalizeRoomCode(event.target.value))}
          placeholder={t.room.codeLabel}
          aria-label={t.room.codeLabel}
          autoFocus={!linkCode}
          autoComplete='off'
          autoCapitalize='characters'
          autoCorrect='off'
          spellCheck={false}
          className={`${INPUT_CLASS} uppercase tracking-[0.2em]`}
        />
        <input
          type='text'
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={t.newGame.yourName}
          aria-label={t.newGame.yourName}
          maxLength={MAX_NAME_LENGTH}
          autoFocus={!!linkCode}
          autoComplete='off'
          autoCapitalize='words'
          enterKeyHint='go'
          className={INPUT_CLASS}
        />
        <p
          role='alert'
          className='text-center text-sm text-amber-300 empty:hidden break-words'
        >
          {error && getErrorText(t, error, trimmedName)}
        </p>
        <Button
          type='submit'
          disabled={!canJoin || isJoining}
          fullWidth
          variant='gold'
        >
          {isJoining ? t.room.joining : t.room.joinButton}
        </Button>
        <Button
          onClick={() => onWatch(code)}
          disabled={code.length !== ROOM_CODE_LENGTH || isJoining}
          fullWidth
          variant='ghost'
        >
          <Icon name='eye' size='md' className='mr-2' />
          {t.room.watchButton}
        </Button>
      </form>
    </RoomLayout>
  )
}
