import type { Shown } from './packets'
import type { NewEntry } from './store'

type FinishedTurn = {
  playerId: string
  roleId: string
  targetIds: string[]
  shown: Shown | null
  malfunctioned: boolean
  /** Of two players shown, the one who is that character. */
  truthId?: string
}

type Params = Record<string, string | number>

/**
 * What the history says about a turn: the character's own translation, and the
 * data that `NightActionReplayScreen` shows again.
 */
export function recordTurn(turn: FinishedTurn): NewEntry {
  const { key, params, data } = describeTurn(turn)
  return {
    type: 'night_action',
    message: [
      {
        type: 'i18n',
        key: `roles.${turn.roleId}.history.${key}`,
        params: { player: turn.playerId, ...params },
      },
    ],
    data: {
      roleId: turn.roleId,
      playerId: turn.playerId,
      ...data,
      ...(turn.malfunctioned ? { malfunctioned: true } : {}),
    },
  }
}

function describeTurn({
  roleId,
  playerId,
  targetIds,
  shown,
  truthId,
}: FinishedTurn): {
  key: string
  params?: Params
  data: Record<string, unknown>
} {
  const [targetId] = targetIds

  switch (roleId) {
    case 'poisoner':
      return {
        key: 'poisonedPlayer',
        params: { target: targetId },
        data: { action: 'poison', targetId },
      }
    case 'monk':
      return {
        key: 'protectedPlayer',
        params: { target: targetId },
        data: { action: 'protect', targetId },
      }
    case 'butler':
      return {
        key: 'choseMaster',
        params: { target: targetId },
        data: { action: 'choose_master', masterId: targetId },
      }
    case 'imp':
      return targetId === playerId
        ? { key: 'selfKilled', data: { action: 'self_kill', targetId } }
        : {
            key: 'choseToKill',
            params: { target: targetId },
            data: { action: 'kill', targetId },
          }
    case 'spy':
      return { key: 'viewedGrimoire', data: { action: 'view_grimoire' } }
  }

  switch (shown?.kind) {
    case 'number':
      return roleId === 'chef'
        ? {
            key: 'sawEvilPairs',
            params: { count: String(shown.value) },
            data: { action: 'count_evil_pairs', evilPairs: shown.value },
          }
        : {
            key: 'sawEvilNeighbors',
            params: { count: String(shown.value) },
            data: {
              action: 'count_evil_neighbors',
              evilNeighbors: shown.value,
            },
          }
    case 'yes_no': {
      const [player1, player2] = shown.playerIds
      return {
        key: shown.value ? 'sawDemon' : 'sawNoDemon',
        params: { player1, player2 },
        data: {
          action: 'check',
          checkedPlayers: shown.playerIds,
          result: shown.value ? 'yes' : 'no',
        },
      }
    }
    case 'role':
      return roleId === 'undertaker'
        ? {
            key: 'sawExecutedRole',
            params: { role: shown.roleId },
            data: {
              action: 'saw_executed',
              executedPlayerId: shown.playerId,
              executedRoleId: shown.roleId,
            },
          }
        : {
            key: 'sawRole',
            params: { target: shown.playerId, role: shown.roleId },
            data: {
              action: 'saw_role',
              targetId: shown.playerId,
              shownRoleId: shown.roleId,
            },
          }
    case 'role_among_two': {
      const [player1, player2] = shown.playerIds
      return {
        key: DISCOVERED[roleId].found,
        params: { player1, player2, role: shown.roleId },
        data: {
          action: 'see_target',
          shownPlayers: shown.playerIds,
          shownRoleId: shown.roleId,
          targetId: truthId,
        },
      }
    }
    default:
      return {
        key: DISCOVERED[roleId].nobody,
        data: { action: 'no_target' },
      }
  }
}

const DISCOVERED: Record<string, { found: string; nobody: string }> = {
  washerwoman: { found: 'discoveredTownsfolk', nobody: 'noTownsfolk' },
  librarian: { found: 'discoveredOutsider', nobody: 'noOutsiders' },
  investigator: { found: 'discoveredMinion', nobody: 'noMinions' },
}
