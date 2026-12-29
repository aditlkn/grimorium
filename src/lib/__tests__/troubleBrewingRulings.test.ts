import { beforeEach, describe, expect, it } from 'vitest'
import {
  executeAtEndOfDay,
  getBlockStatus,
  getNightRolesStatus,
  getVotesToBeat,
  resolveVote,
} from '../game'
import {
  applyPipelineChanges,
  checkDynamicWinConditions,
  resolveIntent,
} from '../pipeline'
import { getShownMarkers } from '../effects/definition/shown-player'
import undertaker from '../roles/definition/trouble-brewing/undertaker'
import { Game, PlayerState, getCurrentState, hasEffect } from '../types'
import {
  addEffectTo,
  makeGame,
  makeGameWithHistory,
  makePlayer,
  makeState,
  resetPlayerCounter,
} from './helpers'

beforeEach(() => resetPlayerCounter())

const people = (count: number) =>
  Array.from({ length: count }, (_, i) => makePlayer({ id: `v${i}` }))

const find = (game: Game, id: string) =>
  getCurrentState(game).players.find((p) => p.id === id)!

function makeDay(players: PlayerState[]) {
  return makeGameWithHistory(
    [
      { type: 'game_created' },
      { type: 'day_started', stateOverrides: { phase: 'day', round: 2 } },
    ],
    makeState({ phase: 'setup', round: 0, players }),
  )
}

function kill(game: Game, sourceId: string, targetId: string, cause = 'demon') {
  return resolveIntent(
    { type: 'kill', sourceId, targetId, cause },
    getCurrentState(game),
    game,
  )
}

describe('a tied vote', () => {
  const tied = () =>
    resolveVote(resolveVote(makeDay(people(8)), 'v0', 5), 'v1', 5)

  it('still has to be beaten by later nominees', () => {
    const game = resolveVote(tied(), 'v2', 4)
    expect(getVotesToBeat(game)).toBe(5)
    expect(getBlockStatus(game)).toBeNull()
    expect(executeAtEndOfDay(game)).toBe(game)
  })

  it('stays tied when matched again', () => {
    expect(getBlockStatus(resolveVote(tied(), 'v2', 5))).toBeNull()
  })

  it('is beaten by more votes', () => {
    const game = resolveVote(tied(), 'v2', 6)
    expect(getBlockStatus(game)?.playerId).toBe('v2')
  })
})

describe('the Poisoner', () => {
  const setup = () => {
    const [chef, ...rest] = people(5)
    const poisoned = {
      ...chef,
      effects: [
        {
          id: 'poison',
          type: 'poisoned',
          data: { source: 'poisoner' },
          sourcePlayerId: 'poisoner',
          expiresAt: 'end_of_day' as const,
        },
      ],
    }
    return [
      poisoned,
      ...rest,
      makePlayer({ id: 'poisoner', roleId: 'poisoner' }),
      makePlayer({ id: 'imp', roleId: 'imp' }),
    ]
  }

  it('stops poisoning when they die', () => {
    const game = makeGame(makeState({ round: 2, players: setup() }))
    const result = kill(game, 'imp', 'poisoner')
    if (result.type !== 'resolved') throw new Error(result.type)
    const after = applyPipelineChanges(game, result.stateChanges)
    expect(hasEffect(find(after, 'poisoner'), 'dead')).toBe(true)
    expect(hasEffect(find(after, 'v0'), 'poisoned')).toBe(false)
  })

  it('keeps poisoning when somebody else dies', () => {
    const game = makeGame(makeState({ round: 2, players: setup() }))
    const result = kill(game, 'imp', 'v1')
    if (result.type !== 'resolved') throw new Error(result.type)
    const after = applyPipelineChanges(game, result.stateChanges)
    expect(hasEffect(find(after, 'v0'), 'poisoned')).toBe(true)
  })
})

describe('an Imp who kills themself', () => {
  const setup = (others: number, poisonedWoman = false) => {
    let woman = addEffectTo(
      makePlayer({ id: 'sw', roleId: 'scarlet_woman' }),
      'demon_successor',
    )
    if (poisonedWoman) woman = addEffectTo(woman, 'poisoned')
    return makeGameWithHistory(
      [{ type: 'night_started' }],
      makeState({
        round: 2,
        players: [
          addEffectTo(
            makePlayer({ id: 'imp', roleId: 'imp' }),
            'imp_starpass_pending',
          ),
          woman,
          makePlayer({ id: 'spy', roleId: 'spy' }),
          ...people(others),
        ],
      }),
    )
  }

  it('is followed by the Scarlet Woman with 5 or more alive', () => {
    const game = setup(2)
    const result = kill(game, 'imp', 'imp', 'imp_self_kill')
    if (result.type !== 'resolved') throw new Error(result.type)
    const after = applyPipelineChanges(game, result.stateChanges)
    expect(find(after, 'sw').roleId).toBe('imp')
    expect(find(after, 'spy').roleId).toBe('spy')
    expect(hasEffect(find(after, 'imp'), 'dead')).toBe(true)
    // They don't also get to kill tonight.
    expect(
      getNightRolesStatus(after).filter(
        (s) => s.playerId === 'sw' && s.status === 'pending',
      ),
    ).toEqual([])
  })

  it.each([
    ['with 4 alive', 1, false],
    ['when the Scarlet Woman is poisoned', 4, true],
  ])('lets the Storyteller choose %s', (_, others, poisoned) => {
    const result = kill(setup(others, poisoned), 'imp', 'imp', 'imp_self_kill')
    expect(result.type).toBe('needs_input')
  })
})

describe('the Undertaker', () => {
  const wakesAfter = (type: 'execution' | 'virgin_execution', data: object) => {
    const player = makePlayer({ id: 'u', roleId: 'undertaker' })
    const game = makeGameWithHistory(
      [
        { type: 'day_started', stateOverrides: { phase: 'day' } },
        { type, data: data as Record<string, unknown> },
        {
          type: 'night_started',
          stateOverrides: { phase: 'night', round: 2 },
        },
      ],
      makeState({ players: [player, ...people(4)] }),
    )
    return undertaker.shouldWake!(game, player)
  }

  it("wakes after the Virgin's nominator is executed", () => {
    expect(
      wakesAfter('virgin_execution', { nominatorId: 'v0', nomineeId: 'v1' }),
    ).toBe(true)
  })

  it('does not wake when a dead player was executed', () => {
    expect(
      wakesAfter('execution', { playerId: 'v0', wasAlreadyDead: true }),
    ).toBe(false)
  })
})

describe('the Mayor', () => {
  const attack = (protectedMayor: boolean) => {
    let mayor = addEffectTo(
      makePlayer({ id: 'mayor', roleId: 'mayor' }),
      'deflect',
    )
    if (protectedMayor) mayor = addEffectTo(mayor, 'safe', { source: 'monk' })
    return kill(
      makeGame(
        makeState({
          round: 2,
          players: [
            makePlayer({ id: 'imp', roleId: 'imp' }),
            mayor,
            addEffectTo(
              makePlayer({ id: 'soldier', roleId: 'soldier' }),
              'safe',
            ),
            ...people(3),
          ],
        }),
      ),
      'imp',
      'mayor',
    )
  }

  it('survives without anyone else dying when protected', () => {
    expect(attack(true).type).toBe('prevented')
  })

  it('can still pass the kill to a protected player, who survives', () => {
    const result = attack(false)
    if (result.type !== 'needs_input') throw new Error(result.type)
    expect(result.resume('soldier').type).toBe('prevented')
  })
})

describe('executing a dead player', () => {
  const execute = (dead: PlayerState) => {
    const day = makeDay([
      addEffectTo(dead, 'dead'),
      addEffectTo(
        makePlayer({ id: 'sw', roleId: 'scarlet_woman' }),
        'demon_successor',
      ),
      ...people(6),
    ])
    return executeAtEndOfDay(resolveVote(day, dead.id, 5))
  }

  it('is recorded, but they do not die again', () => {
    const game = execute(makePlayer({ id: 'x' }))
    expect(game.history.at(-1)?.type).toBe('execution')
    expect(
      find(game, 'x').effects.filter((e) => e.type === 'dead'),
    ).toHaveLength(1)
  })

  it('does not lose the game for a dead Saint', () => {
    const game = execute(
      addEffectTo(makePlayer({ id: 'x', roleId: 'saint' }), 'martyrdom'),
    )
    expect(
      checkDynamicWinConditions(getCurrentState(game), game, [
        'after_execution',
      ]),
    ).toBeNull()
  })

  it('does not wake the Scarlet Woman for a dead Demon', () => {
    const game = execute(makePlayer({ id: 'x', roleId: 'imp' }))
    expect(find(game, 'sw').roleId).toBe('scarlet_woman')
  })
})

describe('Grimoire markers for shown players', () => {
  const shown = (data: Record<string, unknown>) =>
    getShownMarkers({
      entries: [
        {
          type: 'night_action',
          message: [],
          data: {
            action: 'see_target',
            roleId: 'washerwoman',
            playerId: 'w',
            shownPlayers: ['a', 'b'],
            targetId: 'a',
            shownRoleId: 'chef',
            ...data,
          },
        },
      ],
    })

  it('marks the right and the wrong player', () => {
    const markers = shown({})
    expect(markers?.a[0].type).toBe('shown_right')
    expect(markers?.b[0].type).toBe('shown_wrong')
  })

  it('marks both as wrong when the information was false', () => {
    const markers = shown({ malfunctioned: true })
    expect(markers?.a[0].type).toBe('shown_wrong')
    expect(markers?.b[0].type).toBe('shown_wrong')
  })

  it('marks nobody when there was no one to show', () => {
    expect(shown({ action: 'no_outsiders' })).toBeUndefined()
  })
})
