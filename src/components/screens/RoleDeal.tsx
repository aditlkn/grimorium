import { useEffect, useState } from 'react'
import { RoleId } from '../../lib/roles/types'
import { useI18n, interpolate } from '../../lib/i18n'
import { dealRoles } from '../../lib/dealRoles'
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
import { SpinningCard } from '../items/CardDraw'
import { CardChoice } from '../items/CardChoice'
import { RoleReveal } from '../items/RoleReveal'
import { ScreenFooter } from '../layouts/ScreenFooter'
import { SetupHeader } from '../layouts/SetupHeader'
import { findSameName } from '../../lib/playerNames'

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

function buildPreparedAssignments(
  selectedRoles: string[],
): PreparedRoleAssignment[] {
  return dealRoles(selectedRoles).map((roleId, index) => ({
    slotId: `slot-${index + 1}`,
    roleId,
    playerName: '',
    locked: false,
    revealOrder: null,
    isDrunk: false,
  }))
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
    return (
      assignment && (
        <RoleReveal roleId={assignment.roleId} onHide={handleHideRole} />
      )
    )
  }

  if (phase.type === 'choose') {
    return (
      <div className='min-h-app bg-gradient-to-b from-grimoire-purple via-grimoire-dark to-grimoire-darker flex flex-col'>
        <SetupHeader
          title={t.newGame.roleDrawTitle}
          step={3}
          onBack={() => !drawn && setPhase({ type: 'name' })}
        />
        <CardChoice
          playerName={playerName}
          cardCount={playerCount}
          takenCards={assignments.flatMap((item, index) =>
            item.locked ? [index + 1] : [],
          )}
          onChoose={(number, from) =>
            handleChooseCard(assignments[number - 1].slotId, number, from)
          }
        />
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
