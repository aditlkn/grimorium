import { resolveSpecialExecution } from '../../day'
import { createBooleanSelectionChoiceIntent } from '../../intents'
import { mayRegisterAsTeam } from '../../registration'
import { getResolvedRoleTeam } from '../../roleHelpers'
import { getPlayer, setPlayerNote } from '../../state'
import type { EngineRoleDefinition } from '../types'

const VIRGIN_SPENT_NOTE_KEY = 'virginSpent'

function isVirginSpent(value: unknown): boolean {
  return value === true
}

export const virginRole: EngineRoleDefinition = {
  id: 'virgin',
  roleTeam: 'townsfolk',
  getReminders: ({ player }) =>
    isVirginSpent(player.notes?.[VIRGIN_SPENT_NOTE_KEY])
      ? []
      : [{ playerId: player.id, type: 'pure' }],
  getRoleTriggers: () => [
    {
      id: 'virgin:on-nomination',
      event: 'onNominationStarted',
      scope: {
        subject: 'any',
      },
      malfunctionPolicy: 'fail_closed',
      allowedWhile: 'alive_only',
      when: ({ player }, occurrence) => {
        if (!occurrence.triggerEvent?.data) {
          return false
        }

        return (
          occurrence.triggerEvent.data.nomineeId === player.id &&
          !isVirginSpent(player.notes?.[VIRGIN_SPENT_NOTE_KEY])
        )
      },
      handleMalfunction: ({ state, player }) =>
        setPlayerNote(state, player.id, VIRGIN_SPENT_NOTE_KEY, true),
      handle: ({ state, player }, occurrence) => {
        const nominationId =
          typeof occurrence.triggerEvent?.data?.nominationId === 'string'
            ? occurrence.triggerEvent.data.nominationId
            : null

        const nominatorId =
          occurrence.subject.kind === 'player' ? occurrence.subject.playerId : null
        const nominator = nominatorId ? getPlayer(state, nominatorId) : null
        if (!nominator) {
          return setPlayerNote(state, player.id, VIRGIN_SPENT_NOTE_KEY, true)
        }

        let nextState = setPlayerNote(state, player.id, VIRGIN_SPENT_NOTE_KEY, true)
        const execution = {
          executedPlayerId: nominator.id,
          nominationId,
          sourcePlayerId: player.id,
          reason: 'Virgin triggered: a Townsfolk nominated the Virgin.',
        }
        if (getResolvedRoleTeam(nominator.roleId) === 'townsfolk') {
          return resolveSpecialExecution(nextState, execution)
        }
        if (!mayRegisterAsTeam(state, nominator, 'townsfolk')) {
          return nextState
        }

        return {
          baseState: nextState,
          intents: [
            createBooleanSelectionChoiceIntent({
              id: `virgin:${player.id}:${nominator.id}:registers`,
              resolutionMode: 'choice_required',
              title: 'Does the Virgin’s ability work?',
              message: `${nominator.name} nominated the Virgin and may register as a Townsfolk. If they do, they are executed now.`,
              sourcePlayerId: player.id,
              sourceRoleId: player.roleId,
              candidatePlayerIds: ['true', 'false'],
              candidateLabels: {
                true: `Execute ${nominator.name}`,
                false: 'Nothing happens',
              },
              onResolve: [{ kind: 'resolve_special_execution', ...execution }],
            }),
          ],
        }
      },
    },
  ],
}
