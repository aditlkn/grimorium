import type { EngineState } from '../../state'
import { createPlayerSelectionPromptIntent } from '../../storyteller'
import type { EnginePlayer } from '../../types'
import {
  arbitraryBooleanPolicy,
  createInformationFlow,
  playerMalfunctionPolicy,
} from './constrainedStorytellerInfo'
import { getResolvedRoleTeam } from '../../roleHelpers'
import { getPlayer } from '../../state'
import type { EngineRoleDefinition } from '../types'

const RED_HERRING_NOTE_KEY = 'fortuneTellerRedHerring'

function askForRedHerring(state: EngineState, player: EnginePlayer) {
  const goodPlayers = state.players.filter(
    ({ alignment }) => alignment === 'good',
  )

  return createPlayerSelectionPromptIntent({
    id: `fortune_teller:${player.id}:red-herring`,
    resolutionMode: 'choice_required',
    title: 'Choose the red herring',
    message: `Choose the good player who registers as a Demon to ${player.name}.`,
    sourcePlayerId: player.id,
    sourceRoleId: 'fortune_teller',
    candidatePlayerIds: goodPlayers.map(({ id }) => id),
    candidateLabels: Object.fromEntries(
      goodPlayers.map(({ id, name }) => [id, name]),
    ),
    onResolve: [
      {
        kind: 'set_note_selected_player',
        playerId: player.id,
        key: RED_HERRING_NOTE_KEY,
      },
    ],
  })
}

export const fortuneTellerRole: EngineRoleDefinition = {
  id: 'fortune_teller',
  roleTeam: 'townsfolk',
  abilityUsage: [
    {
      abilityId: 'read_fortune',
      actionKind: 'read_fortune',
      cadence: 'once_per_night',
      consumeWhen: 'on_attempt',
      allowedWhile: 'alive_only',
      malfunctionPolicy: 'storyteller_constrained_falsehood',
    },
  ],
  getReminders: ({ player }) => {
    const playerId = player.notes?.[RED_HERRING_NOTE_KEY]
    return typeof playerId === 'string'
      ? [
          {
            playerId,
            type: 'red_herring',
            data: { fortuneTellerId: player.id },
          },
        ]
      : []
  },
  getPhaseTriggers: ({ player }) => [
    {
      id: `${player.id}:fortune-teller-red-herring`,
      phases: ['first_night'],
      when: (ctx) => !ctx.player.notes?.[RED_HERRING_NOTE_KEY],
      handle: (ctx) => askForRedHerring(ctx.state, ctx.player),
    },
  ],
  getRoleEntryTriggers: ({ player }) => [
    {
      id: `${player.id}:fortune-teller-entered`,
      when: (_ctx, { engineEvent }) =>
        engineEvent?.type === 'player_role_changed' &&
        engineEvent.newRoleId === 'fortune_teller',
      handle: (ctx) => askForRedHerring(ctx.state, ctx.player),
    },
  ],
  performAbility: ({ state, player }, action) => {
    if (
      action.kind !== 'read_fortune' ||
      typeof action.firstPlayerId !== 'string' ||
      typeof action.secondPlayerId !== 'string'
    ) {
      return state
    }

    if (action.firstPlayerId === action.secondPlayerId) {
      return state
    }

    const first = getPlayer(state, action.firstPlayerId)
    const second = getPlayer(state, action.secondPlayerId)
    if (!first || !second) {
      return state
    }

    const redHerringId = player.notes?.[RED_HERRING_NOTE_KEY]
    const seesDemon =
      first.id === redHerringId ||
      second.id === redHerringId ||
      getResolvedRoleTeam(first.roleId) === 'demon' ||
      getResolvedRoleTeam(second.roleId) === 'demon'

    return createInformationFlow<boolean>({
      id: `fortune_teller:${player.id}:${first.id}:${second.id}:truth`,
      playerId: player.id,
      sourceRoleId: player.roleId,
      truthful: () => ({
        truth: seesDemon,
        packet: {
          title: 'Fortune Teller',
          summary: seesDemon
            ? 'At least one chosen player registers as a Demon.'
            : 'Neither chosen player registers as a Demon.',
          fragments: [
            { kind: 'text', text: 'Among ' },
            { kind: 'player', playerId: first.id },
            { kind: 'text', text: ' and ' },
            { kind: 'player', playerId: second.id },
            { kind: 'text', text: ', the answer is ' },
            { kind: 'boolean', value: seesDemon },
            { kind: 'text', text: '.' },
          ],
        },
      }),
      malfunctionPolicy: playerMalfunctionPolicy(
        state,
        player.id,
        arbitraryBooleanPolicy({
          promptTitle: 'Choose Fortune Teller result',
          promptMessage:
            'This ability is malfunctioning. Choose whether to show yes or no for these two players.',
          truthyLabel: 'Yes',
          falsyLabel: 'No',
          packet: {
            title: 'Fortune Teller',
            summary: 'Storyteller-selected malfunction result.',
            fragments: [
              { kind: 'text', text: 'Among ' },
              { kind: 'player', playerId: first.id },
              { kind: 'text', text: ' and ' },
              { kind: 'player', playerId: second.id },
              { kind: 'text', text: ', the answer is ' },
              { kind: 'selected_boolean' },
              { kind: 'text', text: '.' },
            ],
          },
        }),
      ),
    })
  },
}
