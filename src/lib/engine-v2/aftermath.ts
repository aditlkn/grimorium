import type { EngineEvent } from './types'
import type { EngineState } from './state'
import { processRoleEngineEvents } from './roleTriggers'
import { checkForWinner } from './winConditions'

export function processAftermath(
  state: EngineState,
  emittedEvents: EngineEvent[],
): { state: EngineState; emittedEvents: EngineEvent[] } {
  let nextState = state

  for (const event of emittedEvents) {
    for (const handler of nextState.aftermathHandlers) {
      nextState = handler(nextState, event)
    }
  }

  const reacted = processRoleEngineEvents(nextState, emittedEvents)

  return {
    ...reacted,
    state: checkForWinner(reacted.state, emittedEvents),
  }
}
