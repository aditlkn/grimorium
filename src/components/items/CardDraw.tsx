import { CSSProperties, ReactNode, useEffect, useRef } from 'react'
import { getTeam, type TeamId } from '../../lib/teams'

const SPIN_MS = 1600
const CARD_WIDTH = 250
const CARD_HEIGHT = CARD_WIDTH * 1.4

type SpinningCardProps = {
  number: number
  /** Where the card was tapped, so it lifts out of its place in the grid. */
  from: DOMRect
  onDone: () => void
}

/**
 * First half of the draw: the chosen card lifts to the centre, winds up and
 * spins. It stops edge-on, where a card has no visible face, so the opening
 * card can take over from there without a visible swap.
 */
export function SpinningCard({ number, from, onDone }: SpinningCardProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const onDoneRef = useRef(onDone)
  onDoneRef.current = onDone

  useEffect(() => {
    const card = cardRef.current
    const prefersStill = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    if (!card || prefersStill) {
      onDoneRef.current()
      return
    }

    const place = (x: number, y: number, scale: number, turn: number) =>
      `translate(${x}px, ${y}px) perspective(900px) scale(${scale}) rotateY(${turn}deg)`
    const x = from.left + from.width / 2 - window.innerWidth / 2
    const y = from.top + from.height / 2 - window.innerHeight / 2

    const animation = card.animate(
      [
        {
          transform: place(x, y, from.width / CARD_WIDTH, 0),
          easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)',
        },
        { offset: 0.3, transform: place(0, 0, 1, 0), easing: 'ease-in-out' },
        {
          offset: 0.42,
          transform: place(0, 0, 0.92, -24),
          easing: 'cubic-bezier(0.5, 0, 0.8, 0.85)',
        },
        { transform: place(0, 0, 1.08, 990) },
      ],
      { duration: SPIN_MS, fill: 'both' },
    )
    animation.onfinish = () => onDoneRef.current()
    return () => animation.cancel()
  }, [from])

  return (
    <div className='card-draw-stage fixed inset-0 z-50 flex items-center justify-center bg-grimoire-darker overflow-hidden'>
      <div
        className='card-draw-glow'
        style={{ animationDuration: `${SPIN_MS}ms` }}
      />
      <div
        ref={cardRef}
        className='relative shrink-0 [transform-style:preserve-3d]'
        style={{ width: CARD_WIDTH, height: CARD_HEIGHT }}
      >
        {[0, 180].map((turn) => (
          <div
            key={turn}
            className='absolute inset-0 rounded-2xl border-2 border-mystic-gold/70 bg-gradient-to-br from-grimoire-purple to-grimoire-dark flex items-center justify-center font-tarot text-7xl text-mystic-gold [backface-visibility:hidden]'
            style={{ transform: `rotateY(${turn}deg)` }}
          >
            <span className='absolute inset-3 rounded-xl border border-mystic-gold/25' />
            {number}
          </div>
        ))}
      </div>
    </div>
  )
}

const SPARK_COUNT = 18

/** Second half of the draw: the card swings open in a burst of team colour. */
export function OpeningCard({
  teamId,
  children,
}: {
  teamId: TeamId
  children: ReactNode
}) {
  const glow = getTeam(teamId).colors.cardGlow.replace(/[\d.]+\)$/, '1)')

  return (
    <div
      className='relative w-full'
      style={{ '--draw-color': glow } as CSSProperties}
    >
      {/* Clipped to the screen, so the burst never makes the page scroll. */}
      <div
        className='fixed inset-0 overflow-hidden pointer-events-none'
        aria-hidden='true'
      >
        <div className='card-draw-flash' />
        <div className='absolute left-1/2 top-1/2'>
          {Array.from({ length: SPARK_COUNT }, (_, i) => {
            const angle = (i / SPARK_COUNT) * Math.PI * 2
            const distance = 190 + (i % 3) * 55
            return (
              <span
                key={i}
                className='card-draw-spark'
                style={
                  {
                    '--spark-x': `${Math.cos(angle) * distance}px`,
                    '--spark-y': `${Math.sin(angle) * distance}px`,
                  } as CSSProperties
                }
              />
            )
          })}
        </div>
      </div>
      <div className='card-draw-open'>{children}</div>
    </div>
  )
}
