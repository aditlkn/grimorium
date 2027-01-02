import { useI18n, interpolate } from '../../lib/i18n'
import { cn } from '../../lib/utils'

type Props = {
  playerName: string
  cardCount: number
  takenCards: number[]
  /** Why they have to choose again. */
  notice?: string | null
  isDisabled?: boolean
  onChoose: (card: number, from: DOMRect) => void
}

/** The face-down cards a player picks from, numbered from 1. */
export function CardChoice({
  playerName,
  cardCount,
  takenCards,
  notice,
  isDisabled = false,
  onChoose,
}: Props) {
  const { t } = useI18n()
  // Every card stays on one screen, including on short, wide phones.
  const columns =
    cardCount > 9
      ? 'grid-cols-4 [@media(max-height:600px)_and_(min-width:340px)]:grid-cols-5'
      : 'grid-cols-3 [@media(max-height:600px)_and_(min-width:340px)]:grid-cols-4'

  return (
    <div className='flex-1 w-full max-w-sm mx-auto px-4 py-4 [@media(max-height:600px)]:py-2.5'>
      <h2 className='text-center font-tarot text-lg [@media(max-height:600px)]:text-base text-parchment-100 break-words'>
        {interpolate(t.newGame.chooseCardTitle, { name: playerName })}
      </h2>
      <p
        role='status'
        className={cn(
          'text-center text-xs mt-1 mb-4 [@media(max-height:600px)]:mb-2.5',
          notice ? 'text-amber-300' : 'text-parchment-400',
        )}
      >
        {notice || t.newGame.chooseCardHelp}
      </p>
      <div className={cn('grid gap-2.5', columns)}>
        {Array.from({ length: cardCount }, (_, index) => index + 1).map(
          (card) => {
            const isTaken = takenCards.includes(card)

            return (
              <button
                key={card}
                type='button'
                onClick={(event) =>
                  onChoose(card, event.currentTarget.getBoundingClientRect())
                }
                disabled={isTaken || isDisabled}
                aria-label={interpolate(t.newGame.cardNumber, { number: card })}
                className={cn(
                  'relative aspect-[5/7] [@media(max-height:600px)]:aspect-[4/5] rounded-xl border flex items-center justify-center font-tarot text-2xl touch-manipulation',
                  'transition-transform',
                  isTaken
                    ? 'border-dashed border-white/10 text-parchment-500/30'
                    : 'border-mystic-gold/50 bg-gradient-to-br from-grimoire-purple to-grimoire-dark text-mystic-gold shadow-lg active:scale-95',
                )}
              >
                {!isTaken && (
                  <span
                    aria-hidden='true'
                    className='absolute inset-1.5 rounded-lg border border-mystic-gold/20'
                  />
                )}
                {card}
              </button>
            )
          },
        )}
      </div>
    </div>
  )
}
