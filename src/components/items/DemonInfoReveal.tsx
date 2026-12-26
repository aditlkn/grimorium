import type { ReactNode } from 'react'
import {
  resolveEvilInfoPlan,
  shouldShowDemonMinionStep,
} from '../../lib/evilInfo'
import { getRoleDescription, getRoleName, useI18n } from '../../lib/i18n'
import { getRole } from '../../lib/roles'
import type { GameState, PlayerState } from '../../lib/types'
import { Icon } from '../atoms'
import { EvilTeamReveal } from './EvilTeamReveal'

type DemonInfoRevealProps = {
  state: GameState
  viewer: PlayerState
  bluffRoleIds: string[]
}

/** What the Demon learns on the first night: their Minions and their bluffs. */
export function DemonInfoReveal({
  state,
  viewer,
  bluffRoleIds,
}: DemonInfoRevealProps) {
  const { t, language } = useI18n()
  const learnsMinions = shouldShowDemonMinionStep(
    state,
    resolveEvilInfoPlan(state),
  )

  return (
    <div className='space-y-5'>
      {learnsMinions && (
        <Section title={t.game.demonInfoMinions}>
          <EvilTeamReveal state={state} viewer={viewer} viewerType='demon' />
        </Section>
      )}
      {bluffRoleIds.length > 0 && (
        <Section title={t.game.demonInfoBluffs}>
          <ul className='space-y-2'>
            {bluffRoleIds.map((roleId) => (
              <li
                key={roleId}
                className='flex items-start gap-3 rounded-lg border border-indigo-500/30 bg-indigo-900/30 p-3'
              >
                <span className='w-9 h-9 rounded-full bg-indigo-800/40 border border-indigo-500/30 flex items-center justify-center flex-shrink-0'>
                  <Icon
                    name={getRole(roleId)?.icon ?? 'user'}
                    size='md'
                    className='text-indigo-300'
                  />
                </span>
                <div className='min-w-0'>
                  <div className='font-tarot text-sm text-parchment-100 tracking-wider uppercase'>
                    {getRoleName(roleId, language)}
                  </div>
                  <p className='mt-0.5 text-xs leading-snug text-parchment-400'>
                    {getRoleDescription(roleId, language)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className='mb-2 font-tarot text-xs text-parchment-300 tracking-wider uppercase'>
        {title}
      </h2>
      {children}
    </section>
  )
}
