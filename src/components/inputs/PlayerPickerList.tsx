import { useContext } from 'react'
import { PlayerState, hasEffect } from '../../lib/types'
import {
  getCurrentAlignment,
  getCurrentRole,
  getRoleTeamId,
} from '../../lib/identity'
import { getTeam } from '../../lib/teams'
import { getEffect } from '../../lib/effects'
import { useI18n, getRoleName as getRegistryRoleName } from '../../lib/i18n'
import { Icon } from '../atoms'
import { IconName } from '../atoms/icon'
import { PlayerFacingContext, useHandback } from '../context/PlayerFacingContext'
import { PlayerRoleIcon, filterVisibleEffects } from '../items/PlayerRoleIcon'
import {
  PlayerCard,
  PlayerCardGrid,
  type PlayerCardVariant,
} from './PlayerCard'
import { isShownMarker } from '../items/PlayerRoleIcon'

export type PlayerGroup = {
  label: string
  playerIds: string[]
}

type PlayerPickerListProps = {
  /** Players available for selection. Pre-filtered by the caller. */
  players: PlayerState[]

  /** Currently selected player ID(s). */
  selected: string[]

  /** Called when a player is tapped. */
  onSelect: (playerId: string) => void

  /**
   * How many players must/can be selected.
   * - A number (e.g. 1, 2) caps selection at that count.
   *   When exactly 1, tapping a new item replaces the previous selection (radio behavior).
   *   When > 1, tapping toggles (checkbox behavior, capped at max).
   * - `null` means free selection (any number).
   */
  selectionCount?: number | null

  /**
   * Color variant for the selection highlight.
   * - "blue" (default): good/neutral actions (info roles, Monk, Butler)
   * - "red": evil/aggressive actions (Imp kill, nominations, Slayer)
   */
  variant?: PlayerCardVariant

  /**
   * Optional annotations to show per player (e.g., "Current player").
   * Maps playerId to annotation text.
   */
  annotations?: Record<string, string>

  /**
   * Players who can't be picked at the moment, but could be after another
   * choice changes. Leave out players who can't be picked at all.
   */
  disabled?: Set<string>

  /**
   * Optional grouping to separate players into visually distinct sections.
   */
  groups?: PlayerGroup[]
}

/**
 * Players to pick from, with their characters and effects. Inside a
 * `PlayerFacingScreen` it shows only names and who was dead before
 * tonight.
 */
export function PlayerPickerList({
  players,
  selected,
  onSelect,
  selectionCount = 1,
  variant = 'blue',
  annotations,
  disabled: disabledSet,
  groups,
}: PlayerPickerListProps) {
  const { t, language } = useI18n()
  const { isPlayerFacing } = useHandback()
  const { publiclyDead } = useContext(PlayerFacingContext)

  const isAtMax =
    selectionCount !== null &&
    selectionCount !== undefined &&
    selected.length >= selectionCount

  const renderPlayer = (player: PlayerState) => {
    const isSelected = selected.includes(player.id)
    // When selectionCount === 1, allow tapping a different item to replace (radio behavior)
    const isDisabled =
      (!isSelected && isAtMax && selectionCount !== 1) ||
      (disabledSet?.has(player.id) ?? false)
    const isDead = hasEffect(player, 'dead')

    if (isPlayerFacing) {
      return (
        <PlayerCard
          key={player.id}
          name={player.name}
          icon={<Icon name='user' size='xl' className='text-parchment-400' />}
          isSelected={isSelected}
          isDisabled={isDisabled}
          isDead={publiclyDead?.has(player.id) ?? isDead}
          variant={variant}
          onClick={() => onSelect(player.id)}
        />
      )
    }

    const role = getCurrentRole(player)
    const roleTeamId = getRoleTeamId(role)
    const team = roleTeamId ? getTeam(roleTeamId) : null
    const alignment = getCurrentAlignment(player)
    const isEvilAlignment = alignment === 'evil'

    return (
      <PlayerCard
        key={player.id}
        name={player.name}
        icon={<PlayerRoleIcon player={player} size='md' />}
        detail={role && getRegistryRoleName(role.id, language)}
        detailClassName={team?.colors.text}
        note={
          [
            // Only worth saying when it isn't what their character suggests.
            team && isEvilAlignment !== team.isEvil
              ? isEvilAlignment
                ? t.game.registerAsEvil
                : t.game.registerAsGood
              : null,
            annotations?.[player.id],
          ]
            .filter(Boolean)
            .join(' • ') || undefined
        }
        markers={getEffectIcons(player)}
        isSelected={isSelected}
        isDisabled={isDisabled}
        isDead={isDead}
        variant={variant}
        onClick={() => onSelect(player.id)}
      />
    )
  }

  if (groups) {
    return (
      <div className='space-y-4'>
        {groups.map((group) => {
          if (group.playerIds.length === 0) return null

          const groupPlayers = group.playerIds
            .map((id) => players.find((p) => p.id === id))
            .filter((p): p is PlayerState => p !== undefined)

          return (
            <div key={group.label} className='space-y-2'>
              <div className='text-xs font-tarot tracking-wider text-parchment-400/80 uppercase ml-1 mb-1'>
                {group.label}
              </div>
              <PlayerCardGrid>{groupPlayers.map(renderPlayer)}</PlayerCardGrid>
            </div>
          )
        })}
      </div>
    )
  }

  return <PlayerCardGrid>{players.map(renderPlayer)}</PlayerCardGrid>
}

function getEffectIcons(player: PlayerState): IconName[] {
  const icons = filterVisibleEffects(player.effects)
    .filter((effect) => !isShownMarker(effect))
    .flatMap((effect) => getEffect(effect.type)?.icon ?? [])
  return [...new Set(icons)]
}
