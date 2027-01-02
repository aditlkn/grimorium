import { isRoleActive } from '../runtime'
import { createInformationIntent } from '../../intents'
import { clearPlayerNote, getPlayer, setPlayerNote, type EngineState } from '../../state'
import {
  createGameOutcomeProposalIntent,
  createPlayerSelectionPromptIntent,
} from '../../storyteller'
import type { EnginePlayer } from '../../types'
import type { EngineRoleCompositeResult, EngineRoleDefinition } from '../types'

const COUNTERPART_NOTE_KEY = 'evilTwinCounterpartId'
const IS_EVIL_TWIN_NOTE_KEY = 'evilTwinIsEvil'

function clearTwinNotes(state: EngineState): EngineState {
  let nextState = state

  for (const player of state.players) {
    nextState = clearPlayerNote(nextState, player.id, COUNTERPART_NOTE_KEY)
    nextState = clearPlayerNote(nextState, player.id, IS_EVIL_TWIN_NOTE_KEY)
  }

  return nextState
}

function canBeTwins(evilTwin: EnginePlayer, other: EnginePlayer): boolean {
  return other.id !== evilTwin.id && other.alignment !== evilTwin.alignment
}

export const evilTwinRole: EngineRoleDefinition = {
  id: 'evil_twin',
  roleTeam: 'minion',
  blocksGoodWin: ({ state, player }) => {
    const twinId = player.notes?.[COUNTERPART_NOTE_KEY]
    const twin =
      typeof twinId === 'string' ? getPlayer(state, twinId) : undefined
    if (!twin || !isRoleActive(state, player.id)) return false

    return (
      twin.life.projection.trueState === 'alive' ||
      // Executing the good twin is evil's win, even with the Demon dead.
      (twin.alignment === 'good' &&
        state.events.some(
          (event) =>
            event.type === 'player_died' &&
            event.intent.targetPlayerId === twin.id &&
            event.intent.cause === 'execution',
        ))
    )
  },
  performAbility: ({ state, player }, action) => {
    if (action.kind !== 'link_twin' || typeof action.targetPlayerId !== 'string') {
      return state
    }

    const target = getPlayer(state, action.targetPlayerId)
    if (!target || !canBeTwins(player, target)) {
      return state
    }

    let nextState = clearTwinNotes(state)
    nextState = setPlayerNote(nextState, player.id, COUNTERPART_NOTE_KEY, target.id)
    nextState = setPlayerNote(nextState, player.id, IS_EVIL_TWIN_NOTE_KEY, true)
    nextState = setPlayerNote(nextState, target.id, COUNTERPART_NOTE_KEY, player.id)
    nextState = setPlayerNote(nextState, target.id, IS_EVIL_TWIN_NOTE_KEY, false)

    const result: EngineRoleCompositeResult = {
      baseState: nextState,
      intents: [
        createInformationIntent({
          audience: 'player',
          playerId: player.id,
          title: 'Your good twin',
          summary: 'Learn which player is your good twin.',
          fragments: [
            { kind: 'text', text: 'Your good twin is ' },
            { kind: 'player', playerId: target.id },
            { kind: 'text', text: '.' },
          ],
          sourcePlayerId: player.id,
          sourceRoleId: player.roleId,
        }),
        createInformationIntent({
          audience: 'player',
          playerId: target.id,
          title: 'Your evil twin',
          summary: 'Learn which player is your evil twin.',
          fragments: [
            { kind: 'text', text: 'Your evil twin is ' },
            { kind: 'player', playerId: player.id },
            { kind: 'text', text: '.' },
          ],
          sourcePlayerId: player.id,
          sourceRoleId: player.roleId,
        }),
      ],
    }

    return result
  },
  getRoleEntryTriggers: ({ player }) => [
    {
      id: `${player.id}:evil-twin-choose-twin`,
      when: (_ctx, { engineEvent }) =>
        engineEvent?.type === 'player_role_changed' &&
        engineEvent.newRoleId === 'evil_twin',
      handle: ({ state }) => {
        const evilTwin = getPlayer(state, player.id) ?? player
        const candidates = state.players.filter(
          (other) =>
            canBeTwins(evilTwin, other) &&
            other.life.projection.trueState === 'alive',
        )
        if (candidates.length === 0) return state

        return createPlayerSelectionPromptIntent({
          id: `evil_twin:${evilTwin.id}:choose-twin:${state.events.length}`,
          resolutionMode: 'choice_required',
          title: 'Choose the twin',
          message: `${evilTwin.name} became the Evil Twin. Choose their twin.`,
          sourcePlayerId: evilTwin.id,
          sourceRoleId: 'evil_twin',
          candidatePlayerIds: candidates.map(({ id }) => id),
          candidateLabels: Object.fromEntries(
            candidates.map(({ id, name }) => [id, name]),
          ),
          onResolve: [
            {
              kind: 'use_ability',
              playerId: evilTwin.id,
              actionKind: 'link_twin',
            },
          ],
        })
      },
    },
  ],
  getRoleTriggers: ({ player }) => [
    {
      id: `${player.id}:evil-twin-execution-outcome`,
      event: 'onPlayerExecuted',
      allowedWhile: 'alive_only',
      malfunctionPolicy: 'fail_closed',
      scope: { subject: 'any' },
      when: ({ state, player: currentPlayer }, occurrence) => {
        if (occurrence.subject.kind !== 'player') {
          return false
        }

        const counterpartId = currentPlayer.notes?.[COUNTERPART_NOTE_KEY]
        return (
          typeof counterpartId === 'string' &&
          occurrence.subject.playerId === counterpartId &&
          getPlayer(state, counterpartId)?.alignment === 'good'
        )
      },
      handle: ({ state, player: currentPlayer }, occurrence) => {
        const counterpartId = currentPlayer.notes?.[COUNTERPART_NOTE_KEY] as string
        const executedPlayerId =
          occurrence.subject.kind === 'player' ? occurrence.subject.playerId : null
        const executedPlayer = executedPlayerId ? getPlayer(state, executedPlayerId) : null

        return createGameOutcomeProposalIntent({
          title: 'Good Twin executed',
          message:
            'The Good Twin was executed. End the game for evil, or continue anyway?',
          winner: 'demon',
          reason: `Good Twin ${executedPlayer?.name ?? counterpartId} was executed.`,
          sourcePlayerId: currentPlayer.id,
          sourceRoleId: currentPlayer.roleId,
        })
      },
    },
  ],
}
