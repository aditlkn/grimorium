import {
  resolveStorytellerChoice,
  type EngineState,
} from '../engine-v2/state'
import type { StorytellerChoice } from '../engine-v2/types'
import type { PreparedAnswer } from './types'

type Resolution = NonNullable<StorytellerChoice['onResolve']>[number]

/** These change the game, so they're asked as soon as they come up. */
const URGENT: Resolution['kind'][] = [
  'resolve_game_outcome',
  'kill_selected_player',
  'use_ability',
  'resolve_special_execution',
]

export function getResolution<Kind extends Resolution['kind']>(
  choice: StorytellerChoice,
  kind: Kind,
): Extract<Resolution, { kind: Kind }> | undefined {
  return choice.onResolve?.find(
    (action): action is Extract<Resolution, { kind: Kind }> =>
      action.kind === kind,
  )
}

function isUrgent(choice: StorytellerChoice): boolean {
  return URGENT.some((kind) => getResolution(choice, kind))
}

/** What the Storyteller has to decide now, leaving who won until last. */
export function getUrgentChoice(state: EngineState): StorytellerChoice | null {
  if (state.gameOutcome.ended) return null

  const urgent = state.pendingStorytellerChoices.filter(isUrgent)
  return (
    urgent.find((choice) => !getResolution(choice, 'resolve_game_outcome')) ??
    urgent[0] ??
    null
  )
}

/** What the Storyteller has to decide before this player can be told. */
export function getInfoChoice(
  state: EngineState,
  playerId: string,
  roleId: string,
): StorytellerChoice | null {
  return (
    state.pendingStorytellerChoices.find(
      (choice) =>
        choice.sourcePlayerId === playerId &&
        choice.sourceRoleId === roleId &&
        !isUrgent(choice),
    ) ?? null
  )
}

export function describeQuestion(choice: StorytellerChoice): string {
  return JSON.stringify([choice.candidatePlayerIds, choice.onResolve])
}

/** Answers this player's questions as prepared, as far as they still apply. */
export function applyAnswers(
  state: EngineState,
  answers: Record<string, PreparedAnswer>,
  playerId: string,
  roleId: string,
): EngineState {
  let next = state
  for (;;) {
    const choice = getInfoChoice(next, playerId, roleId)
    const answer = choice && answers[choice.id]
    if (!answer || answer.question !== describeQuestion(choice)) return next

    const answered = resolveStorytellerChoice(next, choice.id, answer.value)
    if (answered === next) return next
    next = answered
  }
}
