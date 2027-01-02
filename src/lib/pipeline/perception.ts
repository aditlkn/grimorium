import { GameState, PlayerState, EffectInstance } from '../types'
import {
  getEffect,
  getRegistrations,
  isMalfunctioning,
  resolveCanRegisterAs,
} from '../effects'
import {
  getCurrentAlignment,
  getCurrentRoleId,
  getCurrentRoleTeam,
} from '../identity'
import { TeamId } from '../teams'
import { Perception, PerceptionContext } from './types'

type RawPerception = Perception & { team?: TeamId }

function normalizePerception(perception: RawPerception): Perception {
  const { team, ...rest } = perception
  return {
    ...rest,
    roleTeam: team ?? rest.roleTeam ?? 'townsfolk',
  }
}

/**
 * Determine how a target player is perceived by an observer player.
 *
 * Starts with the target's actual role/roleTeam/alignment, then applies
 * any perception modifiers from the target's active effects.
 *
 * This is the core abstraction that decouples information-gathering roles
 * from roles that alter their own perception (Recluse, Spy, etc.).
 *
 * @param targetPlayer  - The player being observed
 * @param observerPlayer - The player whose information ability is querying
 * @param context - What aspect is being queried: "alignment", "roleTeam", or "role"
 * @param state - Current game state
 * @returns The (possibly modified) perception of the target player
 */
export function perceive(
  targetPlayer: PlayerState,
  observerPlayer: PlayerState,
  context: PerceptionContext,
  state: GameState,
): Perception {
  const roleTeam = getCurrentRoleTeam(targetPlayer) ?? 'townsfolk'

  let perception: Perception = {
    roleId: getCurrentRoleId(targetPlayer),
    roleTeam,
    alignment: getCurrentAlignment(targetPlayer),
  }

  // Collect and apply perception modifiers from the target's effects
  for (const effectInstance of targetPlayer.effects) {
    const effectDef = getEffect(effectInstance.type)
    if (!effectDef?.perceptionModifiers) continue

    // Registering falsely is an ability: it fails while drunk or poisoned.
    if (
      resolveCanRegisterAs(effectInstance, effectDef) &&
      isMalfunctioning(targetPlayer)
    )
      continue

    for (const modifier of effectDef.perceptionModifiers) {
      // Check if this modifier applies to the current context
      const contexts = Array.isArray(modifier.context)
        ? modifier.context
        : [modifier.context]
      if (!contexts.includes(context)) continue

      // Check if this modifier is restricted to specific observer roles
      if (modifier.observerRoles) {
        if (!modifier.observerRoles.includes(getCurrentRoleId(observerPlayer)))
          continue
      }

      // Apply the modification
      perception = normalizePerception(
        modifier.modify(
          perception,
          targetPlayer,
          observerPlayer,
          state,
          effectInstance.data,
        ) as RawPerception,
      )
    }
  }

  return perception
}

/**
 * Whether a player could register as a team other than through who they are.
 * This doesn't check their actual team: use `perceive()` for that.
 */
export function canRegisterAsTeam(player: PlayerState, roleTeam: TeamId): boolean {
  return getRegistrations(player, getEffect).some((r) => r.teams?.includes(roleTeam))
}

/** Whether a player could register as an alignment through an effect. */
export function canRegisterAsAlignment(
  player: PlayerState,
  alignment: 'good' | 'evil',
): boolean {
  return getRegistrations(player, getEffect).some((r) =>
    r.alignments?.includes(alignment),
  )
}

/**
 * Get players whose perception is ambiguous for a given context, without
 * referring to any specific role or effect: the Storyteller has to decide how
 * these register.
 *
 * - "alignment" context: checks `canRegisterAs.alignments`
 * - "roleTeam" context: checks `canRegisterAs.teams`
 * - "role" context: checks both (misregistration at any level affects role perception)
 *
 * With `team`, only players who could be on that team or not, for abilities
 * that look for just one.
 */
export function getAmbiguousPlayers(
  players: PlayerState[],
  context: PerceptionContext,
  team?: TeamId,
): PlayerState[] {
  return players.filter((player) =>
    getRegistrations(player, getEffect).some(({ teams = [], alignments = [] }) => {
      if (context === 'alignment') return alignments.length > 0
      if (context === 'role') return teams.length + alignments.length > 0
      if (!team) return teams.length > 0
      return getCurrentRoleTeam(player) === team
        ? teams.some((other) => other !== team)
        : teams.includes(team)
    }),
  )
}

/**
 * Create a local copy of GameState with perception overrides applied.
 *
 * For each player in `overrides`, finds their effects that have `canRegisterAs`
 * and injects `perceiveAs` data into the effect instance. This way, when
 * `perceive()` is called on the returned state, the existing perception
 * modifier on the effect (which reads `effectData?.perceiveAs`) will use
 * the narrator's chosen overrides.
 *
 * This is used locally within NightAction components — no game events are emitted.
 * The overrides are ephemeral and only affect the current calculation.
 */
export function applyPerceptionOverrides(
  state: GameState,
  overrides: Record<string, Partial<Perception>>,
): GameState {
  if (Object.keys(overrides).length === 0) return state

  return {
    ...state,
    players: state.players.map((player) => {
      const override = overrides[player.id]
      if (!override) return player

      // Find effects that declare canRegisterAs (on definition or instance)
      // and inject perceiveAs data
      const updatedEffects: EffectInstance[] = player.effects.map(
        (effectInstance) => {
          const effectDef = getEffect(effectInstance.type)
          const canRegisterAs = resolveCanRegisterAs(effectInstance, effectDef)
          if (!canRegisterAs) return effectInstance

          return {
            ...effectInstance,
            data: {
              ...effectInstance.data,
              perceiveAs: override,
            },
          }
        },
      )

      return { ...player, effects: updatedEffects }
    }),
  }
}
