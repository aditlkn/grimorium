import { getEffectiveStatusEffects } from '../../derived'
import { createInformationIntent } from '../../intents'
import { isPlayerTrulyAlive, type EngineState } from '../../state'
import { createAutomaticOutcomeNoticeIntent } from '../../storyteller'
import type { EnginePlayer, InformationFragment } from '../../types'
import type { EngineRoleDefinition } from '../types'
import { isPlayerMalfunctioning } from '../runtime'

function describePlayer(
  state: EngineState,
  player: EnginePlayer,
): InformationFragment[] {
  const reminders = new Set([
    ...(isPlayerTrulyAlive(player) ? [] : ['dead']),
    ...getEffectiveStatusEffects(state)
      .filter(({ targetPlayerId }) => targetPlayerId === player.id)
      .map(({ type }) => type),
  ])

  return [
    { kind: 'player', playerId: player.id },
    { kind: 'text', text: ' is ' },
    { kind: 'role', roleId: player.roleId },
    {
      kind: 'text',
      text: reminders.size > 0 ? ` (${[...reminders].join(', ')}). ` : '. ',
    },
  ]
}

export const spyRole: EngineRoleDefinition = {
  id: 'spy',
  roleTeam: 'minion',
  registersAs: { roleTeams: ['townsfolk', 'outsider'], alignment: 'good' },
  abilityUsage: [
    {
      abilityId: 'view_grimoire',
      actionKind: 'view_grimoire',
      cadence: 'once_per_night',
      consumeWhen: 'on_attempt',
      allowedWhile: 'alive_only',
      malfunctionPolicy: 'storyteller_arbitrary_info',
    },
  ],
  performAbility: ({ state, player }, action) => {
    if (action.kind !== 'view_grimoire') return state

    if (isPlayerMalfunctioning(state, player.id)) {
      return createAutomaticOutcomeNoticeIntent({
        id: `spy:${player.id}:malfunction:${state.events.length}`,
        title: 'The Spy’s ability isn’t working',
        message: `${player.name} is poisoned or drunk. Show them any Grimoire you like, which can be false.`,
        playerIds: [player.id],
        sourcePlayerId: player.id,
        sourceRoleId: player.roleId,
      })
    }

    return createInformationIntent({
      audience: 'player',
      playerId: player.id,
      title: 'Grimoire',
      summary: 'This is everyone’s true character.',
      fragments: state.players.flatMap((other) => describePlayer(state, other)),
      sourcePlayerId: player.id,
      sourceRoleId: player.roleId,
    })
  },
}
