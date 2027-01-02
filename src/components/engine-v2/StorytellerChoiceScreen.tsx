import { useState } from 'react'
import {
  getResolution,
  getWinReason,
  readPacket,
  type Shown,
} from '../../lib/engine-v2-game'
import type { StorytellerChoice } from '../../lib/engine-v2/types'
import {
  getRoleName,
  getRoleTranslations,
  interpolate,
  useI18n,
} from '../../lib/i18n'
import { getRole } from '../../lib/roles'
import type { RoleDefinition } from '../../lib/roles/types'
import type { Game, GameState } from '../../lib/types'
import { Button, Icon } from '../atoms'
import { PlayerPickerList, RolePickerGrid } from '../inputs'
import { MalfunctionConfigStep, RegistrationPrompt } from '../items'
import { StepSection } from '../items/StepSection'
import { NarratorSetupLayout } from '../layouts'
import { getWinReasonText } from '../screens/GameOver'

type Props = {
  game: Game
  state: GameState
  choice: StorytellerChoice
  onAnswer: (value: string) => void
}

/** Whatever engine v2 leaves to the Storyteller, told apart by what it does. */
export function StorytellerChoiceScreen(props: Props) {
  const { game, state, choice, onAnswer } = props
  const { t, language } = useI18n()

  const roleId = choice.sourceRoleId ?? ''
  const role = getRole(roleId)
  const roleT = getRoleTranslations(roleId, language)
  const findPlayer = (playerId?: string) =>
    state.players.find(({ id }) => id === playerId)
  const source = {
    roleIcon: role?.icon ?? ('bookUser' as const),
    roleName: getRoleName(roleId, language),
    playerName: findPlayer(choice.sourcePlayerId)?.name ?? '',
  }
  const values = choice.candidatePlayerIds

  const outcome = getResolution(choice, 'resolve_game_outcome')
  if (outcome) {
    return (
      <OutcomeQuestion
        winner={outcome.winner}
        reason={getWinReasonText(
          t,
          getWinReason(outcome.winner, outcome.sourceRoleId).code,
        )}
        onAnswer={onAnswer}
      />
    )
  }

  const execution = getResolution(choice, 'resolve_special_execution')
  const executed = findPlayer(execution?.executedPlayerId)
  if (executed) {
    return (
      <RegistrationPrompt
        icon='flower'
        player={executed}
        question={t.game.virginRegisterQuestion}
        yesLabel={t.game.virginRegisterYes}
        noLabel={t.game.virginRegisterNo}
        onAnswer={(isYes) => onAnswer(String(isYes))}
      />
    )
  }

  const ability = getResolution(choice, 'use_ability')
  const shot = findPlayer(values[0])
  if (ability?.actionKind === 'slay_registered' && shot) {
    return (
      <RegistrationPrompt
        icon='crosshair'
        player={shot}
        question={t.game.slayerRegisterQuestion}
        yesLabel={t.game.slayerRegisterYes}
        noLabel={t.game.slayerRegisterNo}
        onAnswer={(isYes) => onAnswer(isYes ? shot.id : 'nobody')}
      />
    )
  }

  const impT = getRoleTranslations('imp', language)
  const death = getResolution(choice, 'kill_selected_player')
  if (death) {
    return (
      <PlayerChoice
        {...props}
        {...source}
        variant='red'
        label={interpolate(impT.deflectDescription, {
          target: findPlayer(death.intent.targetPlayerId)?.name ?? '',
        })}
      />
    )
  }
  if (ability) {
    return (
      <PlayerChoice
        {...props}
        {...source}
        variant='red'
        label={impT.selectMinionToBecome}
      />
    )
  }

  const registration = getResolution(choice, 'queue_selected_information')
  if (registration) {
    const seats = state.players.map(({ id }) => id)
    return (
      <NarratorSetupLayout
        icon={source.roleIcon}
        roleName={source.roleName}
        playerName={source.playerName}
        audience='narrator'
      >
        <h3 className='text-lg font-semibold text-parchment-100 text-center'>
          {interpolate(t.game.chooseWhatTheyLearn, {
            player: source.playerName,
          })}
        </h3>
        <p className='text-sm text-parchment-400 text-center mt-1 mb-4'>
          {t.game.chooseWhatTheyLearnHelp}
        </p>
        <div className='space-y-3'>
          {values.map((value, index) => (
            <Button
              key={value}
              onClick={() => onAnswer(value)}
              fullWidth
              size='lg'
              variant={index === 0 ? 'night' : 'secondary'}
            >
              <ShownLabel
                roleId={roleId}
                shown={readPacket(registration.packets[value], seats)}
              />
            </Button>
          ))}
        </div>
      </NarratorSetupLayout>
    )
  }

  if (getResolution(choice, 'set_note_selected_player')) {
    return (
      <PlayerChoice
        {...props}
        {...source}
        label={roleT.selectGoodPlayerAsRedHerring ?? t.game.selectTarget}
      />
    )
  }

  switch (choice.kind) {
    case 'player_selection':
      return values.every((value) => value.includes('|')) ? (
        <PairChoice {...props} {...source} />
      ) : (
        <PlayerChoice
          {...props}
          {...source}
          label={t.game.selectOtherPlayerToShow}
        />
      )
    case 'number_selection': {
      const numbers = values.map(Number)
      return (
        <MalfunctionConfigStep
          type='number'
          {...source}
          falseInfoMode='malfunction'
          numberRange={{ min: Math.min(...numbers), max: Math.max(...numbers) }}
          onComplete={(value) => onAnswer(String(value))}
        />
      )
    }
    case 'boolean_selection':
      return (
        <MalfunctionConfigStep
          type='boolean'
          {...source}
          falseInfoMode='malfunction'
          trueLabel={roleT.yesOneIsDemon}
          falseLabel={roleT.noNeitherIsDemon}
          onComplete={(value) => onAnswer(String(value))}
        />
      )
    case 'role_selection': {
      const roles = values.flatMap<RoleDefinition>(
        (value) => getRole(value) ?? [],
      )
      return getResolution(choice, 'queue_role_signal_decoy_choice') ? (
        <NarratorSetupLayout
          icon={source.roleIcon}
          roleName={source.roleName}
          playerName={source.playerName}
          audience='narrator'
        >
          <StepSection step={1} label={t.game.selectWhichRoleToShow}>
            <RolePickerGrid
              roles={roles}
              state={state}
              selected={[]}
              onSelect={onAnswer}
              selectionCount={1}
              colorMode='team'
            />
          </StepSection>
        </NarratorSetupLayout>
      ) : (
        <MalfunctionConfigStep
          type='role'
          {...source}
          falseInfoMode='malfunction'
          game={game}
          state={state}
          roles={roles}
          onComplete={onAnswer}
        />
      )
    }
  }
}

type SourceProps = {
  roleIcon: RoleDefinition['icon']
  roleName: string
  playerName: string
}

function PlayerChoice({
  state,
  choice,
  onAnswer,
  roleIcon,
  roleName,
  playerName,
  label,
  variant = 'blue',
}: Props & SourceProps & { label: string; variant?: 'blue' | 'red' }) {
  const { t } = useI18n()
  const [selected, setSelected] = useState<string | null>(null)

  return (
    <NarratorSetupLayout
      icon={roleIcon}
      roleName={roleName}
      playerName={playerName}
      audience='narrator'
      onShowToPlayer={() => selected && onAnswer(selected)}
      showToPlayerDisabled={!selected}
      showToPlayerLabel={t.common.confirm}
    >
      <StepSection step={1} label={label}>
        <PlayerPickerList
          players={state.players.filter(({ id }) =>
            choice.candidatePlayerIds.includes(id),
          )}
          selected={selected ? [selected] : []}
          onSelect={setSelected}
          selectionCount={1}
          variant={variant}
        />
      </StepSection>
    </NarratorSetupLayout>
  )
}

/** The engine offers every pair, so two players are picked and matched. */
function PairChoice({
  state,
  choice,
  onAnswer,
  roleIcon,
  roleName,
  playerName,
}: Props & SourceProps) {
  const { t } = useI18n()
  const [selected, setSelected] = useState<string[]>([])
  const pairs = choice.candidatePlayerIds.map((value) => value.split('|'))
  const answer = pairs.find(
    (pair) =>
      selected.length === 2 && pair.every((id) => selected.includes(id)),
  )

  return (
    <NarratorSetupLayout
      icon={roleIcon}
      roleName={roleName}
      playerName={playerName}
      audience='narrator'
      falseInfoMode='malfunction'
      onShowToPlayer={() => answer && onAnswer(answer.join('|'))}
      showToPlayerDisabled={!answer}
      showToPlayerLabel={t.common.confirm}
    >
      <StepSection
        step={1}
        label={t.game.selectTwoPlayers}
        count={{ current: selected.length, max: 2 }}
      >
        <PlayerPickerList
          players={state.players.filter(({ id }) => pairs.flat().includes(id))}
          selected={selected}
          onSelect={(id) =>
            setSelected((before) =>
              before.includes(id)
                ? before.filter((other) => other !== id)
                : [...before, id].slice(0, 2),
            )
          }
          selectionCount={2}
        />
      </StepSection>
    </NarratorSetupLayout>
  )
}

/** One of the things a player could be told, in a few words. */
function ShownLabel({ roleId, shown }: { roleId: string; shown: Shown }) {
  const { t, language } = useI18n()
  const roleT = getRoleTranslations(roleId, language)
  switch (shown.kind) {
    case 'number':
      return <>{shown.value}</>
    case 'yes_no':
      return (
        <>{shown.value ? roleT.yesOneIsDemon : roleT.noNeitherIsDemon}</>
      )
    case 'nobody':
    case 'grimoire':
      return <>{t.game.nightPrepNoTarget}</>
    default:
      return <>{getRoleName(shown.roleId, language)}</>
  }
}

function OutcomeQuestion({
  winner,
  reason,
  onAnswer,
}: {
  winner: 'townsfolk' | 'demon'
  reason: string
  onAnswer: (value: string) => void
}) {
  const { t } = useI18n()
  const isGoodWin = winner === 'townsfolk'

  return (
    <div className='min-h-app bg-gradient-to-b from-indigo-950 via-grimoire-purple to-grimoire-darker flex flex-col p-6'>
      <div className='max-w-sm w-full m-auto text-center'>
        <div className='w-16 h-16 mx-auto rounded-full bg-amber-500/10 border border-amber-400/30 flex items-center justify-center mb-4'>
          <Icon
            name='trophy'
            size='2xl'
            className={isGoodWin ? 'text-amber-400' : 'text-red-400'}
          />
        </div>
        <h2 className='font-tarot text-xl text-parchment-100 tracking-wider'>
          {t.game.endGameQuestion}
        </h2>
        <p className='mt-2 mb-6 text-sm text-parchment-300'>
          {isGoodWin ? t.game.goodWins : t.game.evilWins} {reason}
        </p>
        <div className='space-y-3'>
          <Button
            onClick={() => onAnswer('true')}
            fullWidth
            size='lg'
            variant={isGoodWin ? 'night' : 'evil'}
          >
            {t.game.endGame}
          </Button>
          <Button
            onClick={() => onAnswer('false')}
            fullWidth
            size='lg'
            variant='secondary'
          >
            {t.game.playOn}
          </Button>
        </div>
      </div>
    </div>
  )
}
