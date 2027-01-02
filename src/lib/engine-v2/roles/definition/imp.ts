import {
  createInformationIntent,
  createLethalIntent,
  createRoleChangeIntent,
} from '../../intents'
import { resolveLethalIntent } from '../../resolution'
import { getResolvedRoleTeam } from '../../roleMetadata'
import { getPlayer, isPlayerTrulyAlive, type EngineState } from '../../state'
import { createPlayerSelectionPromptIntent } from '../../storyteller'
import type { EngineIntent, EnginePlayer } from '../../types'
import { getEngineRoleDefinition } from '../registry'
import type { EngineRoleDefinition } from '../types'

/** Living Minions who can take over, or only the one who has to. */
function getPossibleHeirs(state: EngineState): EnginePlayer[] {
  const minions = state.players.filter(
    (player) =>
      isPlayerTrulyAlive(player) &&
      getResolvedRoleTeam(player.roleId) === 'minion',
  )
  const required = minions.filter((player) =>
    getEngineRoleDefinition(player.roleId)?.becomesNextDemon?.({
      state,
      player,
    }),
  )
  return required.length > 0 ? required : minions
}

function createKill(
  state: EngineState,
  imp: EnginePlayer,
  targetPlayerId: string,
): Extract<EngineIntent, { kind: 'lethal' }> {
  const intent = createLethalIntent({
    kind: 'attack',
    sourcePlayerId: imp.id,
    targetPlayerId,
    cause: 'demon_attack',
    phase: state.phase,
    reason: 'Imp attack',
  })
  return { id: intent.id, kind: 'lethal', intent }
}

/** The new Imp comes first, so that the game always has a Demon. */
function passOn(
  state: EngineState,
  imp: EnginePlayer,
  heir: EnginePlayer,
): EngineIntent[] {
  return [
    createRoleChangeIntent({
      playerId: heir.id,
      newRoleId: imp.roleId,
      reason: 'The Imp chose themself.',
    }),
    createKill(state, imp, imp.id),
    createInformationIntent({
      audience: 'player',
      playerId: heir.id,
      title: 'Your role has changed',
      summary: 'You are now the Demon.',
      fragments: [
        { kind: 'text', text: 'You are now ' },
        { kind: 'role', roleId: imp.roleId },
        { kind: 'text', text: '.' },
      ],
      sourcePlayerId: imp.id,
      sourceRoleId: imp.roleId,
    }),
  ]
}

export const impRole: EngineRoleDefinition = {
  id: 'imp',
  roleTeam: 'demon',
  abilityUsage: [
    {
      abilityId: 'kill',
      actionKind: 'kill',
      cadence: 'once_per_night',
      consumeWhen: 'on_attempt',
      allowedWhile: 'alive_only',
      malfunctionPolicy: 'fail_closed',
    },
  ],
  performAbility: ({ state, player }, action) => {
    const target =
      typeof action.targetPlayerId === 'string'
        ? getPlayer(state, action.targetPlayerId)
        : undefined
    if (!target) return state

    if (action.kind === 'pass_on') return passOn(state, player, target)
    if (action.kind !== 'kill') return state

    const kill = createKill(state, player, target.id)
    const diesByChoice =
      target.id === player.id &&
      resolveLethalIntent(state, kill.intent).outcome.kind === 'dead'
    const heirs = diesByChoice ? getPossibleHeirs(state) : []

    if (heirs.length === 0) return kill
    if (heirs.length === 1) return passOn(state, player, heirs[0])

    return createPlayerSelectionPromptIntent({
      id: `imp:${player.id}:pass-on:${state.events.length}`,
      resolutionMode: 'choice_required',
      title: 'Choose the new Imp',
      message: `${player.name} chose themself. Choose the Minion who becomes the Imp.`,
      sourcePlayerId: player.id,
      sourceRoleId: player.roleId,
      candidatePlayerIds: heirs.map(({ id }) => id),
      candidateLabels: Object.fromEntries(
        heirs.map(({ id, name }) => [id, name]),
      ),
      onResolve: [
        { kind: 'use_ability', playerId: player.id, actionKind: 'pass_on' },
      ],
    })
  },
}
