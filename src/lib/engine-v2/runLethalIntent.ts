import { commitResolvedLethal } from './commit'
import { processAftermath } from './aftermath'
import { resolveEngineIntent } from './intents'
import { resolveLethalIntent } from './resolution'
import { getEngineRoleDefinition } from './roles/registry'
import { getPlayer, type EngineState } from './state'
import type { EngineIntent, LethalIntent, ResolvedLethalIntent } from './types'

export type LethalRunResult = {
  state: EngineState
  resolved: ResolvedLethalIntent
}

const REDIRECTED = 'redirected'

/** The same death, for someone else. It can't be redirected again. */
export function redirectLethalIntent(
  state: EngineState,
  intent: LethalIntent,
  targetPlayerId: string,
): EngineState {
  return runLethalIntent(state, {
    ...intent,
    id: `${intent.id}:${REDIRECTED}`,
    targetPlayerId,
    tags: [...(intent.tags ?? []), REDIRECTED],
  }).state
}

function getRedirect(
  state: EngineState,
  { intent, outcome }: ResolvedLethalIntent,
): EngineIntent | null {
  const player = getPlayer(state, intent.targetPlayerId)
  if (
    !player ||
    outcome.kind !== 'dead' ||
    intent.tags?.includes(REDIRECTED)
  ) {
    return null
  }

  const definition = getEngineRoleDefinition(player.roleId)
  return definition?.redirectsDeath?.({ state, player }, intent) ?? null
}

export function runLethalIntent(
  state: EngineState,
  intent: LethalIntent,
): LethalRunResult {
  const resolved = resolveLethalIntent(state, intent)
  const redirect = getRedirect(state, resolved)
  if (redirect) {
    return {
      state: resolveEngineIntent(state, redirect),
      resolved: {
        ...resolved,
        outcome: {
          kind: 'suppressed',
          reason: 'The Storyteller is choosing who dies.',
        },
      },
    }
  }

  const committed = commitResolvedLethal(state, resolved)
  const aftermath = processAftermath(committed.state, committed.emittedEvents)

  return {
    state: {
      ...aftermath.state,
      lastResolutionTrace: {
        intent: resolved.intent,
        defenses: resolved.applicableDefenses,
        outcome: resolved.outcome,
        committedEvents: committed.emittedEvents,
        aftermathEvents: aftermath.emittedEvents,
      },
    },
    resolved,
  }
}
