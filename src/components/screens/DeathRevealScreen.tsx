import { useState } from 'react'
import { useI18n } from '../../lib/i18n'
import { Button, Icon } from '../atoms'

export type DeathRevealEntry = {
  playerId: string
  playerName: string
}

type Props = {
  deaths: DeathRevealEntry[]
  onContinue: () => void
}

/**
 * Announces each death to the table. It never shows their character: the
 * Storyteller doesn't tell the players who someone was.
 */
export function DeathRevealScreen({ deaths, onContinue }: Props) {
  const { t } = useI18n()
  const [index, setIndex] = useState(0)

  const death = deaths[index]
  if (!death) return null
  const isLast = index === deaths.length - 1

  return (
    <div className='min-h-app bg-gradient-to-b from-red-950 via-grimoire-blood to-grimoire-darker flex flex-col items-center justify-center gap-8 px-6 py-8 text-center'>
      <div>
        <h1 className='font-tarot text-2xl text-red-50 tracking-widest-xl uppercase'>
          {t.game.deathRevealTitle}
        </h1>
        <p className='text-red-200/80 text-sm mt-1 uppercase tracking-widest'>
          {t.game.deathRevealSubtitle}
        </p>
      </div>

      <div
        key={death.playerId}
        className='relative w-full max-w-[16rem] aspect-[2.5/3.5] rounded-xl border-2 border-red-500/30 bg-black/40 flex flex-col items-center justify-center gap-6 p-6'
      >
        <div className='w-20 h-20 rounded-full bg-red-950/80 border-2 border-red-500/30 flex items-center justify-center'>
          <Icon name='skull' size='3xl' className='text-red-400' />
        </div>
        <h2 className='w-full font-tarot text-2xl sm:text-3xl text-parchment-100 tracking-widest break-words'>
          {death.playerName}
        </h2>
        <span className='death-stamp bg-red-950/90 border-2 border-red-500/50 px-6 py-2 rounded font-tarot text-2xl text-red-400 tracking-widest-xl uppercase'>
          {t.game.deathRevealDead}
        </span>
      </div>

      <Button
        onClick={() => (isLast ? onContinue() : setIndex(index + 1))}
        size='lg'
        variant='danger'
        className='px-12'
      >
        {isLast ? t.game.deathRevealContinue : t.game.deathRevealNextDeath}
        <Icon name='arrowRight' size='md' className='ml-2' />
      </Button>
    </div>
  )
}
