import {
  applyRoleAbility,
  deliverInformation,
  getEngineNightQueue,
  isPlayerMalfunctioning,
  proposeWinner,
  setEnginePhase,
  startDay as startEngineDay,
  type EngineRoleAction,
  type EngineState,
  type StorytellerChoice,
} from '../engine-v2'
import {
  addHistoryEntry,
  findLastEventIndex,
  getNightSystemStatus,
  skipNightAction,
  startDay,
  startNight,
  type NightRoleStatus,
  type NightSystemStepId,
} from '../game'
import { getShownMarkers } from '../effects/definition/shown-player'
import { getScriptForGame } from '../scripts'
import type { Game } from '../types'
import { applyAnswers, getInfoChoice } from './choices'
import { isRoleChange, readPacket, type Shown } from './packets'
import { getNightPick, type NightPick } from './picks'
import { recordTurn } from './records'
import { attachEngine, commit, getEngine, type NewEntry } from './store'

type Turn = { playerId: string; roleId: string }

const getKey = ({ playerId, roleId }: Turn) => `${playerId}:${roleId}`

function getPacket(state: EngineState, { playerId, roleId }: Turn) {
  return state.pendingInformation.find(
    (packet) =>
      packet.playerId === playerId &&
      packet.sourceRoleId === roleId &&
      !isRoleChange(packet),
  )
}

/** Everyone to wake tonight, in order, with whoever is done first. */
export function getNightTurns(game: Game): NightRoleStatus[] {
  const { state } = getEngine(game)
  const script = getScriptForGame(game)
  const nameOf = (playerId: string) =>
    state.players.find(({ id }) => id === playerId)?.name ?? ''

  const acted = new Map<string, NightRoleStatus>()
  const nightStart = findLastEventIndex(game, 'night_started')
  for (const { type, data } of game.history.slice(nightStart + 1)) {
    if (type !== 'night_action' && type !== 'night_skipped') continue
    if (data.systemStepId) continue

    const turn = {
      playerId: data.playerId as string,
      roleId: data.roleId as string,
    }
    acted.set(getKey(turn), {
      ...turn,
      playerName: nameOf(turn.playerId),
      status: type === 'night_action' ? 'done' : 'skipped',
      malfunctioning: data.malfunctioned === true,
      falseInfoMode: data.malfunctioned === true ? 'malfunction' : null,
    })
  }

  const waiting = (script ? getEngineNightQueue(state, script) : [])
    .filter(
      (entry) =>
        !acted.has(getKey(entry)) &&
        (getPacket(state, entry) ||
          getInfoChoice(state, entry.playerId, entry.roleId) ||
          entry.availableActionKinds.some(getNightPick)),
    )
    .map<NightRoleStatus>(({ playerId, playerName, roleId }) => {
      const malfunctioning = isPlayerMalfunctioning(state, playerId)
      return {
        playerId,
        playerName,
        roleId,
        status: 'pending',
        malfunctioning,
        falseInfoMode: malfunctioning ? 'malfunction' : null,
      }
    })

  return [...getNightSystemStatus(game), ...acted.values(), ...waiting]
}

/** What comes next in a player's turn. */
export type TurnStep =
  | { type: 'choice'; choice: StorytellerChoice }
  | { type: 'pick'; pick: NightPick }
  | { type: 'show'; shown: Shown }

/** A turn is played on a copy of the engine, and saved when it's finished. */
export function openTurn(game: Game, turn: Turn): EngineState {
  const { state, answers } = getEngine(game)
  return applyAnswers(state, answers, turn.playerId, turn.roleId)
}

export function getTurnStep(
  game: Game,
  state: EngineState,
  turn: Turn,
): TurnStep | null {
  const choice = getInfoChoice(state, turn.playerId, turn.roleId)
  if (choice) return { type: 'choice', choice }

  const script = getScriptForGame(game)
  const entry = (script ? getEngineNightQueue(state, script) : []).find(
    (candidate) => getKey(candidate) === getKey(turn),
  )
  for (const kind of entry?.availableActionKinds ?? []) {
    const pick = getNightPick(kind)
    if (pick) return { type: 'pick', pick }
  }

  const packet = getPacket(state, turn)
  return packet
    ? {
        type: 'show',
        shown: readPacket(
          packet,
          state.players.map(({ id }) => id),
        ),
      }
    : null
}

export function pickPlayers(
  state: EngineState,
  { playerId }: Turn,
  pick: NightPick,
  targetIds: string[],
): EngineState {
  const action: EngineRoleAction =
    pick.count === 2
      ? {
          kind: pick.actionKind,
          firstPlayerId: targetIds[0],
          secondPlayerId: targetIds[1],
        }
      : { kind: pick.actionKind, targetPlayerId: targetIds[0] }
  return applyRoleAbility(state, playerId, action)
}

/** Saves a player's turn, along with what they chose and were shown. */
export function finishTurn(
  game: Game,
  state: EngineState,
  turn: Turn,
  details: { targetIds: string[]; shown: Shown | null },
): Game {
  const before = getEngine(game).state
  const packet = getPacket(state, turn)
  const entry = recordTurn({
    ...turn,
    ...details,
    malfunctioned: isPlayerMalfunctioning(before, turn.playerId),
    truthId: packet?.fragments.flatMap((part) =>
      part.kind === 'player' ? [part.playerId] : [],
    )[0],
  })

  return commit(
    game,
    packet ? deliverInformation(state, packet.id) : state,
    [entry],
    { addEffects: getShownMarkers({ entries: [entry] }) },
  )
}

/** The player has now been shown their new character. */
export function finishRoleReveal(game: Game, playerId: string): Game {
  const { state } = getEngine(game)
  const told = state.pendingInformation.filter(
    (packet) => packet.playerId === playerId && isRoleChange(packet),
  )
  return commit(
    game,
    told.reduce((next, { id }) => deliverInformation(next, id), state),
    [{ type: 'role_change_revealed', message: [], data: { playerId } }],
  )
}

export function skipTurn(
  game: Game,
  roleId: string,
  playerId: string,
  systemStepId?: NightSystemStepId,
): Game {
  return attachEngine(
    skipNightAction(game, roleId, playerId, systemStepId),
    getEngine(game).state,
  )
}

/** Keeps entries that don't involve the engine, such as the Demon's bluffs. */
export function recordSystemStep(
  game: Game,
  next: Game,
  entries: NewEntry[] = [],
): Game {
  const recorded = entries.reduce(
    (latest, entry) => addHistoryEntry(latest, entry),
    next,
  )
  return attachEngine(recorded, getEngine(game).state)
}

/** Dawn: what nobody was told tonight is lost. */
export function endNight(game: Game): Game {
  const { state } = getEngine(game)
  const day = startEngineDay(
    setEnginePhase(
      setEnginePhase(
        { ...state, pendingInformation: [], pendingStorytellerChoices: [] },
        'dawn',
      ),
      'day',
    ),
  )
  // Asked again each morning, in case playing on was a mistake.
  return attachEngine(startDay(game), proposeWinner(day), { isDayOver: false })
}

export function beginNight(game: Game): Game {
  return attachEngine(
    startNight(game),
    setEnginePhase(getEngine(game).state, 'other_night'),
    { isDayOver: false },
  )
}
