import { useI18n, interpolate } from '../../lib/i18n'
import { BackButton } from '../atoms'

type SetupHeaderProps = {
  title: string
  /** Position in the new-game flow. */
  step: 1 | 2 | 3
  onBack: () => void
}

/** One-line header shared by the numbered new-game steps. */
export function SetupHeader({ title, step, onBack }: SetupHeaderProps) {
  const { t } = useI18n()
  return (
    <div className='sticky top-0 z-10 bg-grimoire-dark/95 backdrop-blur-sm border-b border-mystic-gold/20 px-4 py-1'>
      <div className='flex items-center gap-2 max-w-lg mx-auto'>
        <BackButton onClick={onBack} />
        <h1 className='flex-1 min-w-0 font-tarot text-base sm:text-lg text-parchment-100 tracking-wider uppercase'>
          {title}
        </h1>
        <p className='shrink-0 text-xs text-parchment-500'>
          {interpolate(t.newGame.stepOf, { step, total: 3 })}
        </p>
      </div>
    </div>
  )
}
