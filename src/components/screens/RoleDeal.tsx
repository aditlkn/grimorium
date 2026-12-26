import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { getRole } from '../../lib/roles'
import { RoleId } from '../../lib/roles/types'
import { getRoleTeamId } from '../../lib/identity'
import { getTeam } from '../../lib/teams'
import { useI18n, interpolate } from '../../lib/i18n'
import { getDealtRoleIds } from '../../lib/scripts/drunk'
import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Icon,
} from '../atoms'
import { RoleCard, TeamBackground } from '../items'
import { OpeningCard, SpinningCard } from '../items/CardDraw'
import { ScreenFooter } from '../layouts/ScreenFooter'
import { SetupHeader } from '../layouts/SetupHeader'
import { findSameName } from '../../lib/playerNames'
import { cn } from '../../lib/utils'

export type PreparedRoleAssignment = {
  slotId: string
  roleId: RoleId
  playerName: string
  locked: boolean
  revealOrder: number | null
  isDrunk: boolean
}

type Props = {
  playerCount: number
  selectedRoles: string[]
  onComplete: (assignments: PreparedRoleAssignment[]) => void
  onBack: () => void
}

function shuffle<T>(items: T[]): T[] {
  const next = [...items]
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[next[i], next[j]] = [next[j], next[i]]
  }
  return next
}

function buildPreparedAssignments(
  selectedRoles: string[],
): PreparedRoleAssignment[] {
  const shuffledRoles = shuffle(getDealtRoleIds(selectedRoles))

  const assignments: PreparedRoleAssignment[] = shuffledRoles.map(
    (roleId, index) => ({
      slotId: `slot-${index + 1}`,
      roleId,
      playerName: '',
      locked: false,
      revealOrder: null,
      isDrunk: false,
    }),
  )

  return assignments
}

function getAssignmentsInSeatingOrder(
  assignments: PreparedRoleAssignment[],
): PreparedRoleAssignment[] {
  return [...assignments].sort((a, b) => {
    const aOrder = a.revealOrder ?? Number.MAX_SAFE_INTEGER
    const bOrder = b.revealOrder ?? Number.MAX_SAFE_INTEGER
    if (aOrder !== bOrder) return aOrder - bOrder
    return a.slotId.localeCompare(b.slotId)
  })
}

type DealPhase =
  | { type: 'name' }
  | { type: 'choose' }
  | { type: 'reveal'; slotId: string }

const CARD_WIDTH = 280
const MAX_CARD_ZOOM = 1.15

/**
 * Sizes the role card so it fills a phone but still fits on one screen with
 * the text above and the button below, however long the role's text is.
 */
function useFitCard(slotId: string | null) {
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
  }, [slotId])

  return ref
}

export function RoleDeal({
  playerCount,
  selectedRoles,
  onComplete,
  onBack,
}: Props) {
  const { t } = useI18n()
  const [assignments, setAssignments] = useState<PreparedRoleAssignment[]>(() =>
    buildPreparedAssignments(selectedRoles),
  )
  const [phase, setPhase] = useState<DealPhase>({ type: 'name' })
  const [nameDraft, setNameDraft] = useState('')
  const [drawn, setDrawn] = useState<{
    slotId: string
    number: number
    from: DOMRect
  } | null>(null)
  const [isRestartOpen, setIsRestartOpen] = useState(false)
  const lockedCount = assignments.filter(
    (assignment) => assignment.locked,
  ).length
  const allLocked = lockedCount === assignments.length
  const seatedAssignments = getAssignmentsInSeatingOrder(assignments)
  const fitRef = useFitCard(phase.type === 'reveal' ? phase.slotId : null)
  const playerName = nameDraft.trim()
  const sameName = findSameName(
    playerName,
    assignments.filter((item) => item.locked).map((item) => item.playerName),
  )
  const canContinue = !!playerName && !sameName

  // The keyboard can leave the page scrolled, so each moment starts at the top.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [phase.type])

  // The card is theirs from the first tap: no looking and swapping.
  const handleChooseCard = (slotId: string, number: number, from: DOMRect) => {
    if (drawn) return
    setAssignments((current) =>
      current.map((assignment) =>
        assignment.slotId === slotId && !assignment.locked
          ? {
              ...assignment,
              playerName,
              locked: true,
              revealOrder: lockedCount + 1,
            }
          : assignment,
      ),
    )
    setDrawn({ slotId, number, from })
  }

  const handleHideRole = () => {
    setNameDraft('')
    setPhase({ type: 'name' })
  }

  // Leaving throws the deal away, so check once someone has seen a role.
  const handleBack = () => (lockedCount > 0 ? setIsRestartOpen(true) : onBack())

  if (phase.type === 'reveal') {
    const assignment = assignments.find((item) => item.slotId === phase.slotId)
    const teamId =
      getRoleTeamId(getRole(assignment?.roleId ?? '')) ?? 'townsfolk'
    const isEvil = getTeam(teamId).isEvil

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
          {assignment && (
            <OpeningCard teamId={teamId}>
              <RoleCard roleId={assignment.roleId} />
            </OpeningCard>
          )}
        </div>
        <Button
          onClick={handleHideRole}
          variant={isEvil ? 'evil' : 'gold'}
          fullWidth
          className='card-draw-after relative z-10 mt-6 [@media(max-height:600px)]:mt-3 max-w-sm px-3'
        >
          {t.newGame.hideMyRole}
        </Button>
      </TeamBackground>
    )
  }

  if (phase.type === 'choose') {
    // Every card stays on one screen, including on short, wide phones.
    const columns =
      playerCount > 9
        ? 'grid-cols-4 [@media(max-height:600px)_and_(min-width:340px)]:grid-cols-5'
        : 'grid-cols-3 [@media(max-height:600px)_and_(min-width:340px)]:grid-cols-4'

    return (
      <div className='min-h-app bg-gradient-to-b from-grimoire-purple via-grimoire-dark to-grimoire-darker flex flex-col'>
        <SetupHeader
          title={t.newGame.roleDrawTitle}
          step={3}
          onBack={() => !drawn && setPhase({ type: 'name' })}
        />
        <div className='flex-1 w-full max-w-sm mx-auto px-4 py-4 [@media(max-height:600px)]:py-2.5'>
          <h2 className='text-center font-tarot text-lg [@media(max-height:600px)]:text-base text-parchment-100 break-words'>
            {interpolate(t.newGame.chooseCardTitle, { name: playerName })}
          </h2>
          <p className='text-center text-xs text-parchment-400 mt-1 mb-4 [@media(max-height:600px)]:mb-2.5'>
            {t.newGame.chooseCardHelp}
          </p>
          <div className={cn('grid gap-2.5', columns)}>
            {assignments.map((assignment, index) => {
              const isTaken = assignment.locked

              return (
                <button
                  key={assignment.slotId}
                  type='button'
                  onClick={(event) =>
                    handleChooseCard(
                      assignment.slotId,
                      index + 1,
                      event.currentTarget.getBoundingClientRect(),
                    )
                  }
                  disabled={assignment.locked}
                  aria-label={interpolate(t.newGame.cardNumber, {
                    number: index + 1,
                  })}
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
                  {index + 1}
                </button>
              )
            })}
          </div>
        </div>
        {drawn && (
          <SpinningCard
            number={drawn.number}
            from={drawn.from}
            onDone={() => {
              setPhase({ type: 'reveal', slotId: drawn.slotId })
              setDrawn(null)
            }}
          />
        )}
      </div>
    )
  }

  return (
    <div className='min-h-app bg-gradient-to-b from-grimoire-purple via-grimoire-dark to-grimoire-darker flex flex-col'>
      <SetupHeader
        title={t.newGame.roleDrawTitle}
        step={3}
        onBack={handleBack}
      />

      {allLocked ? (
        <>
          <div className='flex-1 px-6 flex flex-col items-center justify-center text-center'>
            <Icon name='moon' size='xl' className='text-mystic-gold mb-4' />
            <h2 className='font-tarot text-2xl text-parchment-100'>
              {t.newGame.allDealtTitle}
            </h2>
            <p className='text-sm text-parchment-400 mt-2'>
              {t.newGame.allDealtHelp}
            </p>
          </div>
          <ScreenFooter>
            <Button
              onClick={() => onComplete(seatedAssignments)}
              fullWidth
              size='lg'
              variant='gold'
            >
              <Icon name='bookUser' size='md' className='mr-2' />
              {t.newGame.openGrimoire}
            </Button>
          </ScreenFooter>
        </>
      ) : (
        // Kept at the top, clear of the keyboard.
        <form
          onSubmit={(event) => {
            event.preventDefault()
            if (canContinue) setPhase({ type: 'choose' })
          }}
          className='w-full max-w-sm mx-auto px-5 pt-8 [@media(max-height:600px)]:pt-4'
        >
          <p className='text-center text-sm text-parchment-400'>
            {t.newGame.passPhone}
          </p>
          <h2 className='text-center font-tarot text-2xl text-parchment-100 mt-1 mb-6 [@media(max-height:600px)]:mb-4'>
            {interpolate(t.newGame.playerOfTotal, {
              count: lockedCount + 1,
              total: playerCount,
            })}
          </h2>
          <input
            // Remounts for each player so the box is ready to type in.
            key={lockedCount}
            autoFocus
            type='text'
            value={nameDraft}
            onChange={(event) => setNameDraft(event.target.value)}
            placeholder={t.newGame.yourName}
            aria-label={t.newGame.yourName}
            aria-invalid={!!sameName}
            autoComplete='off'
            autoCapitalize='words'
            enterKeyHint='next'
            className='w-full bg-white/5 border border-parchment-500/30 text-base text-center text-parchment-100 placeholder-parchment-500 rounded-xl px-4 py-3 focus:outline-none focus:border-mystic-gold/50 focus:ring-1 focus:ring-mystic-gold/30 transition-colors'
          />
          <p
            role='status'
            className='text-center text-sm text-amber-300 mt-2 empty:hidden break-words'
          >
            {sameName && interpolate(t.newGame.nameTaken, { name: sameName })}
          </p>
          <Button
            type='submit'
            disabled={!canContinue}
            fullWidth
            variant='gold'
            className='mt-3'
          >
            {t.common.continue}
          </Button>
        </form>
      )}

      <Dialog open={isRestartOpen} onOpenChange={setIsRestartOpen}>
        <DialogContent className='sm:mx-auto'>
          <DialogHeader className='px-12'>
            <DialogTitle className='text-lg'>
              {t.newGame.restartDealTitle}
            </DialogTitle>
            <DialogDescription className='mt-2'>
              {t.newGame.restartDealHelp}
            </DialogDescription>
          </DialogHeader>
          <DialogBody className='space-y-2'>
            <Button
              onClick={() => setIsRestartOpen(false)}
              fullWidth
              variant='gold'
            >
              {t.newGame.keepDealing}
            </Button>
            <Button onClick={onBack} fullWidth variant='ghost'>
              {t.newGame.restartDealConfirm}
            </Button>
          </DialogBody>
        </DialogContent>
      </Dialog>
    </div>
  )
}
