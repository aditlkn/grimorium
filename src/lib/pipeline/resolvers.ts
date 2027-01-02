import {
  Intent,
  KillIntent,
  NominateIntent,
  ExecuteIntent,
  StateChanges,
} from './types'
import { GameState, isAlive } from '../types'

// ============================================================================
// DEFAULT RESOLVERS
// ============================================================================
// These define what happens when an intent is NOT prevented or redirected
// by any handler. They produce the "default" state changes for each intent.
// ============================================================================

type IntentResolver = (intent: Intent, state: GameState) => StateChanges

/**
 * Default kill resolution: add a "dead" effect to the target.
 * No history entry needed — death announcements happen in startDay().
 */
function resolveKill(intent: Intent, state: GameState): StateChanges {
  const kill = intent as KillIntent
  const isAlreadyDead = state.players.some(
    (p) => p.id === kill.targetId && !isAlive(p),
  )
  if (isAlreadyDead) return { entries: [] }
  return {
    entries: [],
    addEffects: {
      [kill.targetId]: [
        {
          type: 'dead',
          data: { cause: kill.cause },
          expiresAt: 'never',
        },
      ],
    },
  }
}

/**
 * Default nomination resolution: record the nomination and transition to voting.
 */
function resolveNominate(intent: Intent, _state: GameState): StateChanges {
  const nom = intent as NominateIntent
  return {
    entries: [
      {
        type: 'nomination',
        message: [
          {
            type: 'i18n',
            key: 'history.nominates',
            params: {
              nominator: nom.nominatorId,
              nominee: nom.nomineeId,
            },
          },
        ],
        data: {
          nominatorId: nom.nominatorId,
          nomineeId: nom.nomineeId,
        },
      },
    ],
    // Phase stays 'day' — the GameScreen state machine handles showing
    // the voting UI via its own Screen type, independently of Phase.
  }
}

/**
 * Default execution resolution: kill the player and record the execution.
 * A dead player can be executed, but they don't die again.
 */
function resolveExecute(intent: Intent, state: GameState): StateChanges {
  const exec = intent as ExecuteIntent
  const wasAlreadyDead = state.players.some(
    (p) => p.id === exec.playerId && !isAlive(p),
  )
  return {
    entries: [
      {
        type: 'execution',
        message: [
          {
            type: 'i18n',
            key: 'history.executed',
            params: { player: exec.playerId },
          },
        ],
        data: {
          playerId: exec.playerId,
          ...(wasAlreadyDead ? { wasAlreadyDead } : {}),
        },
      },
    ],
    addEffects: wasAlreadyDead
      ? {}
      : {
          [exec.playerId]: [
            {
              type: 'dead',
              data: { cause: exec.cause },
              expiresAt: 'never',
            },
          ],
        },
  }
}

// ============================================================================
// RESOLVER REGISTRY
// ============================================================================

const resolvers: Record<string, IntentResolver> = {
  kill: resolveKill,
  nominate: resolveNominate,
  execute: resolveExecute,
}

export function getDefaultResolver(
  intentType: string,
): IntentResolver | undefined {
  return resolvers[intentType]
}
