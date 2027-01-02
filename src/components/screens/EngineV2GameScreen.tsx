import { useCallback, useMemo, useState, type FC } from 'react'
import { useGameRoom } from '../../hooks/useGameRoom'
import { useWakeLock } from '../../hooks/useWakeLock'
import {
  EDITABLE_EFFECTS,
  addEffectByHand,
  canChangeSetup,
  chooseDrunk,
  decide,
  endDay,
  endNight,
  finishRoleReveal,
  getEngine,
  getNightTurns,
  getOpenNomination,
  getPreparations,
  getTurnStep,
  getUrgentChoice,
  nominatePlayer,
  openTurn,
  recordSystemStep,
  recordVotes,
  removeEffectByHand,
  reseat,
  settle,
  shoot,
  skipTurn,
  withdrawNomination,
  type Preparation,
} from '../../lib/engine-v2-game'
import {
  getDrunkPlayer,
  hasBeenTold,
  hasNightBegun,
  needsDrunkAssigned,
} from '../../lib/firstNightSetup'
import {
  getBlockStatus,
  getLastNightDeaths,
  getNominatorsToday,
  getNomineesToday,
  getPreparedNightActionData,
  getPubliclyDead,
  getVotesToBeat,
  hasVirginExecutionToday,
  recordPreparedNightAction,
  type NightSystemStepId,
} from '../../lib/game'
import { getRoleName, interpolate, useI18n } from '../../lib/i18n'
import type { Language, Translations } from '../../lib/i18n/types'
import {
  getCurrentAlignment,
  getCurrentRoleTeam,
  getRoleTeamId,
} from '../../lib/identity'
import { getAvailableDayActions } from '../../lib/pipeline'
import { getRole } from '../../lib/roles'
import type { NightActionProps, RoleId } from '../../lib/roles/types'
import { getScriptForGame } from '../../lib/scripts'
import { saveGame } from '../../lib/storage'
import { getCurrentState, getPlayer, isAlive } from '../../lib/types'
import type { Game, PlayerState } from '../../lib/types'
import { Icon } from '../atoms'
import { PlayerFacingContext } from '../context/PlayerFacingContext'
import { PreparationScreen } from '../engine-v2/PreparationScreen'
import { ShownScreen } from '../engine-v2/ShownScreen'
import { StorytellerChoiceScreen } from '../engine-v2/StorytellerChoiceScreen'
import { TurnScreen } from '../engine-v2/TurnScreen'
import { AssignDrunkSheet } from '../items/AssignDrunkSheet'
import { GrimoireModal, type GrimoireIntent } from '../items/GrimoireModal'
import { RoleCard } from '../items/RoleCard'
import { StorytellerFabMenu } from '../items/StorytellerFabMenu'
import { CardLink, TeamBackground } from '../items/TeamBackground'
import { RoomSheet } from '../room/RoomSheet'
import { DawnScreen } from './DawnScreen'
import { DayPhase } from './DayPhase'
import { DeathRevealScreen, type DeathRevealEntry } from './DeathRevealScreen'
import { GameOver } from './GameOver'
import { HistoryView } from './HistoryView'
import { NightActionReplayScreen } from './NightActionReplayScreen'
import { NightDashboard } from './NightDashboard'
import {
  NightPrepScreen,
  type NightPrepItem,
  type NightPrepSummaryItem,
} from './NightPrepScreen'
import { NightSystemActionScreen } from './NightSystemActionScreen'
import { NominationScreen } from './NominationScreen'
import { RolesLibrary } from './RolesLibrary'
import { SlayerActionScreen } from './SlayerActionScreen'
import { StorytellerAlignmentRevealFlow } from './StorytellerAlignmentRevealFlow'
import { StorytellerNotesView } from './StorytellerNotesView'
import { VotingPhase } from './VotingPhase'

type Props = {
  initialGame: Game
  onMainMenu: () => void
}

type NightTurn = {
  playerId: string
  roleId: string
  systemStepId?: NightSystemStepId
}

/** Players' phones go by some of these names: see `getStage` in `hostGame`. */
type Screen =
  | { type: 'night_prep' }
  | { type: 'night_prep_action'; playerId: string; roleId: string }
  | { type: 'night_dashboard' }
  | ({ type: 'night_action' } & NightTurn)
  | ({ type: 'night_action_replay' } & NightTurn)
  | { type: 'role_reveal'; playerId: string }
  | { type: 'storyteller_choice' }
  | { type: 'dawn'; deaths: string[]; round: number }
  | { type: 'death_reveal'; deaths: DeathRevealEntry[]; next: Screen }
  | { type: 'day' }
  | { type: 'day_action'; playerId: string }
  | { type: 'nomination' }
  | { type: 'voting'; nomineeId: string; nominatorId: string }
  | { type: 'game_over' }
  | { type: 'grimoire_role_card'; playerId: string; returnTo: Screen }

/** Where a game is, from nothing but the game, so reloading changes nothing. */
function getScreen(game: Game): Screen {
  const { phase, round } = getCurrentState(game)
  if (phase === 'ended') return { type: 'game_over' }
  if (getUrgentChoice(getEngine(game).state)) {
    return { type: 'storyteller_choice' }
  }
  if (phase === 'night') {
    return round === 1 && !hasNightBegun(game)
      ? { type: 'night_prep' }
      : { type: 'night_dashboard' }
  }

  const nomination = getOpenNomination(game)
  return nomination
    ? {
        type: 'voting',
        nominatorId: nomination.nominatorId,
        nomineeId: nomination.nomineeId,
      }
    : { type: 'day' }
}

/** The Storyteller's screens for a game whose rules engine v2 applies. */
export function EngineV2GameScreen({ initialGame, onMainMenu }: Props) {
  const { t, language } = useI18n()
  const [game, setGame] = useState<Game>(() => settle(initialGame))
  const [screen, setScreen] = useState<Screen>(() => getScreen(game))
  const [overlay, setOverlay] = useState<
    'history' | 'roles' | 'notes' | 'phones' | 'alignment' | 'drunk' | null
  >(null)
  const [libraryRoleId, setLibraryRoleId] = useState<RoleId | null>(null)
  const [grimoireIntent, setGrimoireIntent] = useState<GrimoireIntent | null>(
    null,
  )

  const [isPlayerFacing, setIsPlayerFacing] = useState(false)
  const playerFacing = useMemo(
    () => ({
      setPlayerFacing: setIsPlayerFacing,
      publiclyDead: getPubliclyDead(game),
    }),
    [game],
  )

  // Looking something up doesn't change where the game is.
  const gameRoom = useGameRoom(
    game,
    'returnTo' in screen ? screen.returnTo : screen,
  )
  useWakeLock(!!gameRoom)

  const state = getCurrentState(game)
  const turns = useMemo(
    () => (state.phase === 'night' ? getNightTurns(game) : []),
    [game, state.phase],
  )

  const updateGame = useCallback((next: Game) => {
    setGame(next)
    saveGame(next)
  }, [])

  /** Saves what happened and moves on, showing who died if it's day. */
  const advance = (changed: Game) => {
    const next = settle(changed)
    updateGame(next)

    const target = getScreen(next)
    const after = getCurrentState(next).players
    const deaths =
      state.phase === 'day' && target.type !== 'game_over'
        ? state.players
            .filter(isAlive)
            .filter(({ id }) =>
              after.some((player) => player.id === id && !isAlive(player)),
            )
            .map(({ id, name }) => ({ playerId: id, playerName: name }))
        : []
    setScreen(
      deaths.length > 0 ? { type: 'death_reveal', deaths, next: target } : target,
    )
  }

  const handleOpenTurn = (
    playerId: string,
    roleId: string,
    systemStepId?: NightSystemStepId,
  ) => {
    const turn = { playerId, roleId }
    // A skipped turn may have come to nothing, for instance by dying.
    if (!systemStepId && !getTurnStep(game, openTurn(game, turn), turn)) return
    setScreen({ type: 'night_action', ...turn, systemStepId })
  }

  const handleSkipTurn = (
    playerId: string,
    roleId: string,
    systemStepId?: NightSystemStepId,
  ) => {
    updateGame(skipTurn(game, roleId, playerId, systemStepId))
    setScreen({ type: 'night_dashboard' })
  }

  const handleEndNight = () => {
    const next = endNight(game)
    updateGame(next)

    const deaths = getLastNightDeaths(next)
    setScreen(
      deaths.length > 0
        ? {
            type: 'death_reveal',
            deaths: deaths.map((playerId) => ({
              playerId,
              playerName: getPlayer(state, playerId)?.name ?? '',
            })),
            next: getScreen(next),
          }
        : { type: 'dawn', deaths, round: state.round },
    )
  }

  const handleSwapPlayers = (firstId: string, secondId: string) => {
    updateGame(
      reseat(
        game,
        state.players.map(({ id }) =>
          id === firstId ? secondId : id === secondId ? firstId : id,
        ),
      ),
    )
  }

  const handleShowRoleCard = (player: PlayerState) => {
    setGrimoireIntent(null)
    setScreen({
      type: 'grimoire_role_card',
      playerId: player.id,
      returnTo: screen.type === 'grimoire_role_card' ? screen.returnTo : screen,
    })
  }

  const openPlayer = (player: PlayerState) =>
    setGrimoireIntent({ view: 'player_detail', player })
  const openEffects = (player: PlayerState) =>
    setGrimoireIntent({ view: 'edit_effects', player })

  if (overlay === 'history') {
    return <HistoryView game={game} onClose={() => setOverlay(null)} />
  }

  if (overlay === 'roles') {
    return (
      <RolesLibrary
        selectedRoleId={libraryRoleId}
        roleIds={
          getScriptForGame(game)?.roles ??
          state.players.map(({ roleId }) => roleId)
        }
        onBack={() => {
          setLibraryRoleId(null)
          setOverlay(null)
        }}
        onSelectRole={setLibraryRoleId}
        onDeselectRole={() => setLibraryRoleId(null)}
      />
    )
  }

  if (overlay === 'notes') {
    return (
      <StorytellerNotesView
        notes={game.storytellerNotes ?? ''}
        onChange={(storytellerNotes) => updateGame({ ...game, storytellerNotes })}
        onClose={() => setOverlay(null)}
        onShowHistory={() => setOverlay('history')}
      />
    )
  }

  const renderScreen = () => {
    switch (screen.type) {
      case 'night_prep':
        return (
          <>
            <NightPrepScreen
              state={state}
              needsDrunk={needsDrunkAssigned(game)}
              nightHasBegun={hasNightBegun(game)}
              onAssignDrunk={() => setOverlay('drunk')}
              {...getPrepItems(game, t, language)}
              onOpenSetup={(playerId, roleId) =>
                roleId === 'drunk'
                  ? setOverlay('drunk')
                  : setScreen({ type: 'night_prep_action', playerId, roleId })
              }
              onOpenPlayer={(playerId) => {
                const player = getPlayer(state, playerId)
                if (player) openPlayer(player)
              }}
              onSwapPlayers={handleSwapPlayers}
              onContinue={() => setScreen({ type: 'night_dashboard' })}
            />
            {overlay === 'drunk' && (
              <AssignDrunkSheet
                players={state.players}
                currentDrunkId={getDrunkPlayer(state)?.id}
                onAssign={(playerId) => {
                  updateGame(chooseDrunk(game, playerId))
                  setOverlay(null)
                }}
                onClose={() => setOverlay(null)}
              />
            )}
          </>
        )

      case 'night_prep_action': {
        const player = getPlayer(state, screen.playerId)
        const role = getRole(screen.roleId)
        if (!player || !role) return null

        // The Demon's bluffs are part of telling the evil team, not a rule.
        if (role.NightAction && getCurrentRoleTeam(player) === 'demon') {
          const ChooseBluffs: FC<NightActionProps & { mode: 'prepare' }> =
            role.NightAction
          return (
            <ChooseBluffs
              game={game}
              state={state}
              player={player}
              mode='prepare'
              onComplete={({ entries }) => {
                updateGame(
                  recordSystemStep(
                    game,
                    recordPreparedNightAction(
                      game,
                      player.id,
                      role.id,
                      entries[0]?.data ?? {},
                    ),
                  ),
                )
                setScreen({ type: 'night_prep' })
              }}
            />
          )
        }
        return (
          <PreparationScreen
            key={player.id}
            game={game}
            state={state}
            playerId={player.id}
            roleId={role.id}
            onComplete={(next) => {
              updateGame(next)
              setScreen({ type: 'night_prep' })
            }}
          />
        )
      }

      case 'night_dashboard':
        return (
          <NightDashboard
            game={game}
            state={state}
            turns={turns}
            onOpenNightAction={handleOpenTurn}
            onReplayNightAction={(playerId, roleId, systemStepId) =>
              setScreen({
                type: 'night_action_replay',
                playerId,
                roleId,
                systemStepId,
              })
            }
            onRerunSkippedNightAction={handleOpenTurn}
            onSkipNightAction={handleSkipTurn}
            onOpenNightFollowUp={({ playerId }) =>
              setScreen({ type: 'role_reveal', playerId })
            }
            onStartDay={handleEndNight}
            onEditSetup={
              state.round === 1
                ? () => setScreen({ type: 'night_prep' })
                : undefined
            }
            onMainMenu={onMainMenu}
            onShowRoleCard={handleShowRoleCard}
            onEditEffects={openEffects}
            onOpenGrimoirePlayer={openPlayer}
          />
        )

      case 'night_action': {
        const player = getPlayer(state, screen.playerId)
        if (!player) return null

        return screen.systemStepId ? (
          <NightSystemActionScreen
            game={game}
            state={state}
            playerId={screen.playerId}
            roleId={screen.roleId}
            systemStepId={screen.systemStepId}
            onComplete={({ entries }) =>
              advance(recordSystemStep(game, game, entries))
            }
          />
        ) : (
          <TurnScreen
            key={`${screen.playerId}-${screen.roleId}`}
            game={game}
            state={state}
            player={player}
            roleId={screen.roleId}
            onComplete={advance}
          />
        )
      }

      case 'night_action_replay':
        return (
          <NightActionReplayScreen
            game={game}
            state={state}
            playerId={screen.playerId}
            roleId={screen.roleId}
            systemStepId={screen.systemStepId}
            onBack={() => setScreen({ type: 'night_dashboard' })}
          />
        )

      case 'role_reveal': {
        const player = getPlayer(state, screen.playerId)
        return player ? (
          <ShownScreen
            state={state}
            player={player}
            roleId={player.roleId}
            shown={{ kind: 'new_role', roleId: player.roleId }}
            onContinue={() => {
              updateGame(finishRoleReveal(game, player.id))
              setScreen({ type: 'night_dashboard' })
            }}
          />
        ) : null
      }

      case 'storyteller_choice': {
        const choice = getUrgentChoice(getEngine(game).state)
        return choice ? (
          <StorytellerChoiceScreen
            key={choice.id}
            game={game}
            state={state}
            choice={choice}
            onAnswer={(value) => advance(decide(game, value))}
          />
        ) : null
      }

      case 'dawn':
        return (
          <DawnScreen
            state={state}
            deaths={screen.deaths}
            round={screen.round}
            onContinue={() => setScreen(getScreen(game))}
          />
        )

      case 'death_reveal':
        return (
          <DeathRevealScreen
            deaths={screen.deaths}
            onContinue={() => setScreen(screen.next)}
          />
        )

      case 'day':
        return (
          <DayPhase
            state={state}
            blockStatus={getBlockStatus(game)}
            dayActions={getAvailableDayActions(state, t)}
            nightSummary={{
              deaths: getLastNightDeaths(game),
              round: state.round - 1 || state.round,
            }}
            nominationsBlocked={hasVirginExecutionToday(game)}
            onNominate={() => setScreen({ type: 'nomination' })}
            onDayAction={({ playerId }) =>
              setScreen({ type: 'day_action', playerId })
            }
            onEndDay={() => advance(endDay(game))}
            onMainMenu={onMainMenu}
            onShowRoleCard={handleShowRoleCard}
            onEditEffects={openEffects}
            onOpenGrimoirePlayer={openPlayer}
          />
        )

      case 'day_action':
        return (
          <SlayerActionScreen
            state={state}
            playerId={screen.playerId}
            onShoot={(targetId) =>
              advance(shoot(game, screen.playerId, targetId))
            }
            onComplete={() => setScreen({ type: 'day' })}
            onBack={() => setScreen({ type: 'day' })}
          />
        )

      case 'nomination':
        return (
          <NominationScreen
            state={state}
            nominatorsToday={getNominatorsToday(game)}
            nomineesToday={getNomineesToday(game)}
            onNominate={(nominatorId, nomineeId) =>
              advance(nominatePlayer(game, nominatorId, nomineeId))
            }
            onBack={() => setScreen({ type: 'day' })}
          />
        )

      case 'voting':
        return (
          <VotingPhase
            state={state}
            nomineeId={screen.nomineeId}
            blockStatus={getBlockStatus(game)}
            votesToBeat={getVotesToBeat(game)}
            onVoteComplete={(_count, voterIds = []) =>
              advance(recordVotes(game, voterIds))
            }
            onCancel={() => advance(withdrawNomination(game))}
          />
        )

      case 'game_over':
        return (
          <GameOver
            game={game}
            state={state}
            onMainMenu={onMainMenu}
            onShowHistory={() => setOverlay('history')}
            onShowPhones={gameRoom ? () => setOverlay('phones') : undefined}
          />
        )

      case 'grimoire_role_card': {
        const player = getPlayer(state, screen.playerId)
        if (!player) return null
        return (
          <TeamBackground
            teamId={getRoleTeamId(getRole(player.roleId)) ?? 'townsfolk'}
          >
            <RoleCard roleId={player.roleId} />
            <CardLink
              onClick={() => setScreen(screen.returnTo)}
              isEvil={getCurrentAlignment(player) === 'evil'}
            >
              {t.common.back}
            </CardLink>
          </TeamBackground>
        )
      }
    }
  }

  const showFloatingButtons =
    screen.type !== 'game_over' &&
    screen.type !== 'grimoire_role_card' &&
    !isPlayerFacing &&
    overlay !== 'alignment'

  return (
    <div className='relative'>
      <PlayerFacingContext.Provider value={playerFacing}>
        {renderScreen()}
      </PlayerFacingContext.Provider>

      {showFloatingButtons && (
        <div className='fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-50 flex flex-col gap-2'>
          {screen.type === 'night_prep_action' && (
            <button
              onClick={() => setScreen({ type: 'night_prep' })}
              className='w-12 h-12 rounded-full bg-grimoire-dark/90 border border-mystic-gold/40 text-mystic-gold flex items-center justify-center shadow-lg'
              title={t.game.backToSetup}
              aria-label={t.game.backToSetup}
            >
              <Icon name='arrowLeft' size='md' />
            </button>
          )}
          {screen.type === 'night_action' && (
            <button
              onClick={() =>
                handleSkipTurn(
                  screen.playerId,
                  screen.roleId,
                  screen.systemStepId,
                )
              }
              className='w-12 h-12 rounded-full bg-amber-900/90 border border-amber-500/40 text-amber-300 flex items-center justify-center shadow-lg hover:bg-amber-900 hover:border-amber-400/60 transition-colors'
              title={t.game.skipNightAction}
              aria-label={t.game.skipNightAction}
            >
              <Icon name='zapOff' size='md' />
            </button>
          )}
          <StorytellerFabMenu
            onShowGrimoire={() => setGrimoireIntent({ view: 'list' })}
            onShowCharacters={() => setOverlay('roles')}
            onTakeNotes={() => setOverlay('notes')}
            onShowHistory={() => setOverlay('history')}
            onRevealAlignment={() => setOverlay('alignment')}
            onShowPhones={gameRoom ? () => setOverlay('phones') : undefined}
          />
        </div>
      )}

      {gameRoom && overlay === 'phones' && (
        <RoomSheet
          link={gameRoom}
          game={game}
          onClose={() => setOverlay(null)}
        />
      )}

      {overlay === 'alignment' && (
        <div className='fixed inset-0 z-[75]'>
          <StorytellerAlignmentRevealFlow
            state={state}
            onClose={() => setOverlay(null)}
          />
        </div>
      )}

      <GrimoireModal
        state={state}
        open={grimoireIntent !== null}
        onClose={() => setGrimoireIntent(null)}
        intent={grimoireIntent ?? undefined}
        onShowRoleCard={handleShowRoleCard}
        editableEffects={EDITABLE_EFFECTS}
        onAddEffect={(playerId, effectType) =>
          updateGame(addEffectByHand(game, playerId, effectType))
        }
        onRemoveEffect={(playerId, effectType) =>
          updateGame(removeEffectByHand(game, playerId, effectType))
        }
        // None of the effects above have anything to configure.
        onUpdateEffect={() => undefined}
      />
    </div>
  )
}

/** Everything to decide before the first night, and what was decided. */
function getPrepItems(
  game: Game,
  t: Translations,
  language: Language,
): { items: NightPrepItem[]; completedItems: NightPrepSummaryItem[] } {
  const state = getCurrentState(game)
  const lockedReason = canChangeSetup(game) ? undefined : t.game.drunkLocked
  const nameOf = (playerId: string) =>
    getPlayer(state, playerId)?.name ?? t.ui.unknownPlayer
  const describe = (playerId: string, roleId: string): NightPrepItem => ({
    playerId,
    playerName: nameOf(playerId),
    roleId,
    roleIcon: getRole(roleId)?.icon ?? 'user',
  })

  const items: NightPrepItem[] = []
  const completedItems: NightPrepSummaryItem[] = []

  const drunk = getDrunkPlayer(state)
  if (drunk) {
    completedItems.push({
      ...describe(drunk.id, 'drunk'),
      details: [
        interpolate(t.game.drunkBelieves, {
          role: getRoleName(drunk.roleId, language),
        }),
      ],
      lockedReason,
    })
  }

  for (const { playerId, roleId, result } of getPreparations(game)) {
    if (result) {
      completedItems.push({
        ...describe(playerId, roleId),
        details: getDetails(result, nameOf, t, language),
        lockedReason,
      })
    } else if (!lockedReason) {
      items.push(describe(playerId, roleId))
    }
  }

  for (const player of state.players) {
    if (getCurrentRoleTeam(player) !== 'demon') continue
    const prepared = getPreparedNightActionData<{ bluffRoleIds: string[] }>(
      game,
      player.id,
      player.roleId,
    )
    const isTold = hasBeenTold(game, player, player.roleId)
    if (prepared) {
      completedItems.push({
        ...describe(player.id, player.roleId),
        details: prepared.bluffRoleIds.map((roleId) =>
          getRoleName(roleId, language),
        ),
        lockedReason: isTold ? t.game.alreadyTold : undefined,
      })
    } else if (!isTold) {
      items.push(describe(player.id, player.roleId))
    }
  }

  return { items, completedItems }
}

function getDetails(
  { shown, redHerringId }: NonNullable<Preparation['result']>,
  nameOf: (playerId: string) => string,
  t: Translations,
  language: Language,
): string[] {
  if (redHerringId) {
    return [`${t.game.nightPrepRedHerring}: ${nameOf(redHerringId)}`]
  }
  switch (shown?.kind) {
    case 'number':
      return [String(shown.value)]
    case 'role_among_two':
      return [
        shown.playerIds.map(nameOf).join(', '),
        getRoleName(shown.roleId, language),
      ]
    default:
      return [t.game.nightPrepNoTarget]
  }
}
