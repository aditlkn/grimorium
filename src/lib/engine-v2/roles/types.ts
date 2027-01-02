import type { EngineState } from '../state'
import type {
  AbilityUsagePolicy,
  AbilityOverride,
  DayNominationRecord,
  DeathCause,
  DefensiveModifier,
  EngineIntent,
  EnginePlayer,
  EnginePhase,
  EngineEvent,
  LethalIntent,
  MalfunctionPolicy,
  RoleTeam,
  TimedStatusEffect,
  TriggerRegistration,
  TriggerEvent,
} from '../types'

export type EngineRoleContext = {
  state: EngineState
  player: EnginePlayer
}

export type EngineRoleAction = {
  kind: string
  [key: string]: unknown
}

export type EngineRoleCompositeResult = {
  baseState: EngineState
  intents: EngineIntent[]
}

export type EngineRoleResult =
  | EngineState
  | EngineIntent
  | EngineIntent[]
  | EngineRoleCompositeResult

export type RoleTriggerSubject =
  | {
      kind: 'player'
      playerId: string
      roleId?: string
      alignment?: EnginePlayer['alignment']
      cause?: DeathCause
      phase?: EnginePhase
    }
  | {
      kind: 'phase'
      phase: EnginePhase
    }

export type EngineRoleTriggerOccurrence = {
  name:
    | 'onDayStarted'
    | 'onNominationStarted'
    | 'onNominationLocked'
    | 'onVoteOpened'
    | 'onVoteCast'
    | 'onVoteClosed'
    | 'onBlockUpdated'
    | 'onExecutionResolved'
    | 'onExecutionSkipped'
    | 'onPlayerExecuted'
    | 'onNoExecution'
    | 'onDayEnded'
    | 'onPlayerDied'
    | 'onPlayerRevived'
    | 'onRoleChanged'
    | 'onRoleEntered'
    | 'onAlignmentChanged'
    | 'onPhaseStarted'
  triggerEvent?: TriggerEvent
  engineEvent?: EngineEvent
  subject: RoleTriggerSubject
}

export type EngineRoleTriggerScope =
  | {
      subject: 'self'
    }
  | {
      subject: 'any'
      playerFilter?: {
        roleIds?: string[]
        roleTeams?: RoleTeam[]
        alignments?: EnginePlayer['alignment'][]
        deathCauses?: DeathCause[]
        phases?: EnginePhase[]
      }
    }
  | {
      subject: 'phase'
      phases?: EnginePhase[]
    }

export type EngineRoleTrigger = {
  id: string
  event: EngineRoleTriggerOccurrence['name']
  scope: EngineRoleTriggerScope
  malfunctionPolicy?: MalfunctionPolicy
  /** Leave out for something that also happens to dead players. */
  allowedWhile?: 'alive_only'
  when?: (ctx: EngineRoleContext, occurrence: EngineRoleTriggerOccurrence) => boolean
  handleMalfunction?: (
    ctx: EngineRoleContext,
    occurrence: EngineRoleTriggerOccurrence,
  ) => EngineRoleResult
  handle: (ctx: EngineRoleContext, occurrence: EngineRoleTriggerOccurrence) => EngineRoleResult
}

export type EngineRolePhaseTrigger = Omit<EngineRoleTrigger, 'event' | 'scope'> & {
  phases?: EnginePhase[]
}

export type EngineRoleEntryTrigger = Omit<EngineRoleTrigger, 'event' | 'scope'> & {
  scope?: Extract<EngineRoleTriggerScope, { subject: 'self' | 'any' }>
}

/** A reminder token on a player, for the Storyteller's Grimoire. */
export type EngineReminder = {
  playerId: string
  type: string
  data?: Record<string, unknown>
}

export type EngineRoleDefinition = {
  id: string
  roleTeam?: RoleTeam
  /** What this player may also register as, alive or dead. */
  registersAs?: { roleTeams: RoleTeam[]; alignment: EnginePlayer['alignment'] }
  passiveMalfunctionPolicy?: 'suppressed_passive'
  abilityUsage?: AbilityUsagePolicy[]
  /** For a character whose own text says when their ability ends. */
  losesAbility?: (ctx: EngineRoleContext) => boolean
  /** For reminders that come and go, such as who the Monk protects. */
  getReminders?: (ctx: EngineRoleContext) => EngineReminder[]
  shouldQueueNightAction?: (ctx: EngineRoleContext) => boolean
  getDynamicAbilityOverrides?: (ctx: EngineRoleContext) => AbilityOverride[]
  getDynamicStatusEffects?: (ctx: EngineRoleContext) => TimedStatusEffect[]
  /** Asked when this player is about to die, to change who dies. */
  redirectsDeath?: (
    ctx: EngineRoleContext,
    intent: LethalIntent,
  ) => EngineIntent | null
  getDynamicModifiers?: (ctx: EngineRoleContext) => DefensiveModifier[]
  /** While true, good can't win. */
  blocksGoodWin?: (ctx: EngineRoleContext) => boolean
  getTriggerRegistrations?: (ctx: EngineRoleContext) => TriggerRegistration[]
  /** Whether this player's own vote counts, checked when voting closes. */
  countsVote?: (ctx: EngineRoleContext, nomination: DayNominationRecord) => boolean
  getPhaseTriggers?: (ctx: EngineRoleContext) => EngineRolePhaseTrigger[]
  /** Whether this player has to be the one who becomes the next Demon. */
  becomesNextDemon?: (ctx: EngineRoleContext) => boolean
  getRoleEntryTriggers?: (ctx: EngineRoleContext) => EngineRoleEntryTrigger[]
  getRoleTriggers?: (ctx: EngineRoleContext) => EngineRoleTrigger[]
  /** While true, Townsfolk abilities give false information. */
  forcesFalseInformation?: (ctx: EngineRoleContext) => boolean
  performAbility?: (
    ctx: EngineRoleContext,
    action: EngineRoleAction,
  ) => EngineRoleResult
}
