import { useEffect, useState } from 'react'
import { useI18n, interpolate } from '../../lib/i18n'
import { Button, Icon } from '../atoms'
import { CardChoice } from '../items/CardChoice'
import { SpinningCard } from '../items/CardDraw'
import { RoleReveal } from '../items/RoleReveal'
import { RoomLayout } from './RoomLayout'

type Props = {
  playerName: string
  cardCount: number
  takenCards: number[]
  /** The card the room says is theirs. */
  card: number | null
  /** Only here once the storyteller's phone has sent it. */
  roleId: string | null
  isOnline: boolean
  onClaim: (card: number) => void
  onSeen: () => void
}

/** One player choosing a card and seeing who they are, on any phone. */
export function CardDrawFlow({
  playerName,
  cardCount,
  takenCards,
  card,
  roleId,
  isOnline,
  onClaim,
  onSeen,
}: Props) {
  const { t } = useI18n()
  const [wanted, setWanted] = useState<{ card: number; from: DOMRect } | null>(
    null,
  )
  const [isOpen, setIsOpen] = useState(false)

  // Locking the phone or switching apps covers the card again.
  useEffect(() => {
    const cover = () => document.hidden && setIsOpen(false)
    document.addEventListener('visibilitychange', cover)
    return () => document.removeEventListener('visibilitychange', cover)
  }, [])

  if (isOpen && roleId) return <RoleReveal roleId={roleId} onHide={onSeen} />

  if (card === null) {
    const wasBeaten = !!wanted && takenCards.includes(wanted.card)
    return (
      <RoomLayout title={t.newGame.roleDrawTitle} isOnline={isOnline}>
        <CardChoice
          playerName={playerName}
          cardCount={cardCount}
          takenCards={takenCards}
          isDisabled={!isOnline}
          notice={
            wasBeaten
              ? interpolate(t.room.cardTaken, { card: wanted.card })
              : null
          }
          onChoose={(number, from) => {
            setWanted({ card: number, from })
            onClaim(number)
          }}
        />
      </RoomLayout>
    )
  }

  return (
    <RoomLayout title={t.newGame.roleDrawTitle} isOnline={isOnline}>
      <div className='flex-1 px-6 pb-12 flex flex-col items-center justify-center text-center'>
        <Icon name='eye' size='xl' className='text-mystic-gold mb-4' />
        <h2 className='font-tarot text-2xl text-parchment-100'>
          {interpolate(t.room.yourCard, { card })}
        </h2>
        <p className='text-sm text-parchment-400 mt-2 mb-6 max-w-xs'>
          {roleId ? t.room.turnOverHelp : t.room.waitForStoryteller}
        </p>
        <Button
          onClick={() => setIsOpen(true)}
          disabled={!roleId}
          variant='gold'
          fullWidth
          className='max-w-sm'
        >
          {t.room.turnOver}
        </Button>
      </div>
      {wanted?.card === card && (
        <SpinningCard
          number={card}
          from={wanted.from}
          onDone={() => {
            setWanted(null)
            setIsOpen(true)
          }}
        />
      )}
    </RoomLayout>
  )
}
