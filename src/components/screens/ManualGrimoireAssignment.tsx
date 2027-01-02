import { useMemo, useState } from 'react'
import { getRole } from '../../lib/roles'
import { getRoleTeamId } from '../../lib/identity'
import type { RoleId } from '../../lib/roles/types'
import { canBeDrunk, getDealtRoleIds, hasDrunk } from '../../lib/scripts/drunk'
import { getTeam } from '../../lib/teams'
import { useI18n, getEffectName, getRoleName, interpolate } from '../../lib/i18n'
import {
  Badge,
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Icon,
} from '../atoms'
import { ScreenFooter } from '../layouts/ScreenFooter'
import { SetupHeader } from '../layouts/SetupHeader'
import { SeatingTable, SeatToken } from '../items/SeatingTable'
import { findSameName } from '../../lib/playerNames'
import { cn } from '../../lib/utils'
import type { PreparedRoleAssignment } from './RoleDeal'

type SeatAssignment = {
  slotId: string
  seatNumber: number
  playerName: string
  roleId: RoleId | null
}

type Props = {
  playerCount: number
  selectedRoles: string[]
  /** Players who are already seated, in order. Their names can't be changed. */
  names?: string[]
  onComplete: (assignments: PreparedRoleAssignment[]) => void
  onBack: () => void
}

function buildSeatAssignments(
  playerCount: number,
  names: string[] = [],
): SeatAssignment[] {
  return Array.from({ length: playerCount }, (_, index) => ({
    slotId: `seat-${index + 1}`,
    seatNumber: index + 1,
    playerName: names[index] ?? '',
    roleId: null,
  }))
}

export function ManualGrimoireAssignment({
  playerCount,
  selectedRoles,
  names,
  onComplete,
  onBack,
}: Props) {
  const { t, language } = useI18n()
  const [seats, setSeats] = useState<SeatAssignment[]>(() =>
    buildSeatAssignments(playerCount, names),
  )
  const [selectedSeatId, setSelectedSeatId] = useState<string>('seat-1')
  const [isSeatSheetOpen, setIsSeatSheetOpen] = useState(false)

  const selectedSeat = seats.find((seat) => seat.slotId === selectedSeatId) ?? null

  const [drunkSeatId, setDrunkSeatId] = useState<string | null>(null)
  const drunkInPlay = hasDrunk(selectedRoles)

  const rolePool = useMemo(() => {
    const pool: Record<string, number> = {}
    for (const roleId of getDealtRoleIds(selectedRoles)) {
      pool[roleId] = (pool[roleId] ?? 0) + 1
    }
    return pool
  }, [selectedRoles])

  const assignedCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const seat of seats) {
      if (!seat.roleId) continue
      counts[seat.roleId] = (counts[seat.roleId] ?? 0) + 1
    }
    return counts
  }, [seats])

  const availableRolesForSeat = useMemo(() => {
    if (!selectedSeat) return []

    return Object.entries(rolePool)
      .filter(([roleId, total]) => {
        const assigned = assignedCounts[roleId] ?? 0
        return assigned < total || selectedSeat.roleId === roleId
      })
      .map(([roleId]) => roleId as RoleId)
  }, [assignedCounts, rolePool, selectedSeat])

  const remainingRoles = useMemo(() => {
    const result: RoleId[] = []
    for (const [roleId, total] of Object.entries(rolePool)) {
      const remaining = total - (assignedCounts[roleId] ?? 0)
      for (let i = 0; i < remaining; i++) {
        result.push(roleId as RoleId)
      }
    }
    return result
  }, [assignedCounts, rolePool])

  const assignedSeatCount = seats.filter((seat) => seat.roleId).length
  const namedSeatCount = seats.filter((seat) => seat.playerName.trim()).length
  const allRolesAssigned = seats.every((seat) => seat.roleId)
  const allNamesAssigned = seats.every((seat) => seat.playerName.trim())
  const getSameName = (seat: { slotId: string; playerName: string }) =>
    findSameName(
      seat.playerName,
      seats
        .filter((other) => other.slotId !== seat.slotId)
        .map((other) => other.playerName),
    )
  const repeatedName = seats.map(getSameName).find(Boolean)
  const canStart =
    allRolesAssigned &&
    allNamesAssigned &&
    !repeatedName &&
    (!drunkInPlay || !!drunkSeatId)

  const updateSeat = (seatId: string, patch: Partial<SeatAssignment>) => {
    setSeats((current) =>
      current.map((seat) => (seat.slotId === seatId ? { ...seat, ...patch } : seat)),
    )
  }

  const handleRoleSelect = (roleId: RoleId) => {
    if (!selectedSeat) return

    // A new character on the Drunk's seat is a new decision.
    if (selectedSeat.slotId === drunkSeatId && roleId !== selectedSeat.roleId) {
      setDrunkSeatId(null)
    }
    updateSeat(selectedSeat.slotId, { roleId })
  }

  const handleStart = () => {
    if (!canStart) return

    const preparedAssignments: PreparedRoleAssignment[] = seats.map((seat) => {
      const roleId = seat.roleId as RoleId
      const isDrunk = seat.slotId === drunkSeatId
      return {
        slotId: seat.slotId,
        roleId,
        playerName: seat.playerName.trim(),
        locked: true,
        revealOrder: seat.seatNumber,
        isDrunk,
      }
    })

    onComplete(preparedAssignments)
  }

  const handleSeatOpen = (seatId: string) => {
    setSelectedSeatId(seatId)
    setIsSeatSheetOpen(true)
  }

  return (
    <Dialog open={isSeatSheetOpen} onOpenChange={setIsSeatSheetOpen}>
      <div className='min-h-app bg-gradient-to-b from-grimoire-purple via-grimoire-dark to-grimoire-darker flex flex-col'>
        <SetupHeader title={t.newGame.step3Title} step={3} onBack={onBack} />

        <div className='px-4 py-3 bg-white/5 border-b border-white/10'>
          <div className='max-w-lg mx-auto flex items-center justify-between gap-3 text-sm'>
            <div className='flex items-center gap-2 text-parchment-300'>
              <Icon name='users' size='sm' className='text-mystic-gold/70' />
              <span>{assignedSeatCount} / {playerCount} {t.common.roles.toLowerCase()}</span>
            </div>
            <div className='text-parchment-500'>
              {namedSeatCount} / {playerCount} {t.common.players.toLowerCase()}
            </div>
          </div>
        </div>

        <div className='flex-1 px-4 py-4 max-w-lg mx-auto w-full overflow-y-auto space-y-4'>
          <div className='rounded-xl border border-mystic-gold/20 bg-mystic-gold/5 p-4'>
            <p className='text-sm text-parchment-300 leading-relaxed'>
              {names ? t.room.assignHelp : t.newGame.grimoireAssignmentHelp}
            </p>
          </div>

          <section className='rounded-2xl border border-mystic-gold/20 bg-white/[0.03] backdrop-blur-sm px-1.5 py-3'>
            <div className='flex items-center gap-2 mb-3 px-2'>
              <Icon name='users' size='sm' className='text-mystic-gold' />
              <h2 className='font-tarot text-sm uppercase tracking-wider text-parchment-100'>
                {t.game.grimoireCircle}
              </h2>
            </div>

            <SeatingTable>
              {seats.map((seat) => {
                const role = seat.roleId ? getRole(seat.roleId) : null

                return (
                  <SeatToken
                    key={seat.slotId}
                    name={
                      seat.playerName.trim() ||
                      interpolate(t.game.grimoireSeat, { seat: seat.seatNumber })
                    }
                    nameClassName={
                      getSameName(seat)
                        ? 'text-amber-300'
                        : seat.playerName.trim()
                          ? undefined
                          : 'text-parchment-500'
                    }
                    roleName={
                      role ? getRoleName(role.id, language) : t.newGame.noRoleYet
                    }
                    icon={role?.icon ?? 'user'}
                    teamId={role && getRoleTeamId(role)}
                    tokens={
                      seat.slotId === drunkSeatId
                        ? [
                            {
                              id: 'drunk',
                              label: getEffectName('drunk', language),
                              type: 'nerf',
                            },
                          ]
                        : []
                    }
                    isSelected={seat.slotId === selectedSeatId}
                    onClick={() => handleSeatOpen(seat.slotId)}
                  />
                )
              })}
            </SeatingTable>
          </section>

          <section className='rounded-2xl border border-white/10 bg-white/5 p-4'>
            <div className='flex items-center gap-2 mb-3'>
              <Icon name='scrollText' size='sm' className='text-mystic-gold' />
              <h2 className='font-tarot text-sm uppercase tracking-wider text-parchment-100'>
                {t.newGame.randomPool}
              </h2>
            </div>

            {remainingRoles.length > 0 ? (
              <div className='flex flex-wrap gap-1.5'>
                {remainingRoles.map((roleId, index) => {
                  const role = getRole(roleId)
                  return (
                    <Badge
                      key={`${roleId}-${index}`}
                      variant={role ? (getRoleTeamId(role) ?? 'townsfolk') : 'townsfolk'}
                      className='inline-flex items-center gap-1'
                    >
                      {role && <Icon name={role.icon} size='xs' />}
                      {getRoleName(roleId, language)}
                    </Badge>
                  )
                })}
              </div>
            ) : (
              <p className='text-sm text-parchment-400'>
                {t.newGame.allRolesPlaced}
              </p>
            )}
          </section>
        </div>

        <ScreenFooter>
          {repeatedName && (
            <p className='mb-2 text-center text-xs text-amber-300 break-words'>
              {interpolate(t.newGame.seatsNeedDifferentNames, {
                name: repeatedName,
              })}
            </p>
          )}
          {!repeatedName && !allNamesAssigned && (
            <p className='mb-2 text-center text-xs text-parchment-500'>
              {t.newGame.allSeatsNeedNames}
            </p>
          )}
          {!repeatedName && allNamesAssigned && !allRolesAssigned && (
            <p className='mb-2 text-center text-xs text-parchment-500'>
              {t.newGame.allSeatsNeedRoles}
            </p>
          )}
          {!repeatedName && allNamesAssigned && allRolesAssigned && drunkInPlay && !drunkSeatId && (
            <p className='mb-2 text-center text-xs text-amber-300'>
              {t.newGame.drunkSeatHint}
            </p>
          )}
          <Button
            onClick={handleStart}
            disabled={!canStart}
            fullWidth
            size='lg'
            variant='gold'
          >
            <Icon name='play' size='md' className='mr-2' />
            {names ? t.room.dealCards : t.common.startGame}
          </Button>
        </ScreenFooter>
      </div>

      <DialogContent className='max-h-[92vh]'>
        {selectedSeat && (
          <>
            <DialogHeader>
              <DialogTitle>
                {names
                  ? selectedSeat.playerName
                  : interpolate(t.game.grimoireSeat, {
                      seat: selectedSeat.seatNumber,
                    })}
              </DialogTitle>
              <DialogDescription className='mt-2'>
                {selectedSeat.roleId
                  ? getRoleName(selectedSeat.roleId, language)
                  : t.newGame.chooseRoleForSeat}
              </DialogDescription>
            </DialogHeader>

            <DialogBody className='space-y-5'>
              <div>
                <label className='block text-xs uppercase tracking-[0.18em] text-parchment-500 mb-2'>
                  {t.newGame.chooseRoleForSeat}
                </label>
                <div className='flex flex-wrap gap-2'>
                  {availableRolesForSeat.map((roleId) => {
                    const role = getRole(roleId)
                    if (!role) return null
                    const team = getTeam(getRoleTeamId(role) ?? 'townsfolk')
                    const isSelectedRole = selectedSeat.roleId === roleId

                    return (
                      <button
                        key={roleId}
                        type='button'
                        onClick={() => handleRoleSelect(roleId)}
                        className={cn(
                          'inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                          isSelectedRole
                            ? cn(
                                team.colors.badge,
                                team.colors.badgeText,
                                'ring-1 ring-white/20',
                              )
                            : cn(
                                'bg-white/5 border-white/15 hover:bg-white/10',
                                team.colors.text,
                              ),
                        )}
                      >
                        <Icon
                          name={role.icon}
                          size='xs'
                        />
                        {getRoleName(roleId, language)}
                      </button>
                    )
                  })}
                </div>
              </div>

              {!names && (
                <div>
                  <label className='block text-xs uppercase tracking-[0.18em] text-parchment-500 mb-2'>
                    {t.newGame.playerNameLabel}
                  </label>
                  <input
                    type='text'
                    value={selectedSeat.playerName}
                    onChange={(event) =>
                      updateSeat(selectedSeat.slotId, { playerName: event.target.value })
                    }
                    placeholder={t.newGame.playerNamePlaceholder}
                    aria-invalid={!!getSameName(selectedSeat)}
                    className='w-full rounded-xl border border-white/10 bg-grimoire-dark/80 px-4 py-3 text-sm text-parchment-100 placeholder:text-parchment-600 focus:outline-none focus:ring-2 focus:ring-mystic-gold/30'
                  />
                  <p role='status' className='mt-2 text-sm text-amber-300 empty:hidden break-words'>
                    {getSameName(selectedSeat) &&
                      interpolate(t.newGame.nameTaken, {
                        name: getSameName(selectedSeat) ?? '',
                      })}
                  </p>
                </div>
              )}

              {drunkInPlay && canBeDrunk(selectedSeat.roleId) && (
                <button
                  type='button'
                  role='switch'
                  aria-checked={selectedSeat.slotId === drunkSeatId}
                  onClick={() =>
                    setDrunkSeatId(
                      selectedSeat.slotId === drunkSeatId
                        ? null
                        : selectedSeat.slotId,
                    )
                  }
                  className={cn(
                    'w-full min-h-12 flex items-center gap-3 rounded-xl border px-4 py-2.5 text-left text-sm transition-colors',
                    selectedSeat.slotId === drunkSeatId
                      ? 'border-mystic-gold/60 bg-mystic-gold/10 text-parchment-100'
                      : 'border-white/10 bg-white/5 text-parchment-300',
                  )}
                >
                  <Icon name='beer' size='sm' className='shrink-0 text-mystic-gold' />
                  <span className='flex-1'>
                    {selectedSeat.slotId === drunkSeatId
                      ? t.newGame.drunkAssigned
                      : t.newGame.assignDrunk}
                  </span>
                  {selectedSeat.slotId === drunkSeatId && (
                    <Icon name='check' size='sm' className='shrink-0 text-mystic-gold' />
                  )}
                </button>
              )}
            </DialogBody>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
