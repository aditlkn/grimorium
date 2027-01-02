import type { SetupActionResult } from '../../../roles/types'
import { getCurrentAlignment } from '../../../identity'
import { hasEffect, type GameState, type PlayerState } from '../../../types'

/** The Evil Twin's counterpart is on the other side from them. */
export function getTwinChoices(
  state: GameState,
  evilTwin: PlayerState,
): PlayerState[] {
  return state.players.filter(
    (candidate) =>
      candidate.id !== evilTwin.id &&
      getCurrentAlignment(candidate) !== getCurrentAlignment(evilTwin),
  )
}

/** Links two players as twins, in place of any earlier pair. */
export function linkTwins(
  state: GameState,
  evilTwin: PlayerState,
  counterpartId: string,
): Pick<SetupActionResult, 'addEffects' | 'removeEffects'> {
  const removeEffects: Record<string, string[]> = {
    [evilTwin.id]: ['evil_twin_unpaired'],
  }
  for (const candidate of state.players) {
    if (!hasEffect(candidate, 'evil_twin_link')) continue
    removeEffects[candidate.id] = [
      ...(removeEffects[candidate.id] ?? []),
      'evil_twin_link',
      'evil_twin_reveal_pending',
    ]
  }

  const isEvilTwin = getCurrentAlignment(evilTwin) === 'evil'
  const twinEffects = (data: Record<string, unknown>) => [
    { type: 'evil_twin_link', data, expiresAt: 'never' as const },
    { type: 'evil_twin_reveal_pending', data, expiresAt: 'never' as const },
  ]
  return {
    removeEffects,
    addEffects: {
      [evilTwin.id]: twinEffects({ counterpartId, isEvilTwin }),
      [counterpartId]: twinEffects({
        counterpartId: evilTwin.id,
        isEvilTwin: !isEvilTwin,
      }),
    },
  }
}
