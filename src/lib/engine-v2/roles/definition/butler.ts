import { getPlayer, setPlayerNote } from '../../state'
import type { EngineRoleDefinition } from '../types'
import { isRoleActive } from '../runtime'

const MASTER_NOTE_KEY = 'butlerMaster'

type Master = { playerId: string; nightSequence: number }

export const butlerRole: EngineRoleDefinition = {
  id: 'butler',
  roleTeam: 'outsider',
  abilityUsage: [
    {
      abilityId: 'choose_master',
      actionKind: 'choose_master',
      cadence: 'once_per_night',
      consumeWhen: 'on_attempt',
      allowedWhile: 'alive_only',
      malfunctionPolicy: 'fail_closed',
    },
  ],
  performAbility: ({ state, player }, action) => {
    if (
      action.kind !== 'choose_master' ||
      typeof action.targetPlayerId !== 'string' ||
      action.targetPlayerId === player.id ||
      !getPlayer(state, action.targetPlayerId)
    ) {
      return state
    }

    return setPlayerNote(state, player.id, MASTER_NOTE_KEY, {
      playerId: action.targetPlayerId,
      nightSequence: state.nightSequence,
    } satisfies Master)
  },
  countsVote: ({ state, player }, { votes, ghostVotes }) => {
    const master = player.notes?.[MASTER_NOTE_KEY] as Master | undefined
    const isBound =
      master?.nightSequence === state.nightSequence &&
      isRoleActive(state, player.id)

    return !isBound || [...votes, ...ghostVotes].includes(master.playerId)
  },
}
