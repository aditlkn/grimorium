import { useState, useMemo, useCallback, useEffect, useRef } from 'react'
import { ROLES } from '../../lib/roles'
import { RoleDefinition, RoleId } from '../../lib/roles/types'
import { Language } from '../../lib/i18n/types'
import {
  ScriptId,
  getScript,
  getRecommendedDistribution,
  applyDistributionModifiers,
} from '../../lib/scripts'
import {
  GeneratedPool,
  GeneratorPreset,
} from '../../lib/scripts/types'
import {
  generateRolePools,
  selectPresetPools,
} from '../../lib/scripts/generator'
import { addDrunkCover, canBeDrunk } from '../../lib/scripts/drunk'
import { getRoleTeamId } from '../../lib/identity'
import { getTeam, TeamId } from '../../lib/teams'
import {
  useI18n,
  interpolate,
  getRoleName,
} from '../../lib/i18n'
import {
  Button,
  Icon,
  Dialog,
  DialogBody,
  DialogContent,
  DialogTitle,
} from '../atoms'
import { RoleCard } from '../items/RoleCard'
import { ScreenFooter } from '../layouts/ScreenFooter'
import { SetupHeader } from '../layouts/SetupHeader'
import { cn } from '../../lib/utils'

type Props = {
  players: string[]
  scriptId: ScriptId
  initialSelectedRoles?: string[]
  onNext: (selectedRoles: string[]) => void
  onManualAssign: (selectedRoles: string[]) => void
  onBack: () => void
}

const TEAM_ORDER: TeamId[] = ['demon', 'minion', 'outsider', 'townsfolk']

type SelectionMode = 'generate' | 'manual'

export function RoleSelection({
  players,
  scriptId,
  initialSelectedRoles = [],
  onNext,
  onManualAssign,
  onBack,
}: Props) {
  const { t, language } = useI18n()
  const script = getScript(scriptId) ?? getScript('custom')!
  const isCustomMode = !script.enforceDistribution

  // ── State ──────────────────────────────────────────────────────────
  const [roleCounts, setRoleCounts] = useState<Record<string, number>>(() => {
    const counts: Record<string, number> = {}
    for (const roleId of initialSelectedRoles) {
      counts[roleId] = (counts[roleId] ?? 0) + 1
    }
    return counts
  })
  const [mode, setMode] = useState<SelectionMode>(
    // Coming back with roles already picked: show them.
    isCustomMode || initialSelectedRoles.length > 0 ? 'manual' : 'generate',
  )
  const [selectedPreset, setSelectedPreset] =
    useState<GeneratorPreset>('interesting')
  const [presetPools, setPresetPools] = useState<Record<
    GeneratorPreset,
    GeneratedPool
  > | null>(null)
  const [appliedToast, setAppliedToast] = useState<{
    preset: string
    count: number
  } | null>(null)
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const totalRoles = Object.values(roleCounts).reduce((a, b) => a + b, 0)
  // The Drunk isn't dealt, so an extra Townsfolk is picked in their place.
  const hasDrunk = (roleCounts.drunk ?? 0) > 0
  const requiredRoles = players.length + (hasDrunk ? 1 : 0)

  const generatePresetPools = useCallback(() => {
    const pools = selectPresetPools(generateRolePools(script, players.length))
    if (!pools) {
      setPresetPools(null)
      return
    }
    const withCover = (pool: GeneratedPool): GeneratedPool => ({
      ...pool,
      roles: addDrunkCover(pool.roles, script.roles),
    })
    setPresetPools({
      simple: withCover(pools.simple),
      interesting: withCover(pools.interesting),
      chaotic: withCover(pools.chaotic),
    })
  }, [script, players.length])

  // Auto-generate pools when entering generate mode
  useEffect(() => {
    if (mode === 'generate' && !presetPools && !isCustomMode) {
      generatePresetPools()
    }
  }, [mode, presetPools, isCustomMode, generatePresetPools])

  // ── Computed ───────────────────────────────────────────────────────

  // Recommended distribution, adjusted for selected roles with modifiers
  const recommended = useMemo(() => {
    const base = getRecommendedDistribution(players.length)
    if (!base) return null
    const modifiers = Object.entries(roleCounts).flatMap(
      ([roleId, count]) => {
        const role = ROLES[roleId as keyof typeof ROLES]
        return Array(count).fill(role?.distributionModifier) as (
          | Partial<Record<TeamId, number>>
          | undefined
        )[]
      },
    )
    const adjusted = applyDistributionModifiers(base, modifiers)
    return hasDrunk
      ? { ...adjusted, townsfolk: adjusted.townsfolk + 1 }
      : adjusted
  }, [players.length, roleCounts, hasDrunk])

  // Roles for this script, grouped by team
  const rolesByTeam = useMemo(() => {
    const result: Record<TeamId, RoleDefinition[]> = {
      townsfolk: [],
      outsider: [],
      minion: [],
      demon: [],
    }
    for (const roleId of script.roles) {
      const role = ROLES[roleId]
      if (role) {
        result[getRoleTeamId(role) ?? 'townsfolk'].push(role)
      }
    }
    return result
  }, [script.roles])

  // Count currently selected roles per team
  const teamCounts = useMemo(() => {
    const counts: Record<TeamId, number> = {
      townsfolk: 0,
      outsider: 0,
      minion: 0,
      demon: 0,
    }
    for (const [roleId, count] of Object.entries(roleCounts)) {
      const role = ROLES[roleId as keyof typeof ROLES]
      if (role) {
        counts[getRoleTeamId(role) ?? 'townsfolk'] += count
      }
    }
    return counts
  }, [roleCounts])

  const demonCount = teamCounts.demon
  const hasReachedPlayerCap = totalRoles >= requiredRoles

  // ── Handlers ───────────────────────────────────────────────────────

  const toggleRole = (roleId: string) => {
    const current = roleCounts[roleId] ?? 0
    if (current === 0) {
      if (hasReachedPlayerCap) return
      setRoleCounts({ ...roleCounts, [roleId]: 1 })
    } else {
      const newCounts = { ...roleCounts }
      delete newCounts[roleId]
      setRoleCounts(newCounts)
    }
  }

  const incrementRole = (roleId: string) => {
    // There's only ever one Drunk.
    if (hasReachedPlayerCap || roleId === 'drunk') return
    setRoleCounts({
      ...roleCounts,
      [roleId]: (roleCounts[roleId] ?? 0) + 1,
    })
  }

  const decrementRole = (roleId: string) => {
    const current = roleCounts[roleId] ?? 0
    if (current > 1) {
      setRoleCounts({ ...roleCounts, [roleId]: current - 1 })
    } else if (current === 1) {
      const newCounts = { ...roleCounts }
      delete newCounts[roleId]
      setRoleCounts(newCounts)
    }
  }

  const applyGeneratedPool = (pool: GeneratedPool, presetName: string) => {
    const newCounts: Record<string, number> = {}
    for (const roleId of pool.roles) {
      newCounts[roleId] = (newCounts[roleId] ?? 0) + 1
    }
    setRoleCounts(newCounts)
    setMode('manual')

    // Show toast
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current)
    setAppliedToast({ preset: presetName, count: pool.roles.length })
    toastTimeoutRef.current = setTimeout(() => setAppliedToast(null), 3000)
  }

  // Every seat is filled, but the mix can't be played.
  const poolProblem = !hasReachedPlayerCap
    ? null
    : demonCount < 1
      ? t.newGame.needAtLeastDemon
      : hasDrunk && !Object.keys(roleCounts).some(canBeDrunk)
        ? t.newGame.needTownsfolkForDrunk
        : null
  const canProceed = totalRoles === requiredRoles && !poolProblem

  const proceed = (next: Props['onNext']) => {
    if (!canProceed) return
    next(
      Object.entries(roleCounts).flatMap(([roleId, count]) =>
        Array.from({ length: count }, () => roleId),
      ),
    )
  }

  // ── Render ─────────────────────────────────────────────────────────

  return (
    <div className='min-h-app bg-gradient-to-b from-grimoire-purple via-grimoire-dark to-grimoire-darker flex flex-col'>
      <SetupHeader title={t.newGame.step2Title} step={2} onBack={onBack} />

      {/* Mode Switcher (script-based only) */}
      {!isCustomMode && (
        <div className='px-4 py-2.5 bg-white/[0.03] border-b border-white/10'>
          <div className='max-w-lg mx-auto'>
            <div className='flex rounded-lg bg-white/5 p-1 gap-1'>
              <button
                type='button'
                onClick={() => setMode('generate')}
                className={cn(
                  'flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-xs font-medium tracking-wide uppercase transition-all',
                  mode === 'generate'
                    ? 'bg-mystic-gold/20 text-mystic-gold shadow-sm border border-mystic-gold/30'
                    : 'text-parchment-500 hover:text-parchment-300 border border-transparent',
                )}
              >
                <Icon name='dices' size='sm' />
                {t.scripts.generate}
              </button>
              <button
                type='button'
                onClick={() => setMode('manual')}
                className={cn(
                  'flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-xs font-medium tracking-wide uppercase transition-all',
                  mode === 'manual'
                    ? 'bg-mystic-gold/20 text-mystic-gold shadow-sm border border-mystic-gold/30'
                    : 'text-parchment-500 hover:text-parchment-300 border border-transparent',
                )}
              >
                <Icon name='settings' size='sm' />
                {t.scripts.manual}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Distribution Tracker (manual mode) */}
      {mode === 'manual' && recommended && (
        <DistributionTracker
          recommended={recommended}
          teamCounts={teamCounts}
          allSeatsFilled={hasReachedPlayerCap}
        />
      )}

      {mode === 'manual' && hasDrunk && (
        <div className='px-4 py-2 bg-white/[0.03] border-b border-white/10'>
          <p className='max-w-lg mx-auto flex items-start gap-2 text-xs leading-relaxed text-parchment-300'>
            <Icon
              name='beer'
              size='sm'
              className='shrink-0 mt-0.5 text-mystic-gold/80'
            />
            {t.newGame.drunkExtraInfo}
          </p>
        </div>
      )}

      {/* Content */}
      <div data-role-scroller className='flex-1 overflow-y-auto relative'>
        {/* Applied toast */}
        {appliedToast && (
          <div className='sticky top-0 z-20 px-4 pt-2 pb-0 animate-toast-in'>
            <div className='max-w-lg mx-auto'>
              <div className='bg-green-500/15 border border-green-400/30 rounded-lg px-3 py-2 flex items-center gap-2 backdrop-blur-sm'>
                <div className='w-5 h-5 rounded-full bg-green-400/20 flex items-center justify-center flex-shrink-0'>
                  <Icon name='check' size='xs' className='text-green-300' />
                </div>
                <span className='text-green-200 text-xs font-medium'>
                  {interpolate(t.scripts.presetApplied, {
                    preset: appliedToast.preset,
                  })}
                  {' \u2014 '}
                  {interpolate(t.scripts.rolesSelected, {
                    count: appliedToast.count,
                  })}
                </span>
              </div>
            </div>
          </div>
        )}

        {mode === 'generate' ? (
          <GenerateView
            presetPools={presetPools}
            selectedPreset={selectedPreset}
            onSelectPreset={setSelectedPreset}
            onApply={applyGeneratedPool}
            onRegenerate={generatePresetPools}
            language={language}
          />
        ) : (
          <ManualRoleGrid
            rolesByTeam={rolesByTeam}
            roleCounts={roleCounts}
            teamCounts={teamCounts}
            recommended={recommended}
            isCustomMode={isCustomMode}
            language={language}
            onToggle={toggleRole}
            onIncrement={incrementRole}
            onDecrement={decrementRole}
            hasReachedPlayerCap={hasReachedPlayerCap}
          />
        )}
      </div>

      {/* Footer: progress until the pool is ready, then the actions.
          While generating, "Use this pool" is the action, so no progress. */}
      {canProceed ? (
        <ScreenFooter>
          <div className='flex flex-col gap-2 animate-toast-in motion-reduce:animate-none'>
            <Button
              onClick={() => proceed(onNext)}
              fullWidth
              variant='gold'
              className='px-3'
            >
              {t.newGame.nextAssignRoles}
              <Icon name='arrowRight' size='sm' className='shrink-0' />
            </Button>
            <Button
              onClick={() => proceed(onManualAssign)}
              fullWidth
              variant='ghost'
              className='h-11 px-3 text-parchment-300'
            >
              <Icon name='bookUser' size='sm' className='shrink-0' />
              {t.newGame.assignInGrimoire}
            </Button>
          </div>
        </ScreenFooter>
      ) : (
        mode === 'manual' && (
          <SelectionProgress
            count={totalRoles}
            total={requiredRoles}
            problem={poolProblem}
          />
        )
      )}
    </div>
  )
}

// ============================================================================
// SELECTION PROGRESS (slim footer while roles are still being picked)
// ============================================================================

type SelectionProgressProps = {
  count: number
  total: number
  /** Every seat is filled but they can't go on: say why. */
  problem: string | null
}

function SelectionProgress({
  count,
  total,
  problem,
}: SelectionProgressProps) {
  const { t } = useI18n()
  return (
    <div className='bg-grimoire-dark/95 border-t border-white/10 px-4 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]'>
      <div className='max-w-lg mx-auto flex items-center gap-3'>
        <p
          role='status'
          className={cn(
            'shrink-0 text-xs tabular-nums',
            problem ? 'text-amber-400' : 'text-parchment-400',
          )}
        >
          {problem ??
            interpolate(t.newGame.selectedOfTotal, { count, total })}
        </p>
        <div
          aria-hidden='true'
          className='flex-1 h-1 rounded-full bg-white/10 overflow-hidden'
        >
          <div
            className={cn(
              'h-full origin-left transition-transform duration-300 motion-reduce:transition-none',
              problem ? 'bg-amber-400' : 'bg-mystic-gold/70',
            )}
            style={{ transform: `scaleX(${Math.min(1, count / total)})` }}
          />
        </div>
      </div>
    </div>
  )
}

/** Whether a team's count departs from the recommended split. Falling short
 *  only counts once every seat is filled; before that they're still picking. */
function isOffSplit(count: number, target: number, allSeatsFilled: boolean) {
  return count > target || (allSeatsFilled && count < target)
}

// ============================================================================
// DISTRIBUTION TRACKER (compact, always visible in manual mode)
// ============================================================================

type DistributionTrackerProps = {
  recommended: Record<TeamId, number>
  teamCounts: Record<TeamId, number>
  allSeatsFilled: boolean
}

function DistributionTracker({
  recommended,
  teamCounts,
  allSeatsFilled,
}: DistributionTrackerProps) {
  return (
    <div className='bg-white/[0.03] border-b border-white/10'>
      <div className='max-w-lg mx-auto flex items-center justify-around py-2 px-4'>
        {TEAM_ORDER.map((teamId) => {
          const team = getTeam(teamId)
          const target = recommended[teamId]
          const current = teamCounts[teamId]
          const isMatch = current === target
          const isOff = isOffSplit(current, target, allSeatsFilled)

          return (
            <div key={teamId} className='flex items-center gap-1.5'>
              <Icon
                name={team.icon}
                size='sm'
                className={cn(
                  'transition-colors',
                  isMatch
                    ? 'text-green-400'
                    : isOff
                      ? 'text-amber-400'
                      : team.colors.text,
                )}
              />
              <span
                className={cn(
                  'text-sm font-bold tabular-nums transition-colors',
                  isMatch
                    ? 'text-green-400'
                    : isOff
                      ? 'text-amber-400'
                      : current > 0
                        ? 'text-parchment-200'
                        : 'text-parchment-500',
                )}
              >
                {current}/{target}
              </span>
              {isMatch && (
                <Icon name='check' size='xs' className='text-green-400' />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ============================================================================
// GENERATE VIEW (preset tabs + role display)
// ============================================================================

const PRESET_CONFIG: {
  id: GeneratorPreset
  icon: 'sparkles' | 'dices' | 'flameKindling'
  color: string
  activeColor: string
  borderColor: string
  bgColor: string
  glowColor: string
}[] = [
  {
    id: 'simple',
    icon: 'sparkles',
    color: 'text-blue-400/60',
    activeColor: 'text-blue-300',
    borderColor: 'border-blue-400/40',
    bgColor: 'bg-blue-500/15',
    glowColor: 'rgba(96, 165, 250, 0.12)',
  },
  {
    id: 'interesting',
    icon: 'dices',
    color: 'text-mystic-gold/60',
    activeColor: 'text-mystic-gold',
    borderColor: 'border-mystic-gold/40',
    bgColor: 'bg-mystic-gold/15',
    glowColor: 'rgba(212, 175, 55, 0.12)',
  },
  {
    id: 'chaotic',
    icon: 'flameKindling',
    color: 'text-red-400/60',
    activeColor: 'text-red-400',
    borderColor: 'border-red-500/40',
    bgColor: 'bg-red-500/15',
    glowColor: 'rgba(239, 68, 68, 0.12)',
  },
]

type GenerateViewProps = {
  presetPools: Record<GeneratorPreset, GeneratedPool> | null
  selectedPreset: GeneratorPreset
  onSelectPreset: (preset: GeneratorPreset) => void
  onApply: (pool: GeneratedPool, presetName: string) => void
  onRegenerate: () => void
  language: Language
}

function GenerateView({
  presetPools,
  selectedPreset,
  onSelectPreset,
  onApply,
  onRegenerate,
  language,
}: GenerateViewProps) {
  const { t } = useI18n()

  const activeConfig = PRESET_CONFIG.find((p) => p.id === selectedPreset)!
  const activePool = presetPools?.[selectedPreset]
  const presetName =
    t.scripts[selectedPreset as keyof typeof t.scripts] ?? selectedPreset

  // Group roles of active pool by team
  const poolRolesByTeam = useMemo(() => {
    if (!activePool) return null
    const groups: Record<TeamId, RoleId[]> = {
      townsfolk: [],
      outsider: [],
      minion: [],
      demon: [],
    }
    for (const roleId of activePool.roles) {
      const role = ROLES[roleId]
      if (role) {
        groups[getRoleTeamId(role) ?? 'townsfolk'].push(roleId)
      }
    }
    return groups
  }, [activePool])

  return (
    <div className='px-4 py-4 max-w-lg mx-auto w-full'>
      {/* Preset Tabs */}
      <div className='flex gap-2 mb-4'>
        {PRESET_CONFIG.map((preset) => {
          const isActive = selectedPreset === preset.id
          const name =
            t.scripts[preset.id as keyof typeof t.scripts] ?? preset.id
          const desc =
            t.scripts[
              `${preset.id}Description` as keyof typeof t.scripts
            ] ?? ''

          return (
            <button
              key={preset.id}
              type='button'
              onClick={() => onSelectPreset(preset.id)}
              className={cn(
                'flex-1 flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border-2 transition-all',
                isActive
                  ? cn(preset.borderColor, preset.bgColor)
                  : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]',
              )}
              style={
                isActive
                  ? { boxShadow: `0 0 20px ${preset.glowColor}` }
                  : undefined
              }
            >
              <Icon
                name={preset.icon}
                size='md'
                className={isActive ? preset.activeColor : preset.color}
              />
              <span
                className={cn(
                  'text-[11px] font-tarot tracking-wider uppercase leading-tight',
                  isActive ? preset.activeColor : 'text-parchment-400',
                )}
              >
                {name}
              </span>
              <span className='text-[10px] text-parchment-500 leading-tight text-center hidden min-[380px]:block'>
                {desc}
              </span>
            </button>
          )
        })}
      </div>

      {/* Active Preset Content */}
      {presetPools && activePool && poolRolesByTeam ? (
        <div
          className={cn(
            'rounded-xl border-2 overflow-hidden',
            activeConfig.borderColor,
          )}
          style={{ boxShadow: `0 0 16px ${activeConfig.glowColor}` }}
        >
          {/* Chaos score header */}
          <div
            className={cn(
              'px-4 py-2.5 flex items-center justify-between',
              activeConfig.bgColor,
            )}
          >
            <span
              className={cn(
                'text-sm font-tarot tracking-wider uppercase',
                activeConfig.activeColor,
              )}
            >
              {presetName}
            </span>
            <div className='flex items-center gap-1.5'>
              <span className='text-[10px] text-parchment-500 uppercase tracking-wider'>
                {t.scripts.chaos}
              </span>
              <span
                className={cn(
                  'text-sm font-bold tabular-nums',
                  activeConfig.activeColor,
                )}
              >
                {activePool.totalChaos}
              </span>
            </div>
          </div>

          {/* Role pills grouped by team */}
          <div className='px-4 py-3 space-y-2'>
            {TEAM_ORDER.map((teamId) => {
              const roles = poolRolesByTeam[teamId]
              if (roles.length === 0) return null
              const team = getTeam(teamId)

              return (
                <div key={teamId} className='flex flex-wrap gap-1.5'>
                  {roles.map((roleId, i) => (
                    <span
                      key={`${roleId}-${i}`}
                      className={cn(
                        'inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] border font-medium',
                        team.colors.badge,
                        team.colors.badgeText,
                      )}
                    >
                      <Icon name={ROLES[roleId].icon} size='xs' />
                      {getRoleName(roleId, language)}
                    </span>
                  ))}
                </div>
              )
            })}
          </div>

          {/* Use This Pool button */}
          <div className='px-4 pb-3'>
            <button
              onClick={() =>
                onApply(activePool, String(presetName))
              }
              className={cn(
                'w-full rounded-lg border-2 py-2.5 text-sm font-tarot tracking-wider uppercase transition-all',
                'hover:bg-white/5 active:scale-[0.98]',
                activeConfig.borderColor,
                activeConfig.activeColor,
              )}
            >
              {t.scripts.useThisPool}
            </button>
          </div>
        </div>
      ) : (
        <div className='text-center py-8 text-parchment-500 text-sm'>...</div>
      )}

      {/* Regenerate button */}
      {presetPools && (
        <button
          onClick={onRegenerate}
          className='w-full flex items-center justify-center gap-2 py-3 mt-3 text-xs text-parchment-400 hover:text-parchment-200 transition-colors'
        >
          <Icon name='shuffle' size='sm' />
          {t.scripts.regenerate}
        </button>
      )}
    </div>
  )
}

// ============================================================================
// MANUAL ROLE GRID (with sticky team section headers)
// ============================================================================

type ManualRoleGridProps = {
  rolesByTeam: Record<TeamId, RoleDefinition[]>
  roleCounts: Record<string, number>
  teamCounts: Record<TeamId, number>
  recommended: Record<TeamId, number> | null
  isCustomMode: boolean
  language: Language
  onToggle: (roleId: string) => void
  onIncrement: (roleId: string) => void
  onDecrement: (roleId: string) => void
  hasReachedPlayerCap: boolean
}

function ManualRoleGrid({
  rolesByTeam,
  roleCounts,
  teamCounts,
  recommended,
  isCustomMode,
  language,
  onToggle,
  onIncrement,
  onDecrement,
  hasReachedPlayerCap,
}: ManualRoleGridProps) {
  const { t } = useI18n()
  // Kept after closing, so the card doesn't vanish mid-animation.
  const [infoRoleId, setInfoRoleId] = useState<string | null>(null)
  const [isInfoOpen, setIsInfoOpen] = useState(false)

  const showInfo = (roleId: string) => {
    setInfoRoleId(roleId)
    setIsInfoOpen(true)
  }

  return (
    <>
      {TEAM_ORDER.map((teamId) => {
        const roles = rolesByTeam[teamId]
        if (roles.length === 0) return null

        return (
          <TeamSection
            key={teamId}
            teamId={teamId}
            roles={roles}
            roleCounts={roleCounts}
            teamCount={teamCounts[teamId]}
            recommendedCount={recommended?.[teamId] ?? null}
            isCustomMode={isCustomMode}
            language={language}
            onToggle={onToggle}
            onIncrement={onIncrement}
            onShowInfo={showInfo}
            onDecrement={onDecrement}
            hasReachedPlayerCap={hasReachedPlayerCap}
          />
        )
      })}
      <Dialog open={isInfoOpen} onOpenChange={setIsInfoOpen}>
        <DialogContent className='sm:mx-auto' aria-describedby={undefined}>
          {infoRoleId && (
            <>
              <DialogTitle className='sr-only'>
                {interpolate(t.newGame.aboutRole, {
                  role: getRoleName(infoRoleId, language),
                })}
              </DialogTitle>
              <DialogBody className='pt-6'>
                <RoleCard roleId={infoRoleId} />
              </DialogBody>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

// ============================================================================
// TEAM SECTION (sticky header + role card grid)
// ============================================================================

type TeamSectionProps = {
  teamId: TeamId
  roles: RoleDefinition[]
  roleCounts: Record<string, number>
  teamCount: number
  recommendedCount: number | null
  isCustomMode: boolean
  language: Language
  onToggle: (roleId: string) => void
  onShowInfo: (roleId: string) => void
  onIncrement: (roleId: string) => void
  onDecrement: (roleId: string) => void
  hasReachedPlayerCap: boolean
}

function TeamSection({
  teamId,
  roles,
  roleCounts,
  teamCount,
  recommendedCount,
  isCustomMode,
  language,
  onToggle,
  onShowInfo,
  onIncrement,
  onDecrement,
  hasReachedPlayerCap,
}: TeamSectionProps) {
  const { t } = useI18n()
  const team = getTeam(teamId)

  const getTeamName = (tid: string) => {
    const key = tid as keyof typeof t.teams
    return t.teams[key]?.name ?? tid
  }

  // Custom scripts don't enforce the split, so their sections never "finish".
  const isComplete =
    !isCustomMode && recommendedCount !== null && teamCount === recommendedCount
  const isOff =
    recommendedCount !== null &&
    isOffSplit(teamCount, recommendedCount, hasReachedPlayerCap)

  const [isOpen, setIsOpen] = useState(!isComplete)
  const sectionRef = useRef<HTMLElement>(null)

  // Close once the team is complete, after a beat so the pick is seen to
  // register. Reopen if it stops being complete: a role was removed, or
  // another pick (like the Baron) changed the target.
  useEffect(() => {
    if (!isComplete) {
      setIsOpen(true)
      return
    }
    const timer = setTimeout(() => {
      // If they'd scrolled into this section, bring its header back into
      // view, or closing it would drop them somewhere further down the list.
      const section = sectionRef.current
      const scroller = section?.closest('[data-role-scroller]')
      if (section && scroller) {
        const above =
          section.getBoundingClientRect().top -
          scroller.getBoundingClientRect().top
        if (above < 0) scroller.scrollTop += above
      }
      setIsOpen(false)
    }, 450)
    return () => clearTimeout(timer)
  }, [isComplete])

  const picks = roles
    .filter((role) => roleCounts[role.id] > 0)
    .map((role) => {
      const name = getRoleName(role.id, language)
      const count = roleCounts[role.id]
      return count > 1 ? `${name} ×${count}` : name
    })
    .join(', ')

  return (
    <section ref={sectionRef}>
      {/* Sticky Team Header */}
      <h2 className='sticky top-0 z-[5] bg-grimoire-dark/95 backdrop-blur-sm border-b border-white/[0.06]'>
        <button
          type='button'
          onClick={() => setIsOpen((open) => !open)}
          aria-expanded={isOpen}
          className='w-full px-4 py-2 min-h-11 touch-manipulation'
        >
          <span className='max-w-lg mx-auto flex items-center gap-x-2 gap-y-1 max-[369px]:flex-wrap'>
            <Icon
              name={team.icon}
              size='sm'
              className={cn('shrink-0', team.colors.text)}
            />
            <span
              className={cn(
                'shrink-0 text-xs font-tarot tracking-wider uppercase',
                team.colors.text,
              )}
            >
              {getTeamName(teamId)}
            </span>
            <span className='flex-1 min-w-0 text-left text-xs leading-relaxed text-parchment-400 max-[369px]:order-last max-[369px]:basis-full max-[369px]:empty:hidden'>
              {!isOpen && picks}
            </span>
            <span
              className={cn(
                'ml-auto shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums',
                isOff
                  ? 'bg-amber-400/15 text-amber-300'
                  : isComplete
                    ? 'bg-green-400/15 text-green-300'
                    : 'bg-white/10 text-parchment-300',
              )}
            >
              {teamCount}
              {recommendedCount !== null && `/${recommendedCount}`}
            </span>
            <Icon
              name='chevronDown'
              size='sm'
              className={cn(
                'shrink-0 text-parchment-500 transition-transform duration-200 motion-reduce:transition-none',
                isOpen && 'rotate-180',
              )}
            />
          </span>
        </button>
      </h2>

      {/* Role Grid. Hidden rather than unmounted, so closing can animate. */}
      <div
        className={cn(
          'grid transition-[grid-template-rows,visibility] duration-200 motion-reduce:transition-none',
          isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr] invisible',
        )}
      >
        <div className='min-h-0 overflow-hidden'>
          <div className='px-3 pt-3 pb-4'>
            <div className='max-w-lg mx-auto grid grid-cols-1 min-[370px]:grid-cols-2 gap-2 items-start'>
              {roles.map((role) => (
                <RoleTile
                  key={role.id}
                  role={role}
                  name={getRoleName(role.id, language)}
                  team={team}
                  count={roleCounts[role.id] ?? 0}
                  isCustomMode={isCustomMode}
                  onToggle={() => onToggle(role.id)}
                  onShowInfo={() => onShowInfo(role.id)}
                  onIncrement={() => onIncrement(role.id)}
                  onDecrement={() => onDecrement(role.id)}
                  canAdd={
                    !hasReachedPlayerCap || (roleCounts[role.id] ?? 0) > 0
                  }
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

// ============================================================================
// ROLE TILE (tap to select, info button opens the full character card)
// ============================================================================

type RoleTileProps = {
  role: RoleDefinition
  name: string
  team: ReturnType<typeof getTeam>
  count: number
  isCustomMode: boolean
  onToggle: () => void
  onShowInfo: () => void
  onIncrement: () => void
  onDecrement: () => void
  canAdd: boolean
}

function RoleTile({
  role,
  name,
  team,
  count,
  isCustomMode,
  onToggle,
  onShowInfo,
  onIncrement,
  onDecrement,
  canAdd,
}: RoleTileProps) {
  const { t } = useI18n()
  const isSelected = count > 0
  const isBlocked = !isSelected && !canAdd

  return (
    <div
      className={cn(
        'rounded-xl border transition-colors min-w-0',
        isSelected
          ? cn(team.colors.cardBorder, 'bg-white/10')
          : 'border-white/10 bg-white/5',
      )}
    >
      <div className='flex items-stretch min-h-12'>
        <button
          type='button'
          onClick={onToggle}
          disabled={isBlocked}
          aria-pressed={isSelected}
          className={cn(
            'flex-1 min-w-0 flex items-center gap-2 pl-3 py-2 text-left rounded-l-xl touch-manipulation',
            isBlocked && 'opacity-40 cursor-not-allowed',
          )}
        >
          <Icon
            name={role.icon}
            size='sm'
            className={cn(
              'shrink-0',
              isSelected ? team.colors.text : 'text-parchment-500',
            )}
          />
          <span
            className={cn(
              'min-w-0 text-[13px] leading-tight break-words',
              isSelected
                ? 'text-parchment-100 font-medium'
                : 'text-parchment-300',
            )}
          >
            {name}
          </span>
        </button>
        {/* Still available when the role itself can't be added. */}
        <button
          type='button'
          onClick={onShowInfo}
          aria-label={interpolate(t.newGame.aboutRole, { role: name })}
          className='w-10 shrink-0 flex items-center justify-center rounded-r-xl text-parchment-500/70 hover:text-parchment-200 active:bg-white/10 transition-colors touch-manipulation'
        >
          <Icon name='info' size='sm' />
        </button>
      </div>

      {/* +/- Controls (only when selected, only in custom mode) */}
      {isSelected && isCustomMode && (
        <div
          className='flex items-center justify-center gap-2 pt-2 pb-2.5 border-t border-white/10'
        >
          <button
            type='button'
            onClick={onDecrement}
            className='w-6 h-6 flex items-center justify-center text-parchment-400 hover:text-parchment-100 hover:bg-white/10 rounded transition-colors'
          >
            <Icon name='minus' size='xs' />
          </button>
          <span
            className={cn(
              'text-sm font-medium min-w-[1.5rem] text-center',
              team.colors.text,
            )}
          >
            {count}
          </span>
          <button
            type='button'
            onClick={onIncrement}
            disabled={!canAdd || role.id === 'drunk'}
            className={cn(
              'w-6 h-6 flex items-center justify-center rounded transition-colors',
              canAdd && role.id !== 'drunk'
                ? 'text-parchment-400 hover:text-parchment-100 hover:bg-white/10'
                : 'text-parchment-600 cursor-not-allowed opacity-50',
            )}
          >
            <Icon name='plus' size='xs' />
          </button>
        </div>
      )}
    </div>
  )
}
