import type { Shown } from '../../lib/engine-v2-game'
import { getRoleName, getRoleTranslations, useI18n } from '../../lib/i18n'
import { getRoleTeamId } from '../../lib/identity'
import { getRole } from '../../lib/roles'
import { getTeam, type TeamId } from '../../lib/teams'
import type { GameState, PlayerState } from '../../lib/types'
import { cn } from '../../lib/utils'
import { Icon } from '../atoms'
import { PlayerGrimoire } from '../items/PlayerGrimoire'
import { NumberReveal, OracleCard, VisionReveal } from '../items/OracleCard'
import { RoleCard } from '../items/RoleCard'
import { RoleRevealBadge } from '../items/RoleRevealBadge'
import { TeamBackground } from '../items/TeamBackground'
import {
  HandbackButton,
  HandbackCardLink,
  NightActionLayout,
  PlayerFacingScreen,
} from '../layouts'

type Props = {
  state: GameState
  player: PlayerState
  /** The character whose ability this is. */
  roleId: string
  shown: Shown
  onContinue: () => void
}

/** What a player sees of their own ability, on the Storyteller's phone. */
export function ShownScreen({
  state,
  player,
  roleId,
  shown,
  onContinue,
}: Props) {
  const { t, language } = useI18n()
  const roleT = getRoleTranslations(roleId, language)
  const icon = getRole(roleId)?.icon ?? 'eye'
  const nameOf = (playerId: string) =>
    state.players.find(({ id }) => id === playerId)?.name ?? t.ui.unknownPlayer

  switch (shown.kind) {
    case 'number':
    case 'yes_no': {
      const isBad = shown.kind === 'number' ? shown.value > 0 : shown.value
      const teamId: TeamId = !isBad
        ? 'townsfolk'
        : shown.kind === 'number'
          ? 'minion'
          : 'demon'
      return (
        <PlayerFacingScreen playerName={player.name}>
          <TeamBackground teamId={teamId}>
            <OracleCard
              icon={icon}
              teamId={teamId}
              title={roleT.info ?? roleT.fortuneTellerInfo}
              subtitle={getRoleName(roleId, language)}
            >
              {shown.kind === 'number' ? (
                <NumberReveal
                  value={shown.value}
                  label={roleT.evilPairsCount ?? roleT.evilNeighborsCount}
                  teamId={teamId}
                />
              ) : (
                <VisionReveal
                  players={[
                    nameOf(shown.playerIds[0]),
                    nameOf(shown.playerIds[1]),
                  ]}
                  verdict={
                    shown.value
                      ? roleT.fortuneTellerDemonDetected
                      : roleT.fortuneTellerNoDemon
                  }
                  verdictIcon={shown.value ? 'skull' : 'shield'}
                  teamId={teamId}
                />
              )}
            </OracleCard>
            <HandbackCardLink onClick={onContinue} isEvil={isBad}>
              {t.common.continue}
            </HandbackCardLink>
          </TeamBackground>
        </PlayerFacingScreen>
      )
    }

    case 'role':
    case 'role_among_two':
    case 'new_role': {
      const teamId = getRoleTeamId(getRole(shown.roleId)) ?? 'townsfolk'
      const { isEvil } = getTeam(teamId)
      const names =
        shown.kind === 'role'
          ? [nameOf(shown.playerId)]
          : shown.kind === 'role_among_two'
            ? shown.playerIds.map(nameOf)
            : []
      const title =
        shown.kind === 'role'
          ? (roleT.executedPlayerRole ?? roleT.playerRoleIs)
          : shown.kind === 'role_among_two'
            ? t.game.oneOfThemIsThe
            : t.game.yourRoleHasChanged

      return (
        <PlayerFacingScreen playerName={player.name}>
          <TeamBackground teamId={teamId}>
            <div
              className={cn(
                'text-center text-sm mb-5 max-w-sm mx-auto',
                isEvil ? 'text-red-300/80' : 'text-parchment-300/80',
              )}
            >
              <p className='uppercase tracking-widest font-semibold mb-3'>
                {title}
              </p>
              <div className='flex items-center justify-center gap-2 flex-wrap'>
                {names.map((name) => (
                  <span
                    key={name}
                    className='inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-base'
                  >
                    <Icon name='user' size='sm' />
                    <span className='font-medium'>{name}</span>
                  </span>
                ))}
              </div>
            </div>
            <RoleCard roleId={shown.roleId} />
            <HandbackCardLink onClick={onContinue} isEvil={isEvil}>
              {t.common.continue}
            </HandbackCardLink>
          </TeamBackground>
        </PlayerFacingScreen>
      )
    }

    case 'grimoire':
      return (
        <PlayerFacingScreen playerName={player.name}>
          <NightActionLayout
            player={player}
            title={roleT.grimoireTitle}
            description={roleT.grimoireDescription}
          >
            <div className='mb-6'>
              <PlayerGrimoire
                state={state}
                summaryTitle={roleT.grimoireSummary}
              />
            </div>
            <HandbackButton
              onClick={onContinue}
              fullWidth
              size='lg'
              variant='evil'
            >
              <Icon name='check' size='md' className='mr-2' />
              {t.common.continue}
            </HandbackButton>
          </NightActionLayout>
        </PlayerFacingScreen>
      )

    case 'nobody':
      return (
        <PlayerFacingScreen playerName={player.name}>
          <NightActionLayout
            player={player}
            title={
              roleT.washerwomanInfo ??
              roleT.librarianInfo ??
              roleT.investigatorInfo
            }
            description={
              roleT.noTownsfolkMessage ??
              roleT.noOutsidersMessage ??
              roleT.noMinionsMessage
            }
          >
            <RoleRevealBadge
              icon='sparkles'
              roleName={
                roleT.noTownsfolkInGame ??
                roleT.noOutsidersInGame ??
                roleT.noMinionsInGame
              }
            />
            <HandbackButton
              onClick={onContinue}
              fullWidth
              size='lg'
              variant='night'
            >
              <Icon name='check' size='md' className='mr-2' />
              {t.common.iUnderstandMyRole}
            </HandbackButton>
          </NightActionLayout>
        </PlayerFacingScreen>
      )
  }
}
