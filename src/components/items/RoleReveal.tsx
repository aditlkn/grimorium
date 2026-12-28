import { useLayoutEffect, useRef } from 'react'
import { getRole } from '../../lib/roles'
import { getRoleTeamId } from '../../lib/identity'
import { getTeam } from '../../lib/teams'
import { useI18n } from '../../lib/i18n'
import { cn } from '../../lib/utils'
import { Button } from '../atoms'
import { OpeningCard } from './CardDraw'
import { RoleCard } from './RoleCard'
import { TeamBackground } from './TeamBackground'

const CARD_WIDTH = 280
const MAX_CARD_ZOOM = 1.15

/**
 * Sizes the role card so it fills a phone but still fits on one screen with
 * the text above and the button below, however long the role's text is.
 */
function useFitCard(roleId: string) {
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const fit = () => {
      const card = ref.current
      const screen = card?.closest('.min-h-app')
      const above = card?.previousElementSibling
      const below = card?.nextElementSibling
      if (!card || !screen || !above || !below) return

      card.style.zoom = '1'
      const cardHeight = card.getBoundingClientRect().height
      const rest =
        below.getBoundingClientRect().bottom -
        above.getBoundingClientRect().top -
        cardHeight
      const room = screen.clientHeight - rest - 32
      const zoom = Math.min(
        window.innerWidth >= 640 ? 1 : MAX_CARD_ZOOM,
        (screen.clientWidth - 32) / CARD_WIDTH,
        room / cardHeight,
      )
      card.style.zoom = String(Math.max(0.7, zoom))
    }

    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [roleId])

  return ref
}

type Props = {
  roleId: string
  onHide: () => void
}

/** Shows a player the character they drew. */
export function RoleReveal({ roleId, onHide }: Props) {
  const { t } = useI18n()
  const teamId = getRoleTeamId(getRole(roleId)) ?? 'townsfolk'
  const isEvil = getTeam(teamId).isEvil
  const fitRef = useFitCard(roleId)

  return (
    <TeamBackground teamId={teamId}>
      <p
        className={cn(
          'card-draw-after text-center text-sm uppercase tracking-widest font-semibold mb-4 [@media(max-height:600px)]:mb-2',
          isEvil ? 'text-red-300/80' : 'text-parchment-300/80',
        )}
      >
        {t.common.youAreThe}
      </p>
      <div ref={fitRef} className='w-full'>
        <OpeningCard teamId={teamId}>
          <RoleCard roleId={roleId} />
        </OpeningCard>
      </div>
      <Button
        onClick={onHide}
        variant={isEvil ? 'evil' : 'gold'}
        fullWidth
        className='card-draw-after relative z-10 mt-6 [@media(max-height:600px)]:mt-3 max-w-sm px-3'
      >
        {t.newGame.hideMyRole}
      </Button>
    </TeamBackground>
  )
}
