import { useMemo, useState } from 'react'
import { resolveStorytellerChoice } from '../../lib/engine-v2/state'
import {
  finishTurn,
  getResolution,
  getTurnStep,
  openTurn,
  pickPlayers,
  type NightPick,
  type Shown,
  type TurnStep,
} from '../../lib/engine-v2-game'
import { isMalfunctioning } from '../../lib/effects'
import {
  getRoleName,
  getRoleTranslations,
  interpolate,
  useI18n,
} from '../../lib/i18n'
import type { Translations } from '../../lib/i18n/types'
import { isEvil } from '../../lib/identity'
import { getRole } from '../../lib/roles'
import { isAlive } from '../../lib/types'
import type { Game, GameState, PlayerState } from '../../lib/types'
import { Button, Icon } from '../atoms'
import { PlayerPickerList } from '../inputs'
import {
  NightActionLayout,
  NightStepListLayout,
  type NightStep,
} from '../layouts'
import { ShownScreen } from './ShownScreen'
import { StorytellerChoiceScreen } from './StorytellerChoiceScreen'

type Props = {
  game: Game
  state: GameState
  player: PlayerState
  /** The character whose turn it is, which the player may only believe in. */
  roleId: string
  onComplete: (game: Game) => void
}

/** One player's turn at night, for every character on engine v2. */
export function TurnScreen({ game, state, player, roleId, onComplete }: Props) {
  const { t, language } = useI18n()
  const turn = useMemo(
    () => ({ playerId: player.id, roleId }),
    [player.id, roleId],
  )
  // Nothing is saved until the turn is over, so leaving starts it again.
  const [engine, setEngine] = useState(() => openTurn(game, turn))
  const [done, setDone] = useState<NightStep[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [targetIds, setTargetIds] = useState<string[]>([])

  const step = getTurnStep(game, engine, turn)
  const role = getRole(roleId)
  const malfunctioning = isMalfunctioning(player)

  const finish = (
    finalEngine: typeof engine,
    targets: string[],
    shown: Shown | null,
  ) =>
    onComplete(
      finishTurn(game, finalEngine, turn, { targetIds: targets, shown }),
    )

  const goOn = (next: typeof engine, targets = targetIds) => {
    if (!step) return
    if (!getTurnStep(game, next, turn)) {
      finish(next, targets, null)
      return
    }
    setEngine(next)
    setTargetIds(targets)
    setDone([...done, { ...describeStep(step, t), status: 'done' }])
    setIsOpen(false)
  }

  if (!step) return null

  if (!isOpen) {
    const learnsLater =
      step.type === 'choice' || (step.type === 'pick' && step.pick.learns)
    return (
      <NightStepListLayout
        icon={role?.icon ?? 'moon'}
        roleName={getRoleName(roleId, language)}
        playerName={player.name}
        isEvil={isEvil(player)}
        steps={[
          ...done,
          describeStep(step, t, malfunctioning),
          ...(learnsLater
            ? [
                {
                  id: 'later',
                  icon: 'eye' as const,
                  label: t.game.stepShowResult,
                  status: 'pending' as const,
                  audience: 'player_reveal' as const,
                },
              ]
            : []),
        ].map((item, index) => ({ ...item, id: `${index}` }))}
        onSelectStep={() => setIsOpen(true)}
      />
    )
  }

  if (step.type === 'choice') {
    return (
      <StorytellerChoiceScreen
        key={step.choice.id}
        game={game}
        state={state}
        choice={step.choice}
        onAnswer={(value) =>
          goOn(resolveStorytellerChoice(engine, step.choice.id, value))
        }
      />
    )
  }

  if (step.type === 'show') {
    return (
      <ShownScreen
        state={state}
        player={player}
        roleId={roleId}
        shown={step.shown}
        onContinue={() => finish(engine, targetIds, step.shown)}
      />
    )
  }

  if (step.pick.count === 0) {
    const look = () =>
      finish(pickPlayers(engine, turn, step.pick, []), [], {
        kind: 'grimoire',
      })
    return malfunctioning ? (
      <FalseGrimoireNote player={player} roleId={roleId} onContinue={look} />
    ) : (
      <ShownScreen
        state={state}
        player={player}
        roleId={roleId}
        shown={{ kind: 'grimoire' }}
        onContinue={look}
      />
    )
  }

  return (
    <PickScreen
      state={state}
      player={player}
      roleId={roleId}
      pick={step.pick}
      onPick={(targets) =>
        goOn(pickPlayers(engine, turn, step.pick, targets), targets)
      }
    />
  )
}

function describeStep(
  step: TurnStep,
  t: Translations,
  malfunctioning = false,
): NightStep {
  const base = { id: step.type, status: 'pending' as const }

  switch (step.type) {
    case 'pick':
      return {
        ...base,
        icon: step.pick.icon,
        label: t.game[step.pick.label],
        audience:
          step.pick.count > 0
            ? 'player_choice'
            : malfunctioning
              ? 'narrator'
              : 'player_reveal',
      }
    case 'show':
      return {
        ...base,
        icon: 'eye',
        label:
          step.shown.kind === 'role' ? t.game.stepShowRole : t.game.stepShowResult,
        audience: 'player_reveal',
      }
    case 'choice': {
      const { choice } = step
      const isRegistration = getResolution(choice, 'queue_selected_information')
      const isSetup =
        getResolution(choice, 'queue_role_signal_decoy_choice') ||
        choice.kind === 'player_selection'
      return {
        ...base,
        ...(getResolution(choice, 'set_note_selected_player')
          ? {
              icon: 'fish' as const,
              label: t.game.stepAssignRedHerring,
            }
          : isRegistration
            ? {
                icon: 'hatGlasses' as const,
                label: t.game.stepConfigurePerceptions,
              }
            : isSetup
              ? { icon: 'settings' as const, label: t.game.stepNarratorSetup }
              : {
                  icon: 'flask' as const,
                  label: t.game.stepConfigureMalfunction,
                }),
        audience: 'narrator',
      }
    }
  }
}

function PickScreen({
  state,
  player,
  roleId,
  pick,
  onPick,
}: {
  state: GameState
  player: PlayerState
  roleId: string
  pick: NightPick
  onPick: (targetIds: string[]) => void
}) {
  const { t, language } = useI18n()
  const roleT = getRoleTranslations(roleId, language)
  const [selected, setSelected] = useState<string[]>([])
  const evil = isEvil(player)

  const players = state.players.filter((candidate) => {
    if (pick.who === 'anyone') return true
    if (pick.who !== 'alive' && candidate.id === player.id) return false
    return pick.who === 'others' || isAlive(candidate)
  })

  return (
    <NightActionLayout
      player={player}
      title={pick.title ? roleT[pick.title] : t.game.choosePlayerToKill}
      description={interpolate(
        pick.prompt ? roleT[pick.prompt] : t.game.selectVictim,
        { player: player.name },
      )}
      audience='player_choice'
    >
      <div className='mb-6'>
        <PlayerPickerList
          players={players}
          selected={selected}
          onSelect={(playerId) =>
            setSelected((before) => {
              if (pick.count === 1) return [playerId]
              return before.includes(playerId)
                ? before.filter((id) => id !== playerId)
                : [...before, playerId].slice(0, pick.count)
            })
          }
          selectionCount={pick.count}
          variant={evil ? 'red' : 'blue'}
        />
      </div>
      <Button
        onClick={() => onPick(selected)}
        disabled={selected.length !== pick.count}
        fullWidth
        size='lg'
        variant={evil ? 'evil' : 'night'}
      >
        <Icon name={pick.icon} size='md' className='mr-2' />
        {t.common.confirm}
      </Button>
    </NightActionLayout>
  )
}

/** The app only knows the true Grimoire, so it stays with the Storyteller. */
function FalseGrimoireNote({
  player,
  roleId,
  onContinue,
}: {
  player: PlayerState
  roleId: string
  onContinue: () => void
}) {
  const { t, language } = useI18n()
  const roleT = getRoleTranslations(roleId, language)
  return (
    <NightActionLayout
      player={player}
      title={roleT.malfunctionTitle}
      description={roleT.malfunctionDescription}
      audience='narrator'
    >
      <Button onClick={onContinue} fullWidth size='lg' variant='evil'>
        <Icon name='check' size='md' className='mr-2' />
        {t.common.continue}
      </Button>
    </NightActionLayout>
  )
}
