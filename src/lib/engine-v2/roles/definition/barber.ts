import { createInformationIntent, createRoleSwapIntent } from '../../intents'
import { isDemonRoleId } from '../../roleMetadata'
import { clearPlayerNote, getPlayer, setPlayerNote } from '../../state'
import type { EnginePlayer } from '../../types'
import type { EngineRoleDefinition } from '../types'

const SWAP_PENDING_KEY = 'barberSwapPending'

export const barberRole: EngineRoleDefinition = {
  id: 'barber',
  roleTeam: 'outsider',
  abilityUsage: [
    {
      abilityId: 'swap',
      actionKind: 'swap',
      cadence: 'once_per_night',
      consumeWhen: 'on_attempt',
      allowedWhile: 'dead_only',
      // Only whether the Barber was sober when they died matters.
      allowWhenMalfunctioning: true,
    },
  ],
  shouldQueueNightAction: ({ player }) =>
    player.notes?.[SWAP_PENDING_KEY] === true,
  getRoleTriggers: ({ player }) => [
    {
      id: `${player.id}:barber-on-death`,
      event: 'onPlayerDied',
      scope: { subject: 'self' },
      malfunctionPolicy: 'fail_closed',
      handle: ({ state }) =>
        setPlayerNote(state, player.id, SWAP_PENDING_KEY, true),
    },
    {
      id: `${player.id}:barber-too-late`,
      event: 'onPhaseStarted',
      scope: { subject: 'phase', phases: ['dawn', 'day'] },
      handle: ({ state }) =>
        clearPlayerNote(state, player.id, SWAP_PENDING_KEY),
    },
  ],
  /** Without two players, the Demon chose not to swap. */
  performAbility: ({ state, player }, action) => {
    if (action.kind !== 'swap' || player.notes?.[SWAP_PENDING_KEY] !== true) {
      return state
    }

    const baseState = clearPlayerNote(state, player.id, SWAP_PENDING_KEY)
    const first = getPlayer(state, String(action.firstPlayerId))
    const second = getPlayer(state, String(action.secondPlayerId))
    const demonIsAlive = state.players.some(
      ({ roleId, life }) =>
        isDemonRoleId(roleId) && life.projection.trueState === 'alive',
    )
    if (!first || !second || first.id === second.id || !demonIsAlive) {
      return baseState
    }

    const tell = (told: EnginePlayer, roleId: string) =>
      createInformationIntent({
        audience: 'player',
        playerId: told.id,
        title: 'Your role has changed',
        summary: 'You are now a different character, but on the same side.',
        fragments: [
          { kind: 'text', text: 'You are now ' },
          { kind: 'role', roleId },
          { kind: 'text', text: '. Your alignment is still ' },
          { kind: 'alignment', alignment: told.alignment },
          { kind: 'text', text: '.' },
        ],
        sourcePlayerId: player.id,
        sourceRoleId: player.roleId,
      })

    return {
      baseState,
      intents: [
        createRoleSwapIntent({
          firstPlayerId: first.id,
          secondPlayerId: second.id,
          reason: 'The Demon swapped these players after the Barber died.',
        }),
        tell(first, second.roleId),
        tell(second, first.roleId),
      ],
    }
  },
}
