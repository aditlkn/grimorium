import { createInformationIntent, createRoleChangeIntent } from '../../intents'
import { isDemonRoleId } from '../../roleMetadata'
import { countsAsAliveForWin, type EngineState } from '../../state'
import type { EngineRoleDefinition } from '../types'
import { isRoleActive } from '../runtime'

const ALIVE_NEEDED = 5

function countAlive({ players }: EngineState): number {
  return players.filter(countsAsAliveForWin).length
}

export const scarletWomanRole: EngineRoleDefinition = {
  id: 'scarlet_woman',
  roleTeam: 'minion',
  becomesNextDemon: ({ state, player }) =>
    isRoleActive(state, player.id) && countAlive(state) >= ALIVE_NEEDED,
  getRoleTriggers: () => [
    {
      id: 'scarlet_woman:demon-died',
      event: 'onPlayerDied',
      scope: { subject: 'any' },
      when: ({ state, player }, { subject }) =>
        subject.kind === 'player' &&
        isDemonRoleId(subject.roleId ?? '') &&
        isRoleActive(state, player.id) &&
        // The Demon was alive too, but has died by now.
        countAlive(state) + 1 >= ALIVE_NEEDED &&
        !state.players.some(
          (other) => countsAsAliveForWin(other) && isDemonRoleId(other.roleId),
        ),
      handle: ({ state, player }, { subject }) => {
        if (subject.kind !== 'player' || !subject.roleId) return state

        return [
          createRoleChangeIntent({
            playerId: player.id,
            newRoleId: subject.roleId,
            reason: 'The Demon died with five or more players alive.',
          }),
          createInformationIntent({
            audience: 'player',
            playerId: player.id,
            title: 'Your role has changed',
            summary: 'You are now the Demon.',
            fragments: [
              { kind: 'text', text: 'You are now ' },
              { kind: 'role', roleId: subject.roleId },
              { kind: 'text', text: '.' },
            ],
            sourcePlayerId: player.id,
            sourceRoleId: player.roleId,
          }),
        ]
      },
    },
  ],
}
