import { getPlayer, setPlayerNote } from '../../state'
import type { EngineRoleContext, EngineRoleDefinition } from '../types'
import { isRoleActive } from '../runtime'

const MASTER_NOTE_KEY = 'butlerMaster'

type Master = { playerId: string; nightSequence: number }

/** Whoever the Butler has to vote with today, if anyone. */
function getMasterId({ state, player }: EngineRoleContext): string | null {
  const master = player.notes?.[MASTER_NOTE_KEY] as Master | undefined
  return master?.nightSequence === state.nightSequence &&
    isRoleActive(state, player.id)
    ? master.playerId
    : null
}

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
  getReminders: (ctx) => {
    const masterId = getMasterId(ctx)
    return masterId
      ? [{ playerId: ctx.player.id, type: 'butler_master', data: { masterId } }]
      : []
  },
  countsVote: (ctx, { votes, ghostVotes }) => {
    const masterId = getMasterId(ctx)
    return !masterId || [...votes, ...ghostVotes].includes(masterId)
  },
}
