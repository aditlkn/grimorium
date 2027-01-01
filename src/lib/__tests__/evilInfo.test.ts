import { beforeEach, describe, expect, it } from 'vitest'
import { getRoleIdsInPlay, resolveEvilInfoPlan } from '../evilInfo'
import { getRole } from '../roles'
import { getNextStep, getNightRolesStatus, processAutoSkips } from '../game'
import {
  addEffectTo,
  makeGameWithHistory,
  makePlayer,
  makeState,
  resetPlayerCounter,
} from './helpers'

beforeEach(() => resetPlayerCounter())

const Imp = getRole('imp')!
const Baron = getRole('baron')!
const Poisoner = getRole('poisoner')!
const Spy = getRole('spy')!

describe('evil info resolver', () => {
  it('suppresses demon/minion knowledge under seven players but keeps bluffs', () => {
    const state = makeState({
      round: 1,
      players: [
        makePlayer({ id: 'demon', roleId: 'imp' }),
        makePlayer({ id: 'minion', roleId: 'baron' }),
        makePlayer({ roleId: 'washerwoman' }),
        makePlayer({ roleId: 'chef' }),
        makePlayer({ roleId: 'empath' }),
        makePlayer({ roleId: 'butler' }),
      ],
    })

    expect(resolveEvilInfoPlan(state)).toMatchObject({
      demonLearnsMinions: false,
      minionsLearnDemon: false,
      minionsLearnOtherMinions: true,
      demonLearnsBluffs: true,
    })
  })
})

describe('evil info role integration', () => {
  it('gives the Demon one step, which still runs under seven players for the bluffs', () => {
    const imp = makePlayer({ id: 'imp', roleId: 'imp' })
    const state = makeState({
      round: 1,
      players: [
        imp,
        makePlayer({ id: 'minion', roleId: 'baron' }),
        makePlayer({ roleId: 'washerwoman' }),
        makePlayer({ roleId: 'chef' }),
        makePlayer({ roleId: 'empath' }),
        makePlayer({ roleId: 'butler' }),
      ],
    })
    const game = makeGameWithHistory(
      [{ type: 'night_started', data: { round: 1 }, stateOverrides: state }],
      state,
    )

    expect(Imp.shouldWake!(game, imp)).toBe(false)
    expect(Imp.nightSteps?.find((step) => step.id === 'show_minions')).toBeUndefined()
    expect(Imp.nightSteps?.find((step) => step.id === 'show_bluffs')).toBeUndefined()

    const nextStep = getNextStep(game)
    expect(nextStep).toMatchObject({
      type: 'night_action_skip',
      playerId: 'minion',
      systemStepId: 'minion_info',
    })

    const statuses = getNightRolesStatus(game)
    expect(
      statuses.filter((status) => status.systemStepId).map((status) => ({
        playerId: status.playerId,
        systemStepId: status.systemStepId,
        dashboardKind: status.dashboardKind,
        status: status.status,
      })),
    ).toEqual([
      {
        playerId: 'minion',
        systemStepId: 'minion_info',
        dashboardKind: 'minion_info',
        status: 'skipped',
      },
      {
        playerId: 'imp',
        systemStepId: 'demon_info',
        dashboardKind: 'demon_info',
        status: 'pending',
      },
    ])
  })

  it('auto-skips only the Minion info under seven players, without looping', () => {
    const state = makeState({
      round: 1,
      players: [
        makePlayer({ id: 'demon', roleId: 'imp' }),
        makePlayer({ id: 'minion', roleId: 'baron' }),
        makePlayer({ roleId: 'washerwoman' }),
        makePlayer({ roleId: 'chef' }),
        makePlayer({ roleId: 'empath' }),
        makePlayer({ roleId: 'butler' }),
      ],
    })
    const game = makeGameWithHistory(
      [{ type: 'night_started', data: { round: 1 }, stateOverrides: state }],
      state,
    )

    const processed = processAutoSkips(game)

    const skippedSystemSteps = processed.history.filter(
      (entry) =>
        entry.type === 'night_skipped' &&
        entry.data.systemStepId !== undefined,
    )
    expect(skippedSystemSteps.map((entry) => entry.data.systemStepId)).toEqual([
      'minion_info',
    ])

    expect(getNextStep(processed)).toMatchObject({
      type: 'night_action',
      playerId: 'demon',
      systemStepId: 'demon_info',
    })
  })

  it('removes passive minion first-night evil team reveals from role-local steps', () => {
    const baron = makePlayer({ id: 'baron', roleId: 'baron' })
    const spy = makePlayer({ id: 'spy', roleId: 'spy' })
    const basePlayers = [
      makePlayer({ id: 'demon', roleId: 'imp' }),
      makePlayer({ roleId: 'washerwoman' }),
      makePlayer({ roleId: 'chef' }),
      makePlayer({ roleId: 'empath' }),
      makePlayer({ roleId: 'butler' }),
    ]

    const baronState = makeState({ round: 1, players: [baron, ...basePlayers] })
    const baronGame = makeGameWithHistory(
      [{ type: 'night_started', data: { round: 1 }, stateOverrides: baronState }],
      baronState,
    )
    expect(Baron.NightAction).toBeNull()
    expect(
      getNightRolesStatus(baronGame).filter(({ roleId }) => roleId === 'baron'),
    ).toMatchObject([{ systemStepId: 'minion_info' }])

    const spyState = makeState({ round: 1, players: [spy, ...basePlayers] })
    const spyGame = makeGameWithHistory(
      [{ type: 'night_started', data: { round: 1 }, stateOverrides: spyState }],
      spyState,
    )
    expect(Spy.nightSteps!.find((step) => step.id === 'show_evil_team')).toBeUndefined()
    expect(Spy.shouldWake!(spyGame, spy)).toBe(true)
  })

  it('lists Minion info once when the Minions learn their team', () => {
    const state = makeState({
      round: 1,
      players: [
        makePlayer({ id: 'baron', roleId: 'baron' }),
        makePlayer({ id: 'scarlet', roleId: 'scarlet_woman' }),
        makePlayer({ id: 'spy', roleId: 'spy' }),
        makePlayer({ id: 'demon', roleId: 'imp' }),
        ...['washerwoman', 'chef', 'empath', 'butler', 'saint', 'mayor'].map(
          (roleId) => makePlayer({ roleId }),
        ),
      ],
    })
    const game = makeGameWithHistory(
      [{ type: 'night_started', data: { round: 1 }, stateOverrides: state }],
      state,
    )
    const stepsFor = (playerId: string) =>
      getNightRolesStatus(game)
        .filter((status) => status.playerId === playerId)
        .map((status) => status.systemStepId ?? status.roleId)

    // Each Minion has the shared step; only the Spy also acts for itself.
    expect(stepsFor('baron')).toEqual(['minion_info'])
    expect(stepsFor('scarlet')).toEqual(['minion_info'])
    expect(stepsFor('spy')).toEqual(['minion_info', 'spy'])
  })

  it('keeps active minion abilities available while their evil info moves to system steps', () => {
    const poisoner = makePlayer({ id: 'poisoner', roleId: 'poisoner' })
    const state = makeState({
      round: 1,
      players: [
        poisoner,
        makePlayer({ id: 'demon', roleId: 'imp' }),
        makePlayer({ roleId: 'washerwoman' }),
        makePlayer({ roleId: 'chef' }),
        makePlayer({ roleId: 'empath' }),
        makePlayer({ roleId: 'butler' }),
      ],
    })
    const game = makeGameWithHistory(
      [{ type: 'night_started', data: { round: 1 }, stateOverrides: state }],
      state,
    )

    expect(Poisoner.shouldWake!(game, poisoner)).toBe(true)
    expect(
      Poisoner.nightSteps!.map((step) => step.id),
    ).toEqual(['choose_target'])
  })
})

describe('roles in play for bluffs', () => {
  it('counts the Drunk as well as the character they believe they are', () => {
    const state = makeState({
      players: [
        makePlayer({ roleId: 'imp' }),
        addEffectTo(makePlayer({ roleId: 'librarian' }), 'drunk', {
          actualRole: 'drunk',
        }),
      ],
    })
    expect([...getRoleIdsInPlay(state)].sort()).toEqual([
      'drunk',
      'imp',
      'librarian',
    ])
  })

  it('leaves the Drunk available when a player is only made drunk', () => {
    const state = makeState({
      players: [addEffectTo(makePlayer({ roleId: 'chef' }), 'drunk')],
    })
    expect(getRoleIdsInPlay(state).has('drunk')).toBe(false)
  })
})
