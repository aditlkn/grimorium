import { createRoleSelectionChoiceIntent } from './intents'
import { getResolvedRoleTeam, getScriptRoleIds } from './roleHelpers'
import { getEngineRoleDefinition } from './roles/registry'
import { isPlayerMalfunctioning } from './roles/runtime'
import type { EngineRoleContext, EngineRoleResult } from './roles/types'
import { getPlayer, type EngineState } from './state'
import type {
  EngineIntent,
  EnginePlayer,
  InformationPacket,
  StorytellerChoice,
} from './types'

/** Everything a player may register as, starting with the truth. */
export function getRegistrations(
  state: EngineState,
  player: EnginePlayer,
): Pick<EnginePlayer, 'roleId' | 'alignment' | 'trueRoleId'>[] {
  const truth = { roleId: player.roleId, alignment: player.alignment }
  const registersAs = getEngineRoleDefinition(player.roleId)?.registersAs
  if (!registersAs || isPlayerMalfunctioning(state, player.id)) return [truth]

  const teams: string[] = registersAs.roleTeams
  return [
    truth,
    ...getScriptRoleIds(state)
      .filter((roleId) => teams.includes(getResolvedRoleTeam(roleId) ?? ''))
      .map((roleId) => ({
        roleId,
        alignment: registersAs.alignment,
        trueRoleId: player.roleId,
      })),
  ]
}

/** For an ability that depends on one player being on a certain team. */
export function mayRegisterAsTeam(
  state: EngineState,
  player: EnginePlayer,
  roleTeam: string,
): boolean {
  return getRegistrations(state, player).some(
    ({ roleId }) => getResolvedRoleTeam(roleId) === roleTeam,
  )
}

export function findPlayerRegisteringAs(
  state: EngineState,
  roleId: string,
): EnginePlayer | null {
  return (
    state.players.find((player) =>
      getRegistrations(state, player).some(
        (registration) => registration.roleId === roleId,
      ),
    ) ?? null
  )
}

/** The game as the learner could see it, for each way others may register. */
function getPossibleViews(
  state: EngineState,
  learnerId: string,
): EngineState[] {
  return state.players.reduce<EngineState[]>(
    (views, player) => {
      if (player.id === learnerId) return views

      const [, ...others] = getRegistrations(state, player)
      return others.length === 0
        ? views
        : views.flatMap((view) => [
            view,
            ...others.map((registration) => ({
              ...view,
              players: view.players.map((other) =>
                other.id === player.id ? { ...other, ...registration } : other,
              ),
            })),
          ])
    },
    [state],
  )
}

/**
 * When a Townsfolk learns something that depends on how another player
 * registers, asks the Storyteller which answer to give.
 */
export function applyRegistrations(
  learner: EngineRoleContext,
  result: EngineRoleResult,
  learnAgain: (ctx: EngineRoleContext) => EngineRoleResult,
): EngineRoleResult {
  const { state, player } = learner
  if (
    (!asPacket(result) && !asRoleSignal(result)) ||
    getResolvedRoleTeam(player.roleId) !== 'townsfolk' ||
    isPlayerMalfunctioning(state, player.id)
  ) {
    return result
  }

  const [, ...views] = getPossibleViews(state, player.id)
  const results = [
    result,
    ...views.map((view) =>
      learnAgain({
        state: view,
        player: {
          ...(getPlayer(view, player.id) ?? player),
          roleId: player.roleId,
        },
      }),
    ),
  ]

  const signals = results.flatMap((other) => asRoleSignal(other) ?? [])
  if (signals.length > 0) return mergeRoleSignals(signals)

  const packets = new Map(
    results
      .flatMap((other) => asPacket(other) ?? [])
      .map((packet) => [JSON.stringify(packet.fragments), packet]),
  )
  return packets.size > 1
    ? askWhichPacket(learner, [...packets.values()])
    : result
}

function asIntent(result: EngineRoleResult): EngineIntent | null {
  const single =
    Array.isArray(result) && result.length === 1 ? result[0] : result
  return 'kind' in single && 'id' in single ? single : null
}

function asPacket(result: EngineRoleResult): InformationPacket | null {
  const intent = asIntent(result)
  return intent?.kind === 'information' ? intent.packet : null
}

/** The Storyteller's choice of a character for the Investigator and others. */
function asRoleSignal(result: EngineRoleResult): StorytellerChoice | null {
  const intent = asIntent(result)
  return intent?.kind === 'storyteller_choice' &&
    intent.choice.onResolve?.some(
      ({ kind }) => kind === 'queue_role_signal_decoy_choice',
    )
    ? intent.choice
    : null
}

function mergeRoleSignals(choices: StorytellerChoice[]): EngineIntent {
  return createRoleSelectionChoiceIntent({
    ...choices[0],
    candidatePlayerIds: [
      ...new Set(choices.flatMap((choice) => choice.candidatePlayerIds)),
    ],
    candidateLabels: Object.assign(
      {},
      ...choices.map((choice) => choice.candidateLabels),
    ),
  })
}

function askWhichPacket(
  { state, player }: EngineRoleContext,
  packets: InformationPacket[],
): EngineIntent {
  const id = `${player.roleId}:${player.id}:registers`
  const options = packets.map((packet, index) => ({
    ...packet,
    id: `${id}:${index}`,
  }))

  return createRoleSelectionChoiceIntent({
    id,
    resolutionMode: 'choice_required',
    title: `Choose what ${player.name} learns`,
    message:
      'This depends on how another player registers. The first answer is the truth.',
    sourcePlayerId: player.id,
    sourceRoleId: player.roleId,
    candidatePlayerIds: options.map((packet) => packet.id),
    candidateLabels: Object.fromEntries(
      options.map((packet) => [packet.id, describePacket(state, packet)]),
    ),
    onResolve: [
      {
        kind: 'queue_selected_information',
        packets: Object.fromEntries(
          options.map((packet) => [packet.id, packet]),
        ),
      },
    ],
  })
}

function describePacket(
  state: EngineState,
  { fragments }: InformationPacket,
): string {
  return fragments
    .map((part) => {
      switch (part.kind) {
        case 'text':
          return part.text
        case 'role':
          return part.roleId
        case 'alignment':
          return part.alignment
        case 'player':
          return getPlayer(state, part.playerId)?.name ?? part.playerId
        case 'number':
          return String(part.value)
        case 'boolean':
          return part.value ? 'Yes' : 'No'
      }
    })
    .join('')
}
