import { expect } from 'vitest'
import { isMalfunctioning } from '../effects'
import { getFalseInfoMode } from '../roles/runtime-helpers'
import { buildMonkAction } from '../roles/definition/trouble-brewing/monk'
import { buildPoisonerAction } from '../roles/definition/trouble-brewing/poisoner'
import type { RoleId } from '../roles/types'
import type { PairwiseCase } from '../testing/interactionMatrix'
import { assertEngineInvariants } from '../testing/invariants'
import {
  getPlayerByRole,
  runScenario,
  type ScenarioContext,
} from '../testing/scenarioRunner'
import { hasEffect } from '../types'

const supportedReaders: RoleId[] = ['chef', 'empath', 'fortune_teller']

export function hasInteractionDriver(testCase: PairwiseCase): boolean {
  const [leftTag, rightTag] = testCase.tags
  const roles = testCase.roles
  if (leftTag === 'poison_source' && rightTag === 'info_reader') {
    return (
      roles.includes('poisoner') &&
      roles.some((role) => supportedReaders.includes(role))
    )
  }
  return (
    leftTag === 'protection_source' &&
    rightTag === 'kill_source' &&
    roles.includes('imp') &&
    (roles.includes('monk') || roles.includes('soldier'))
  )
}

function player(ctx: ScenarioContext, role: RoleId) {
  const result = getPlayerByRole(ctx.getState(), role)
  if (!result) throw new Error(`Missing ${role} in scenario`)
  return result
}

export function runInteractionCase(testCase: PairwiseCase): void {
  if (!hasInteractionDriver(testCase))
    throw new Error(`No driver for ${testCase.id}`)

  if (testCase.tags[0] === 'poison_source') {
    const reader = testCase.roles.find((role) =>
      supportedReaders.includes(role),
    )!
    const ctx = runScenario({
      name: testCase.id,
      roles: [
        'poisoner',
        reader,
        'imp',
        'villager',
        'villager',
        'villager',
        'villager',
      ],
      steps: [
        { type: 'start_night' },
        {
          type: 'assert',
          check: (ctx) => {
            expect(
              getFalseInfoMode(ctx.getState(), player(ctx, reader)),
            ).toBeNull()
          },
        },
        {
          type: 'apply_night_action',
          result: (ctx) =>
            buildPoisonerAction(
              player(ctx, 'poisoner').id,
              player(ctx, reader).id,
            ),
        },
        {
          type: 'assert',
          check: (ctx) => {
            const target = player(ctx, reader)
            expect(hasEffect(target, 'poisoned')).toBe(true)
            expect(getFalseInfoMode(ctx.getState(), target)).toBe('malfunction')
          },
        },
      ],
    })
    assertEngineInvariants(ctx.game)
    return
  }

  const protector = testCase.roles.includes('monk') ? 'monk' : 'soldier'
  const roles: RoleId[] =
    protector === 'monk'
      ? [
          'monk',
          'imp',
          'poisoner',
          'villager',
          'villager',
          'villager',
          'villager',
        ]
      : [
          'soldier',
          'imp',
          'poisoner',
          'villager',
          'villager',
          'villager',
          'villager',
        ]
  const ctx = runScenario({
    name: testCase.id,
    roles,
    steps: [
      { type: 'start_night' },
      ...(protector === 'monk'
        ? [
            {
              type: 'apply_night_action' as const,
              result: (ctx: ScenarioContext) =>
                buildMonkAction(
                  player(ctx, 'monk').id,
                  player(ctx, 'villager').id,
                  false,
                ),
            },
          ]
        : []),
      {
        type: 'resolve_intent',
        intent: (ctx) => ({
          type: 'kill',
          sourceId: player(ctx, 'imp').id,
          targetId: player(
            ctx,
            protector === 'soldier' ? 'soldier' : 'villager',
          ).id,
          cause: 'demon',
        }),
      },
    ],
  })
  expect(
    hasEffect(
      player(ctx, protector === 'soldier' ? 'soldier' : 'villager'),
      'dead',
    ),
  ).toBe(false)
  expect(
    ctx.game.history.some((entry) => entry.data.action === 'kill_failed'),
  ).toBe(true)
  assertEngineInvariants(ctx.game)
}

export function runPoisonedMonkScenario(
  poisonTarget: 'monk' | 'villager',
): boolean {
  const ctx = runScenario({
    name: `Poisoned ${poisonTarget} with Monk and Imp`,
    roles: [
      'poisoner',
      'monk',
      'imp',
      'villager',
      'villager',
      'villager',
      'villager',
    ],
    steps: [
      { type: 'start_night' },
      {
        type: 'apply_night_action',
        result: (ctx) =>
          buildPoisonerAction(
            player(ctx, 'poisoner').id,
            player(ctx, poisonTarget).id,
          ),
      },
      {
        type: 'apply_night_action',
        result: (ctx) =>
          buildMonkAction(
            player(ctx, 'monk').id,
            player(ctx, 'villager').id,
            isMalfunctioning(player(ctx, 'monk')),
          ),
      },
      {
        type: 'resolve_intent',
        intent: (ctx) => ({
          type: 'kill',
          sourceId: player(ctx, 'imp').id,
          targetId: player(ctx, 'villager').id,
          cause: 'demon',
        }),
      },
    ],
  })
  assertEngineInvariants(ctx.game)
  return hasEffect(player(ctx, 'villager'), 'dead')
}
