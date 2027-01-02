import {
  arbitraryBoundedNumberPolicy,
  createInformationFlow,
  playerMalfunctionPolicy,
} from './constrainedStorytellerInfo'
import { countClosestMinionDistance } from '../../roleHelpers'
import type { EngineState } from '../../state'
import type {
  EngineRoleDefinition,
  EngineRoleEntryTrigger,
  EngineRolePhaseTrigger,
} from '../types'

function createClockmakerResult(
  state: EngineState,
  playerId: string,
  summary: string,
) {
  const distance = countClosestMinionDistance(state)

  return createInformationFlow<number>({
    id: `clockmaker:${playerId}:${summary}`,
    playerId,
    sourceRoleId: 'clockmaker',
    truthful: () => ({
      truth: distance,
      packet: {
        title: 'Clockmaker',
        summary,
        fragments: [
          { kind: 'text', text: 'The closest Demon and Minion are ' },
          { kind: 'number', value: distance },
          { kind: 'text', text: ' seats apart.' },
        ],
      },
    }),
    malfunctionPolicy: playerMalfunctionPolicy(
      state,
      playerId,
      arbitraryBoundedNumberPolicy({
        promptTitle: 'Choose Clockmaker result',
        promptMessage:
          'This ability is malfunctioning. Choose how many seats apart to show.',
        min: 1,
        max: Math.floor(state.players.length / 2),
        packet: {
          title: 'Clockmaker',
          summary,
          fragments: [
            { kind: 'text', text: 'The closest Demon and Minion are ' },
            { kind: 'selected_number' },
            { kind: 'text', text: ' seats apart.' },
          ],
        },
      }),
    ),
  })
}

export const clockmakerRole: EngineRoleDefinition = {
  id: 'clockmaker',
  roleTeam: 'townsfolk',
  shouldQueueNightAction: () => false,
  abilityUsage: [
    {
      abilityId: 'learn_distance',
      actionKind: 'learn_distance',
      cadence: 'once_per_game',
      consumeWhen: 'on_attempt',
      allowedWhile: 'alive_only',
      malfunctionPolicy: 'storyteller_arbitrary_info',
    },
  ],
  performAbility: ({ state, player }, action) => {
    if (action.kind !== 'learn_distance') {
      return state
    }

    return createClockmakerResult(
      state,
      player.id,
      'This is the shortest seated distance between any Demon and any Minion.',
    )
  },
  getPhaseTriggers: ({ player }): EngineRolePhaseTrigger[] => [
    {
      id: `${player.id}:clockmaker-first-night`,
      phases: ['first_night'],
      handle: ({ state, player: currentPlayer }) => {
        return createClockmakerResult(
          state,
          currentPlayer.id,
          'First night Clockmaker setup: this is the shortest seated distance between any Demon and any Minion.',
        )
      },
    },
  ],
  getRoleEntryTriggers: ({ player }): EngineRoleEntryTrigger[] => [
    {
      id: `${player.id}:clockmaker-on-role-entered`,
      when: (_ctx, occurrence) =>
        occurrence.engineEvent?.type === 'player_role_changed' &&
        occurrence.engineEvent.newRoleId === 'clockmaker' &&
        occurrence.engineEvent.previousRoleId !== 'clockmaker',
      handle: ({ state, player: currentPlayer }) => {
        return createClockmakerResult(
          state,
          currentPlayer.id,
          'You just became the Clockmaker. This is the shortest seated distance between any Demon and any Minion.',
        )
      },
    },
  ],
}
