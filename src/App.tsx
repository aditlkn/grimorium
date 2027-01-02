import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import {
  createGame,
  PlayerSetup,
  markRoleRevealed,
  startNight,
  processAutoSkips,
} from './lib/game'
import { runsOnEngineV2, startEngineV2 } from './lib/engine-v2-game'
import { getCurrentState } from './lib/types'
import { assignDrunk } from './lib/firstNightSetup'
import { hasDrunk } from './lib/scripts/drunk'
import {
  saveGame,
  setCurrentGameId,
  getGame,
} from './lib/storage'
import {
  MainMenu,
  PlayerEntry,
  ScriptSelection,
  ScriptImportScreen,
  ScriptWakeOrderEditor,
  RoleSelection,
  RoleDeal,
  ManualGrimoireAssignment,
  GameScreen,
  EngineV2GameScreen,
  RolesLibrary,
  ScriptLibraryScreen,
  HowToPlayScreen,
} from './components/screens'
import { LanguagePicker } from './components/atoms'
import { useRouter } from './hooks/useRouter'
import { HostRoomScreen } from './components/room/HostRoomScreen'
import { PlayerRoomScreen } from './components/room/PlayerRoomScreen'
import { RoomOpening } from './components/room/RoomOpening'
import { SetupRoom } from './components/room/SetupRoom'
import { SpectatorScreen } from './components/room/SpectatorScreen'
import { dealRoles } from './lib/dealRoles'
import { ROOMS_URL, requestRoom } from './lib/room/connection'
import { normalizeRoomCode, type HostSeat } from './lib/room/protocol'
import {
  getHostRoom,
  isRoomOpen,
  saveHostRoom,
  type HostRoom,
} from './lib/room/storage'
import { RoleId } from './lib/roles/types'
import { getRole } from './lib/roles'
import {
  ScriptId,
  EditableScriptDraft,
  getScript,
  saveScript,
  type SavedScriptDefinition,
  deriveScriptWakeOrderFromRoleIds,
} from './lib/scripts'
import { PreparedRoleAssignment } from './components/screens/RoleDeal'
import { generateId } from './lib/types'

const EngineV2LabScreen = lazy(() =>
  import('./components/screens/EngineV2LabScreen').then((module) => ({
    default: module.EngineV2LabScreen,
  })),
)

// Internal screens for the new-game wizard (not routed — stays on "/")
type NewGameScreen =
  | { type: 'new_game_players'; playerCount?: number }
  | { type: 'new_game_script'; playerCount: number }
  | { type: 'new_game_import_script'; playerCount: number }
  | {
    type: 'new_game_roles'
    playerCount: number
    scriptId: ScriptId
    selectedRoles?: string[]
  }
  | {
    type: 'new_game_wake_order'
    playerCount: number
    draftScript: EditableScriptDraft
    nextStep: 'script_list' | 'roles' | 'deal'
    selectedRoles?: string[]
  }
  | {
    type: 'new_game_deal'
    playerCount: number
    scriptId: ScriptId
    selectedRoles: string[]
  }
  | {
    type: 'new_game_grimoire_assign'
    playerCount: number
    scriptId: ScriptId
    selectedRoles: string[]
  }

function makeSeatLabels(playerCount: number): string[] {
  return Array.from({ length: playerCount }, (_, index) => `Seat ${index + 1}`)
}

function App() {
  const { path, navigate, replace } = useRouter()

  // New-game wizard state (lives entirely on the "/" route)
  const [newGameScreen, setNewGameScreen] = useState<NewGameScreen | null>(null)

  // The storyteller's room, if players are using their own phones
  const [hostRoom, setHostRoom] = useState(() =>
    ROOMS_URL ? getHostRoom() : null,
  )
  const [isOnePhone, setIsOnePhone] = useState(false)
  /** What covers the new-game steps: the code, or getting one. */
  const [roomPanel, setRoomPanel] = useState<
    'opening' | 'failed' | 'lobby' | null
  >(null)
  const openingId = useRef(0)
  const setupRoom = !isOnePhone && isRoomOpen(hostRoom) ? hostRoom : null

  const updateHostRoom = (room: HostRoom | null) => {
    saveHostRoom(room)
    setHostRoom(room)
  }

  // Parse route segments once
  const segments = useMemo(() => path.split('/').filter(Boolean), [path])

  const routeType = segments[0] ?? 'home'

  // ========================================================================
  // Side effects for route changes
  // ========================================================================

  // Redirect invalid /game/:id to /
  useEffect(() => {
    if (routeType === 'game' && segments[1]) {
      const game = getGame(segments[1])
      if (!game) {
        replace('/')
      }
    }
  }, [routeType, segments, replace])

  // Track current game ID in localStorage
  useEffect(() => {
    if (routeType === 'game' && segments[1]) {
      const game = getGame(segments[1])
      if (game) {
        setCurrentGameId(segments[1])
      }
    }
  }, [routeType, segments])

  // Clear new-game wizard when navigating away from home
  useEffect(() => {
    if (routeType !== 'home') {
      setNewGameScreen(null)
    }
  }, [routeType])

  // ========================================================================
  // New-game wizard handlers
  // ========================================================================

  const handleNewGame = () => {
    setIsOnePhone(false)
    setRoomPanel(null)
    // Anyone already waiting in an open room stays for this game.
    setNewGameScreen({
      type: 'new_game_players',
      playerCount: isRoomOpen(hostRoom) ? hostRoom.playerCount : undefined,
    })
  }

  // The room opens as soon as the player count is known, so that people can
  // join while the storyteller sets up the game.
  const handlePlayerCountNext = (playerCount: number) => {
    setNewGameScreen({ type: 'new_game_script', playerCount })
    if (!ROOMS_URL || isOnePhone) return
    if (setupRoom) {
      updateHostRoom({ ...setupRoom, playerCount, setup: null })
      setRoomPanel('lobby')
    } else {
      void handleOpenRoom(playerCount)
    }
  }

  const handleOpenRoom = async (playerCount: number) => {
    const id = ++openingId.current
    setRoomPanel('opening')
    try {
      const { code, hostToken } = await requestRoom({ cardCount: playerCount })
      // Ignored if the storyteller went back or chose one phone meanwhile.
      if (id !== openingId.current) return
      updateHostRoom({
        code,
        hostToken,
        playerCount,
        setup: null,
        isDealing: false,
        gameId: null,
        seatIdByPlayerId: {},
      })
      setRoomPanel('lobby')
    } catch {
      if (id === openingId.current) setRoomPanel('failed')
    }
  }

  const handleOnePhone = () => {
    openingId.current += 1
    if (setupRoom) updateHostRoom(null)
    setIsOnePhone(true)
    setRoomPanel(null)
  }

  const handleBackToPlayerCount = (playerCount: number) => {
    openingId.current += 1
    setRoomPanel(null)
    setNewGameScreen({ type: 'new_game_players', playerCount })
  }

  /** The characters are chosen: on to dealing them. */
  const handleRolesReady = (
    playerCount: number,
    scriptId: ScriptId,
    selectedRoles: string[],
    isByHand = false,
  ) => {
    if (setupRoom) {
      updateHostRoom({
        ...setupRoom,
        setup: {
          scriptId,
          scriptRoleIds: getScript(scriptId)?.roles ?? [],
          selectedRoles,
          isByHand,
          dealtRoleIds: isByHand ? [] : dealRoles(selectedRoles),
          drunkSeatId: null,
        },
      })
      navigate('/host')
      return
    }
    setNewGameScreen({
      type: isByHand ? 'new_game_grimoire_assign' : 'new_game_deal',
      playerCount,
      scriptId,
      selectedRoles,
    })
  }

  const handleScriptNext = (playerCount: number, scriptId: ScriptId) => {
    setNewGameScreen({ type: 'new_game_roles', playerCount, scriptId })
  }

  const handleImportDraft = (playerCount: number, draftScript: EditableScriptDraft) => {
    setNewGameScreen({
      type: 'new_game_wake_order',
      playerCount,
      draftScript,
      nextStep: 'roles',
    })
  }

  const handleEditSavedScript = (playerCount: number, scriptId: ScriptId) => {
    const script = getScript(scriptId)
    if (!script || script.isOfficial) return

    setNewGameScreen({
      type: 'new_game_wake_order',
      playerCount,
      draftScript: {
        id: script.id,
        source: script.source === 'builtin' ? 'custom' : script.source,
        name: script.name,
        author: script.author,
        icon: script.icon,
        roles: script.roles,
        enforceDistribution: script.enforceDistribution,
        wakeOrder: script.wakeOrder,
      },
      nextStep: 'script_list',
    })
  }

  const handleRolesNext = (
    playerCount: number,
    scriptId: ScriptId,
    selectedRoles: string[],
  ) => {
    if (scriptId === 'custom') {
      const uniqueRoles = Array.from(
        new Set(selectedRoles.filter((roleId): roleId is RoleId => !!getRole(roleId))),
      )
      const defaultName = `Custom Script ${new Date().toLocaleDateString()}`
      setNewGameScreen({
        type: 'new_game_wake_order',
        playerCount,
        draftScript: {
          source: 'custom',
          name: defaultName,
          icon: 'settings',
          author: undefined,
          roles: uniqueRoles,
          enforceDistribution: true,
          wakeOrder: deriveScriptWakeOrderFromRoleIds(uniqueRoles),
        },
        nextStep: 'deal',
        selectedRoles,
      })
      return
    }

    handleRolesReady(playerCount, scriptId, selectedRoles)
  }

  const handleSaveWakeOrder = (
    playerCount: number,
    draftScript: EditableScriptDraft,
    nextStep: 'script_list' | 'roles' | 'deal',
    selectedRoles?: string[],
  ) => {
    const savedScript: SavedScriptDefinition = {
      id: draftScript.id ?? `script_${generateId()}`,
      source: draftScript.source,
      name: draftScript.name,
      author: draftScript.author,
      icon: draftScript.icon,
      roles: draftScript.roles,
      enforceDistribution: draftScript.enforceDistribution,
      wakeOrder: draftScript.wakeOrder,
      isOfficial: false,
    }

    saveScript(savedScript)

    if (nextStep === 'roles') {
      setNewGameScreen({
        type: 'new_game_roles',
        playerCount,
        scriptId: savedScript.id,
      })
      return
    }

    if (nextStep === 'deal' && selectedRoles) {
      handleRolesReady(playerCount, savedScript.id, selectedRoles)
      return
    }

    setNewGameScreen({
      type: 'new_game_script',
      playerCount,
    })
  }

  const handleStartGame = (
    preparedAssignments: PreparedRoleAssignment[],
    scriptId: ScriptId,
    selectedRoles: string[],
  ) => {
    const script = getScript(scriptId)
    const players: PlayerSetup[] = preparedAssignments.map((assignment) => ({
      name: assignment.playerName,
      roleId: assignment.roleId,
    }))

    const gameName = `Game ${new Date().toLocaleDateString()}`
    let game = createGame(gameName, scriptId, players, script)

    if (hasDrunk(selectedRoles)) game = { ...game, undealtRoleIds: ['drunk'] }

    const drunkIndex = preparedAssignments.findIndex((item) => item.isDrunk)
    if (drunkIndex !== -1) {
      game = assignDrunk(game, getCurrentState(game).players[drunkIndex].id)
    }

    getCurrentState(game).players.forEach((player) => {
      game = markRoleRevealed(game, player.id)
    })

    game = runsOnEngineV2(scriptId)
      ? startEngineV2(startNight(game))
      : processAutoSkips(startNight(game))

    saveGame(game)
    setCurrentGameId(game.id)
    setNewGameScreen(null)

    return game
  }

  const handleStartRoomGame = (room: HostRoom, seats: HostSeat[]) => {
    const { setup } = room
    if (!setup) return
    const { dealtRoleIds, drunkSeatId } = setup
    const game = handleStartGame(
      seats.map((seat, index) => ({
        slotId: seat.id,
        roleId: dealtRoleIds[seat.card! - 1] as RoleId,
        playerName: seat.name,
        locked: true,
        revealOrder: index + 1,
        isDrunk: seat.id === drunkSeatId,
      })),
      setup.scriptId,
      setup.selectedRoles,
    )
    updateHostRoom({
      ...room,
      gameId: game.id,
      seatIdByPlayerId: Object.fromEntries(
        getCurrentState(game).players.map((player, index) => [
          player.id,
          seats[index].id,
        ]),
      ),
    })
    replace(`/game/${game.id}`)
  }

  const handleSetUpRoomGame = ({ playerCount, setup }: HostRoom) => {
    setIsOnePhone(false)
    setRoomPanel(null)
    setNewGameScreen(
      setup
        ? {
          type: 'new_game_roles',
          playerCount,
          scriptId: setup.scriptId,
          selectedRoles: setup.selectedRoles,
        }
        : { type: 'new_game_script', playerCount },
    )
    navigate('/')
  }

  const handleBackToMenu = () => {
    setNewGameScreen(null)
  }

  // ========================================================================
  // Route: /game/:id
  // ========================================================================

  if (routeType === 'game' && segments[1]) {
    const gameId = segments[1]
    const game = getGame(gameId)
    if (!game) {
      // The useEffect above will redirect; render nothing until then
      return null
    }
    const Screen = game.engineV2 ? EngineV2GameScreen : GameScreen
    return (
      <Screen
        key={gameId}
        initialGame={game}
        onMainMenu={() => navigate('/')}
      />
    )
  }

  // ========================================================================
  // Routes: /host (storyteller's room), /join/:code (a player's phone) and
  // /watch/:code (a screen for everyone)
  // ========================================================================

  if (routeType === 'host' && ROOMS_URL) {
    const room = hostRoom
    if (!room || room.gameId) {
      replace(room?.gameId ? `/game/${room.gameId}` : '/')
      return null
    }
    return (
      <HostRoomScreen
        room={room}
        onChange={updateHostRoom}
        onSetUp={() => handleSetUpRoomGame(room)}
        onStart={(seats) => handleStartRoomGame(room, seats)}
        onExit={() => navigate('/')}
        onClosed={() => {
          updateHostRoom(null)
          replace('/')
        }}
      />
    )
  }

  if (routeType === 'join' && ROOMS_URL) {
    const code = normalizeRoomCode(segments[1] ?? '') || null
    return (
      <PlayerRoomScreen
        key={code}
        linkCode={code}
        onWatch={(watchCode) => navigate(`/watch/${watchCode}`)}
        onExit={() => navigate('/')}
      />
    )
  }

  if (routeType === 'watch' && ROOMS_URL) {
    const code = normalizeRoomCode(segments[1] ?? '')
    return (
      <SpectatorScreen
        key={code}
        code={code}
        onExit={() => navigate(`/join/${code}`)}
      />
    )
  }

  // ========================================================================
  // Route: /roles and /roles/:roleId
  // ========================================================================

  if (routeType === 'roles') {
    const candidateRoleId = segments[1] ?? null
    // Validate roleId — fall back to list view if invalid
    const selectedRoleId =
      candidateRoleId && getRole(candidateRoleId as RoleId)
        ? (candidateRoleId as RoleId)
        : null

    // If the URL has an invalid role ID, clean it up
    if (candidateRoleId && !selectedRoleId) {
      replace('/roles')
    }

    return (
      <div className='relative'>
        <RolesLibrary
          selectedRoleId={selectedRoleId}
          onBack={() => navigate('/')}
          onSelectRole={(id) => navigate(`/roles/${id}`)}
          onDeselectRole={() => navigate('/roles')}
        />
      </div>
    )
  }

  // ========================================================================
  // Route: /scripts
  // ========================================================================

  if (routeType === 'scripts') {
    return (
      <div className='relative'>
        <ScriptLibraryScreen onBack={() => navigate('/')} />
      </div>
    )
  }

  // ========================================================================
  // Route: /how-to-play
  // ========================================================================

  if (routeType === 'how-to-play') {
    return (
      <div className='relative'>
        <HowToPlayScreen onBack={() => navigate('/')} />
      </div>
    )
  }

  // ========================================================================
  // Route: /engine-v2
  // ========================================================================

  if (routeType === 'engine-v2') {
    return (
      <div className='relative'>
        <Suspense
          fallback={
            <div className='min-h-screen bg-night-950 px-6 py-12 text-center text-parchment-200'>
              Loading engine lab...
            </div>
          }
        >
          <EngineV2LabScreen onBack={() => navigate('/')} />
        </Suspense>
      </div>
    )
  }

  // ========================================================================
  // Route: / (home — main menu + new-game wizard)
  // ========================================================================

  // Redirect unknown routes to home
  if (routeType !== 'home') {
    replace('/')
    return null
  }

  const renderHome = () => {
    // New-game wizard (internal to "/" route)
    if (newGameScreen) {
      switch (newGameScreen.type) {
        case 'new_game_players':
          return (
            <PlayerEntry
              initialPlayerCount={newGameScreen.playerCount}
              onNext={handlePlayerCountNext}
              onBack={handleBackToMenu}
            />
          )

        case 'new_game_script':
          return (
            <ScriptSelection
              playerCount={newGameScreen.playerCount}
              onSelect={(scriptId) =>
                handleScriptNext(newGameScreen.playerCount, scriptId)
              }
              onImport={() =>
                setNewGameScreen({
                  type: 'new_game_import_script',
                  playerCount: newGameScreen.playerCount,
                })
              }
              onEditScript={(scriptId) =>
                handleEditSavedScript(newGameScreen.playerCount, scriptId)
              }
              onBack={() => handleBackToPlayerCount(newGameScreen.playerCount)}
            />
          )

        case 'new_game_import_script':
          return (
            <ScriptImportScreen
              playerCount={newGameScreen.playerCount}
              onResolved={(draftScript) =>
                handleImportDraft(newGameScreen.playerCount, draftScript)
              }
              onBack={() =>
                setNewGameScreen({
                  type: 'new_game_script',
                  playerCount: newGameScreen.playerCount,
                })
              }
            />
          )

        case 'new_game_roles':
          return (
            <RoleSelection
              players={makeSeatLabels(newGameScreen.playerCount)}
              scriptId={newGameScreen.scriptId}
              initialSelectedRoles={newGameScreen.selectedRoles}
              onNext={(selectedRoles) =>
                handleRolesNext(
                  newGameScreen.playerCount,
                  newGameScreen.scriptId,
                  selectedRoles,
                )
              }
              onManualAssign={(selectedRoles) =>
                handleRolesReady(
                  newGameScreen.playerCount,
                  newGameScreen.scriptId,
                  selectedRoles,
                  true,
                )
              }
              onBack={() =>
                setNewGameScreen({
                  type: 'new_game_script',
                  playerCount: newGameScreen.playerCount,
                })
              }
            />
          )

        case 'new_game_wake_order':
          return (
            <ScriptWakeOrderEditor
              playerCount={newGameScreen.playerCount}
              draftScript={newGameScreen.draftScript}
              onSave={(draftScript) =>
                handleSaveWakeOrder(
                  newGameScreen.playerCount,
                  draftScript,
                  newGameScreen.nextStep,
                  newGameScreen.selectedRoles,
                )
              }
              onBack={() => {
                if (newGameScreen.nextStep === 'deal' && newGameScreen.selectedRoles) {
                  setNewGameScreen({
                    type: 'new_game_roles',
                    playerCount: newGameScreen.playerCount,
                    scriptId: 'custom',
                    selectedRoles: newGameScreen.selectedRoles,
                  })
                  return
                }

                if (newGameScreen.nextStep === 'roles') {
                  setNewGameScreen({
                    type: 'new_game_import_script',
                    playerCount: newGameScreen.playerCount,
                  })
                  return
                }

                setNewGameScreen({
                  type: 'new_game_script',
                  playerCount: newGameScreen.playerCount,
                })
              }}
            />
          )

        case 'new_game_deal':
          return (
            <RoleDeal
              playerCount={newGameScreen.playerCount}
              selectedRoles={newGameScreen.selectedRoles}
              onComplete={(assignments) => {
                const game = handleStartGame(
                  assignments,
                  newGameScreen.scriptId,
                  newGameScreen.selectedRoles,
                )
                navigate(`/game/${game.id}`)
              }}
              onBack={() =>
                setNewGameScreen({
                  type: 'new_game_roles',
                  playerCount: newGameScreen.playerCount,
                  scriptId: newGameScreen.scriptId,
                  selectedRoles: newGameScreen.selectedRoles,
                })
              }
            />
          )

        case 'new_game_grimoire_assign':
          return (
            <ManualGrimoireAssignment
              playerCount={newGameScreen.playerCount}
              selectedRoles={newGameScreen.selectedRoles}
              onComplete={(assignments) => {
                const game = handleStartGame(
                  assignments,
                  newGameScreen.scriptId,
                  newGameScreen.selectedRoles,
                )
                navigate(`/game/${game.id}`)
              }}
              onBack={() =>
                setNewGameScreen({
                  type: 'new_game_roles',
                  playerCount: newGameScreen.playerCount,
                  scriptId: newGameScreen.scriptId,
                  selectedRoles: newGameScreen.selectedRoles,
                })
              }
            />
          )
      }
    }

    // Main menu
    return (
      <MainMenu
        onNewGame={handleNewGame}
        onContinue={(gameId) => navigate(`/game/${gameId}`)}
        onLoadGame={(gameId) => navigate(`/game/${gameId}`)}
        onJoinGame={ROOMS_URL ? () => navigate('/join') : undefined}
        onResumeRoom={
          hostRoom?.gameId === null
            ? () => navigate('/host')
            : undefined
        }
        onRolesLibrary={() => navigate('/roles')}
        onScriptLibrary={() => navigate('/scripts')}
        onHowToPlay={() => navigate('/how-to-play')}
        onEngineV2Lab={() => navigate('/engine-v2')}
      />
    )
  }

  const renderNewGameRoom = () => {
    const playerCount = newGameScreen?.playerCount
    if (playerCount && (roomPanel === 'opening' || roomPanel === 'failed')) {
      return (
        <RoomOpening
          hasFailed={roomPanel === 'failed'}
          onRetry={() => handleOpenRoom(playerCount)}
          onOnePhone={handleOnePhone}
          onBack={() => handleBackToPlayerCount(playerCount)}
        />
      )
    }
    if (!newGameScreen || !setupRoom) return renderHome()
    return (
      <SetupRoom
        key={setupRoom.code}
        room={setupRoom}
        isLobbyOpen={roomPanel === 'lobby'}
        onOpenLobby={() => setRoomPanel('lobby')}
        onContinue={() => setRoomPanel(null)}
        onBack={() =>
          newGameScreen.type === 'new_game_script'
            ? handleBackToPlayerCount(setupRoom.playerCount)
            : setRoomPanel(null)
        }
        onOnePhone={handleOnePhone}
        onNewRoom={() => {
          updateHostRoom(null)
          void handleOpenRoom(setupRoom.playerCount)
        }}
      >
        {renderHome()}
      </SetupRoom>
    )
  }

  return (
    <div className='relative'>
      {renderNewGameRoom()}
      {/* Only on the home page: the choice is saved and applies everywhere. */}
      {!newGameScreen && (
        <div className='fixed top-4 right-4 z-50'>
          <LanguagePicker variant='floating' />
        </div>
      )}
    </div>
  )
}

export default App
