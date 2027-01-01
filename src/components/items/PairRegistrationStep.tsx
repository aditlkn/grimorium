import { useState } from 'react'
import { useI18n, getRoleName } from '../../lib/i18n'
import type { EvilPair } from '../../lib/roles/definition/trouble-brewing/chef/pairs'
import { cn } from '../../lib/utils'
import type { IconName } from '../atoms/icon'
import { NarratorSetupLayout } from '../layouts'

type Props = {
  /** Pairs that count or not depending on how someone registers. */
  pairs: EvilPair[]
  roleIcon: IconName
  roleName: string
  playerName: string
  onComplete: (choices: Record<string, boolean>) => void
}

/** The Storyteller decides which neighbours count as an evil pair. */
export function PairRegistrationStep({
  pairs,
  roleIcon,
  roleName,
  playerName,
  onComplete,
}: Props) {
  const { t, language } = useI18n()
  const [choices, setChoices] = useState(() =>
    Object.fromEntries(pairs.map((pair) => [pair.id, pair.isEvil])),
  )

  return (
    <NarratorSetupLayout
      icon={roleIcon}
      roleName={roleName}
      playerName={playerName}
      onShowToPlayer={() => onComplete(choices)}
      showToPlayerLabel={t.common.confirm}
    >
      <div className='text-center mb-4'>
        <h3 className='text-lg font-semibold text-amber-200'>
          {t.game.perceptionConfigTitle}
        </h3>
        <p className='text-sm text-stone-400 mt-1'>{t.game.pairConfigHelp}</p>
      </div>

      <div className='space-y-3'>
        {pairs.map(({ id, players }) => (
          <div
            key={id}
            className='bg-white/5 rounded-xl border border-white/10 p-4'
          >
            <div className='mb-3 grid grid-cols-2 gap-3 text-center'>
              {players.map((player) => (
                <div key={player.id} className='min-w-0'>
                  <div className='font-medium text-parchment-100 break-words'>
                    {player.name}
                  </div>
                  <div className='text-xs text-parchment-400'>
                    {getRoleName(player.roleId, language)}
                  </div>
                </div>
              ))}
            </div>
            <div className='flex gap-2'>
              {[false, true].map((isPair) => (
                <button
                  key={String(isPair)}
                  type='button'
                  aria-pressed={choices[id] === isPair}
                  onClick={() =>
                    setChoices((prev) => ({ ...prev, [id]: isPair }))
                  }
                  className={cn(
                    'flex-1 min-h-[44px] py-2 px-3 rounded-lg text-sm font-medium transition-colors border',
                    choices[id] !== isPair
                      ? 'bg-white/5 border-white/10 text-parchment-400 hover:bg-white/10'
                      : isPair
                        ? 'bg-red-900/40 border-red-500/50 text-red-300'
                        : 'bg-emerald-900/40 border-emerald-500/50 text-emerald-300',
                  )}
                >
                  {isPair ? t.game.isEvilPair : t.game.isNotEvilPair}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </NarratorSetupLayout>
  )
}
