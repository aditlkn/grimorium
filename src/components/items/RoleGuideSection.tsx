import { useI18n, getRoleName, interpolate } from '../../lib/i18n'
import { getRoleTeamId } from '../../lib/identity'
import { getRole } from '../../lib/roles'
import type { GuideMark, GuideSeat, RoleGuide } from '../../lib/roles/guide'
import type { RoleId } from '../../lib/roles/types'
import { getTeam } from '../../lib/teams'
import { cn } from '../../lib/utils'
import { Icon, type IconName } from '../atoms'

const MARK_ICON: Record<GuideMark, IconName> = {
  chosen: 'crosshair',
  dead: 'skull',
  executed: 'scale',
  nominates: 'vote',
  poisoned: 'flask',
  protected: 'shield',
}

type Props = {
  roleId: RoleId
  guide: RoleGuide
}

/** Situations that come up with a character, each with a picture of the seats. */
export function RoleGuideSection({ roleId, guide }: Props) {
  const { t, language } = useI18n()

  return (
    <section
      aria-label={`${getRoleName(roleId, language)}: ${t.guide.title}`}
      className='w-full max-w-lg mx-auto px-4 pb-10'
    >
      <h2 className='text-center font-tarot text-xl text-parchment-100 uppercase tracking-wider'>
        {t.guide.title}
      </h2>
      <p className='mt-1 mb-5 text-center text-sm text-parchment-300 [text-wrap:balance]'>
        {t.guide.help}
      </p>

      <ol className='space-y-4'>
        {guide.scenarios.map(({ seats, text }) => {
          const { title, story, outcome } = text[language]
          return (
            <li
              key={title}
              className='rounded-xl border border-white/10 bg-grimoire-darker/90 p-4'
            >
              <h3 className='text-base font-semibold text-parchment-100'>
                {title}
              </h3>
              <ul className='my-4 flex justify-center gap-1'>
                {seats.map((seat) => (
                  <Seat key={seat.name ?? 'you'} seat={seat} />
                ))}
              </ul>
              <p className='text-sm leading-relaxed text-parchment-200'>
                {story}
              </p>
              <p className='mt-3 flex items-start gap-2 text-sm font-semibold text-mystic-gold'>
                <Icon name='arrowRight' size='sm' className='mt-0.5 shrink-0' />
                {outcome}
              </p>
            </li>
          )
        })}
      </ol>

      <div className='mt-4 rounded-xl border border-white/10 bg-grimoire-darker/90 p-4'>
        <h3 className='text-base font-semibold text-parchment-100'>
          {t.guide.tips}
        </h3>
        <ul className='mt-2 list-disc space-y-2 pl-5 text-sm leading-relaxed text-parchment-200'>
          {guide.tips[language].map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Seat({ seat }: { seat: GuideSeat }) {
  const { t, language } = useI18n()
  const role = getRole(seat.roleId)
  const team = getTeam((role && getRoleTeamId(role)) ?? 'townsfolk')
  const isGone = seat.mark === 'dead' || seat.mark === 'executed'
  const note = (text: string, noteRoleId?: RoleId) =>
    noteRoleId && interpolate(text, { role: getRoleName(noteRoleId, language) })
  const notes = [
    note(t.guide.believes, seat.believes),
    note(t.guide.becomes, seat.becomes),
    note(t.guide.seenAs, seat.seenAs),
  ].filter(Boolean)

  return (
    <li className='flex min-w-0 max-w-28 flex-1 flex-col items-center text-center text-xs leading-tight'>
      <span
        className={cn(
          'mb-1.5 flex h-11 w-11 items-center justify-center rounded-full border',
          team.colors.badge,
          !seat.name && 'ring-2 ring-mystic-gold/70',
          isGone && 'opacity-50',
        )}
      >
        <Icon
          name={role?.icon ?? 'user'}
          size='md'
          className={team.colors.badgeText}
        />
      </span>
      <span className='font-semibold text-parchment-100'>
        {seat.name ?? t.guide.you}
      </span>
      <span className={cn('max-w-full break-words', team.colors.text)}>
        {getRoleName(seat.roleId, language)}
      </span>
      {seat.mark && (
        <span className='mt-1.5 flex max-w-full flex-wrap items-center justify-center gap-x-1 text-parchment-100'>
          <Icon name={MARK_ICON[seat.mark]} size='xs' className='shrink-0' />
          {t.guide.marks[seat.mark]}
        </span>
      )}
      {notes.map((text) => (
        <span key={text} className='mt-1.5 text-parchment-300'>
          {text}
        </span>
      ))}
    </li>
  )
}
