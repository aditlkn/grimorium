import { describe, expect, it } from 'vitest'
import {
  applyNightAction,
  getNextStep,
  getNightRolesStatus,
  skipNightAction,
  startNight,
} from '../game'
import { buildTransformationStateChanges } from '../transformations'
import { getCurrentState } from '../types'
import { makeGame, makePlayer, makeState } from './helpers'

function firstNight(includePhilosopher = true, playerCount = 7) {
  const players = [
    ...(includePhilosopher
      ? [makePlayer({ id: 'philo', roleId: 'philosopher' })]
      : []),
    makePlayer({ id: 'minion', roleId: 'witch' }),
    makePlayer({ id: 'demon', roleId: 'vortox' }),
  ]
  while (players.length < playerCount)
    players.push(makePlayer({ roleId: 'villager' }))
  return startNight({
    ...makeGame(makeState({ phase: 'setup', round: 0, players })),
    scriptId: 'sects-and-violets',
  })
}

describe('first-night evil information ordering', () => {
  it('wakes the Philosopher before Minion and Demon Info and matches the dashboard', () => {
    const game = firstNight()
    expect(getNextStep(game)).toMatchObject({
      type: 'night_action',
      playerId: 'philo',
      roleId: 'philosopher',
    })
    expect(
      getNightRolesStatus(game)
        .slice(0, 3)
        .map((item) => item.systemStepId ?? item.roleId),
    ).toEqual(['philosopher', 'minion_info', 'demon_info'])
    const skipped = skipNightAction(game, 'philosopher', 'philo')
    expect(getNextStep(skipped)).toMatchObject({
      type: 'night_action',
      systemStepId: 'minion_info',
    })
    expect(getNightRolesStatus(skipped)[0]).toMatchObject({
      roleId: 'philosopher',
      status: 'skipped',
    })
  })

  it('keeps evil information first when no pre-information role is in play', () => {
    const game = firstNight(false)
    expect(getNextStep(game)).toMatchObject({
      type: 'night_action',
      systemStepId: 'minion_info',
    })
    expect(getNightRolesStatus(game)[0]).toMatchObject({
      systemStepId: 'minion_info',
    })
  })

  it('keeps the under-seven Minion Info skip after the Philosopher', () => {
    const game = firstNight(true, 5)
    expect(getNextStep(game)).toMatchObject({
      type: 'night_action',
      roleId: 'philosopher',
    })
    const skipped = skipNightAction(game, 'philosopher', 'philo')
    expect(getNextStep(skipped)).toMatchObject({
      type: 'night_action_skip',
      systemStepId: 'minion_info',
    })
  })

  it('resolves an immediately gained ability before evil information', () => {
    const game = firstNight()
    const change = buildTransformationStateChanges(getCurrentState(game), {
      kind: 'role_change',
      source: {
        cause: 'philosopher_choice',
        playerId: 'philo',
        roleId: 'philosopher',
      },
      targets: [
        {
          playerId: 'philo',
          newRoleId: 'clockmaker',
          queuePolicy: 'act_immediately_force',
        },
      ],
    })
    const updated = applyNightAction(game, {
      ...change,
      entries: [
        {
          type: 'night_action',
          message: [],
          data: {
            playerId: 'philo',
            roleId: 'philosopher',
            action: 'philosopher_choice',
          },
        },
        ...(change.entries ?? []),
      ],
    })
    expect(getNextStep(updated)).toMatchObject({
      type: 'night_action',
      playerId: 'philo',
      roleId: 'clockmaker',
    })
    expect(getNightRolesStatus(updated)[0]).toMatchObject({
      playerId: 'philo',
      roleId: 'clockmaker',
      status: 'pending',
    })
    const finished = skipNightAction(updated, 'clockmaker', 'philo')
    expect(getNextStep(finished)).toMatchObject({
      type: 'night_action',
      systemStepId: 'minion_info',
    })
  })
})
