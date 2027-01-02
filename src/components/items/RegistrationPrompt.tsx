import type { PlayerState } from '../../lib/types'
import { useI18n, getRoleName, interpolate } from '../../lib/i18n'
import { Button, Icon } from '../atoms'
import type { IconName } from '../atoms/icon'

type Props = {
  icon: IconName
  /** The Spy or Recluse whose registration decides what happens. */
  player: PlayerState
  /** Each may contain {player}. */
  question: string
  yesLabel: string
  noLabel: string
  onAnswer: (isYes: boolean) => void
}

/** Asks the Storyteller how someone registers for an ability used by day. */
export function RegistrationPrompt({
  icon,
  player,
  question,
  yesLabel,
  noLabel,
  onAnswer,
}: Props) {
  const { t, language } = useI18n()
  const fill = (text: string) => interpolate(text, { player: player.name })

  return (
    <div className='min-h-app bg-gradient-to-b from-red-950 via-grimoire-purple to-grimoire-darker flex flex-col p-6'>
      <div className='max-w-sm w-full m-auto text-center'>
        <div className='w-16 h-16 mx-auto rounded-full bg-amber-500/10 border border-amber-400/30 flex items-center justify-center mb-4'>
          <Icon name={icon} size='2xl' className='text-amber-400' />
        </div>
        <h2 className='font-tarot text-xl text-parchment-100 tracking-wider break-words'>
          {fill(question)}
        </h2>
        <p className='mt-2 mb-6 text-sm text-parchment-400'>
          {interpolate(t.game.actualRole, {
            role: getRoleName(player.roleId, language),
          })}
        </p>
        <div className='space-y-3'>
          <Button
            onClick={() => onAnswer(true)}
            fullWidth
            size='lg'
            variant='evil'
          >
            {fill(yesLabel)}
          </Button>
          <Button
            onClick={() => onAnswer(false)}
            fullWidth
            size='lg'
            variant='secondary'
          >
            {fill(noLabel)}
          </Button>
        </div>
      </div>
    </div>
  )
}
