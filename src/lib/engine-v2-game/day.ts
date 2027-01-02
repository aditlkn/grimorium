import {
  applyRoleAbility,
  cancelNomination as cancelEngineNomination,
  castVote,
  closeVote,
  openVote,
  resolveExecution,
  resolveStorytellerChoice,
  startNomination,
  type EngineState,
} from '../engine-v2'
import { cancelNomination, getVoteThreshold } from '../game'
import { isDemonRoleId } from '../engine-v2/roleMetadata'
import { getCurrentState, hasEffect } from '../types'
import type { Game, GameState } from '../types'
import { getResolution, getUrgentChoice } from './choices'
import { beginNight } from './night'
import { projectPlayers } from './projection'
import { attachEngine, commit, getEngine, recordOutcome } from './store'
import type { NewEntry } from './store'

type Nomination = { nominatorId: string; nomineeId: string }

const isDead = (state: GameState, playerId: string) =>
  state.players.some(({ id, effects }) =>
    id === playerId ? effects.some(({ type }) => type === 'dead') : false,
  )

// ============================================================================
// WHAT'S NEXT
// ============================================================================

/** Ends the game or the day, once nothing is left for the Storyteller. */
export function settle(game: Game): Game {
  const { state, isDayOver } = getEngine(game)
  if (state.gameOutcome.ended) return recordOutcome(game)
  return isDayOver && !getUrgentChoice(state) ? beginNight(game) : game
}

/** The nomination that's being voted on, if any. */
export function getOpenNomination(game: Game): Nomination | null {
  const { day } = getEngine(game).state
  const nomination = day.nominations.find(
    ({ id }) => id === day.currentNominationId,
  )
  return nomination?.status === 'opened' ? nomination : null
}

// ============================================================================
// NOMINATIONS AND VOTES
// ============================================================================

function describeNomination(
  { nominatorId, nomineeId }: Nomination,
  outcome: 'nothing' | 'spent' | 'executed',
): NewEntry[] {
  const data = { nominatorId, nomineeId }
  const spent: NewEntry = {
    type: outcome === 'executed' ? 'virgin_execution' : 'virgin_spent',
    message: [
      {
        type: 'i18n',
        key:
          outcome === 'executed'
            ? 'roles.virgin.history.townsfolkExecuted'
            : 'roles.virgin.history.lostPurity',
        params: { nominator: nominatorId },
      },
    ],
    data: { ...data, virginTriggered: outcome === 'executed' },
  }
  if (outcome === 'executed') return [spent]

  const nominated: NewEntry = {
    type: 'nomination',
    message: [
      {
        type: 'i18n',
        key: 'history.nominates',
        params: { nominator: nominatorId, nominee: nomineeId },
      },
    ],
    data,
  }
  return outcome === 'spent' ? [spent, nominated] : [nominated]
}

export function nominatePlayer(
  game: Game,
  nominatorId: string,
  nomineeId: string,
): Game {
  const { state } = getEngine(game)
  const next = startNomination(state, { nominatorId, nomineeId })
  if (next === state) return game

  const nomination = { nominatorId, nomineeId }
  if (next.day.execution.status === 'resolved') {
    return commit(game, next, describeNomination(nomination, 'executed'))
  }
  // Until the Storyteller decides, there's nothing to say about it.
  if (getUrgentChoice(next)) return commit(game, next)

  const wasPure = (players: GameState['players']) =>
    players.some((player) => player.id === nomineeId && hasEffect(player, 'pure'))
  const { players } = getCurrentState(game)
  const isSpent = wasPure(players) && !wasPure(projectPlayers(next, players))
  return commit(
    game,
    next,
    describeNomination(nomination, isSpent ? 'spent' : 'nothing'),
  )
}

export function withdrawNomination(game: Game): Game {
  const { state } = getEngine(game)
  const nomination = getOpenNomination(game)
  if (!nomination || !state.day.currentNominationId) return game

  return attachEngine(
    cancelNomination(game, nomination.nominatorId, nomination.nomineeId),
    cancelEngineNomination(state, state.day.currentNominationId),
  )
}

export function recordVotes(game: Game, voterIds: string[]): Game {
  const { state } = getEngine(game)
  const nominationId = state.day.currentNominationId
  if (!nominationId) return game

  const next = closeVote(
    voterIds.reduce(
      (voting, voterId) => castVote(voting, { nominationId, voterId }),
      openVote(state, nominationId),
    ),
    nominationId,
  )
  const nomination = next.day.nominations.find(({ id }) => id === nominationId)
  if (!nomination) return game

  const { nomineeId } = nomination
  const before = getCurrentState(game)
  const voteCount = nomination.votes.length + nomination.ghostVotes.length
  const threshold = getVoteThreshold(before)
  const replacesBlock =
    next.day.block.nominationId === nominationId &&
    state.day.block.nominationId !== nominationId
  const clearsBlock = next.day.block.tied && !state.day.block.tied
  const data = {
    nomineeId,
    nomineeName: before.players.find(({ id }) => id === nomineeId)?.name,
    votedIds: [...nomination.votes, ...nomination.ghostVotes],
    voteCount,
    threshold,
    meetsThreshold: voteCount >= threshold,
    replacesBlock,
    clearsBlock,
  }

  const entries: NewEntry[] = [
    {
      type: 'vote',
      message: [
        {
          type: 'i18n',
          key: 'history.voteResult',
          params: { player: nomineeId, votes: voteCount, threshold },
        },
        {
          type: 'i18n',
          key: replacesBlock ? 'history.votePassed' : 'history.voteFailed',
          params: { player: nomineeId },
        },
      ],
      data,
    },
  ]
  if (clearsBlock) {
    entries.push({
      type: 'vote',
      message: [
        {
          type: 'i18n',
          key: 'history.voteTied',
          params: { player: nomineeId },
        },
      ],
      data: { ...data, votedIds: undefined },
    })
  }
  return commit(game, next, entries)
}

// ============================================================================
// ENDING THE DAY
// ============================================================================

/** Executes whoever is on the block. `settle` then starts the night. */
export function endDay(game: Game): Game {
  const { state } = getEngine(game)
  const next = resolveExecution(state)
  const { status, executedPlayerId } = next.day.execution
  const isNew = next !== state && status === 'resolved' && executedPlayerId

  return commit(
    game,
    next,
    isNew
      ? [
          {
            type: 'execution',
            message: [
              {
                type: 'i18n',
                key: 'history.executed',
                params: { player: executedPlayerId },
              },
            ],
            data: {
              playerId: executedPlayerId,
              ...(isDead(getCurrentState(game), executedPlayerId)
                ? { wasAlreadyDead: true }
                : {}),
            },
          },
        ]
      : [],
    { isDayOver: true },
  )
}

// ============================================================================
// THE SLAYER
// ============================================================================

function describeShot(
  before: EngineState,
  after: EngineState,
  slayerId: string,
  targetId: string,
): NewEntry {
  const find = (state: EngineState) =>
    state.players.find(({ id }) => id === targetId)
  const hit =
    find(before)?.life.projection.publicState === 'alive' &&
    find(after)?.life.projection.publicState !== 'alive'
  const wasDemon = isDemonRoleId(find(before)?.roleId ?? '')

  return {
    type: 'slayer_shot',
    message: [
      {
        type: 'i18n',
        key: `roles.slayer.history.${
          !hit ? 'missed' : wasDemon ? 'killedDemon' : 'killedAsDemon'
        }`,
        params: { slayer: slayerId, target: targetId },
      },
    ],
    data: {
      slayerId,
      targetId,
      hit,
      ...(hit && !wasDemon ? { registeredAsDemon: true } : {}),
    },
  }
}

export function shoot(game: Game, slayerId: string, targetId: string): Game {
  const { state } = getEngine(game)
  const next = applyRoleAbility(state, slayerId, {
    kind: 'slay',
    targetPlayerId: targetId,
  })
  if (next === state) return game

  const question = getUrgentChoice(next)
  return question && getResolution(question, 'use_ability')
    ? commit(game, next)
    : commit(game, next, [describeShot(state, next, slayerId, targetId)])
}

// ============================================================================
// THE STORYTELLER'S DECISIONS
// ============================================================================

/** Answers whatever `getUrgentChoice` asked. */
export function decide(game: Game, value: string): Game {
  const { state } = getEngine(game)
  const choice = getUrgentChoice(state)
  if (!choice) return game

  const next = resolveStorytellerChoice(state, choice.id, value)
  if (next === state) return game

  return commit(game, next, describeDecision(state, next, choice, value))
}

function describeDecision(
  before: EngineState,
  after: EngineState,
  choice: NonNullable<ReturnType<typeof getUrgentChoice>>,
  value: string,
): NewEntry[] {
  const execution = getResolution(choice, 'resolve_special_execution')
  if (execution) {
    const nomination = before.day.nominations.find(
      ({ id }) => id === execution.nominationId,
    )
    return nomination
      ? describeNomination(nomination, value === 'true' ? 'executed' : 'spent')
      : []
  }

  const ability = getResolution(choice, 'use_ability')
  if (ability?.actionKind === 'slay_registered') {
    const [targetId] = choice.candidatePlayerIds
    return [describeShot(before, after, ability.playerId, targetId)]
  }

  const death = getResolution(choice, 'kill_selected_player')
  if (death && value !== death.intent.targetPlayerId) {
    return [
      {
        type: 'effect_added',
        message: [
          {
            type: 'i18n',
            key: 'roles.imp.history.deflectRedirected',
            params: {
              player: death.intent.sourcePlayerId ?? '',
              target: death.intent.targetPlayerId,
              redirect: value,
            },
          },
        ],
        data: {},
      },
    ]
  }
  return []
}
