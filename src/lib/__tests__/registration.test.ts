import { beforeEach, describe, expect, it } from 'vitest'
import { applyPipelineChanges, applyPerceptionOverrides } from '../pipeline'
import { canRegisterAsTeam, getAmbiguousPlayers, perceive } from '../pipeline'
import {
  getPubliclyDead,
  hasVirginExecutionToday,
  resolveNomination,
} from '../game'
import { getRole } from '../roles'
import {
  arePreparedPairsCurrent,
  countEvilPairs,
  getEvilPairs,
} from '../roles/definition/trouble-brewing/chef/pairs'
import {
  didDemonVoteToday,
  didMinionNominateToday,
} from '../roles/definition/sects-and-violets/helpers'
import { getCurrentState, hasEffect, type PlayerState } from '../types'
import {
  addEffectTo,
  makeGameWithHistory,
  makePlayer,
  makeState,
  resetPlayerCounter,
} from './helpers'

beforeEach(() => resetPlayerCounter())

/** A player with the effects their character starts the game with. */
function seat(roleId: string, id = roleId): PlayerState {
  return (getRole(roleId)?.initialEffects ?? []).reduce(
    (player, effect) => addEffectTo(player, effect.type, effect.data),
    makePlayer({ id, name: id, roleId }),
  )
}
const poison = (player: PlayerState) => addEffectTo(player, 'poisoned')

describe('who can register falsely', () => {
  it('stops while the Spy or Recluse is poisoned, and not when dead', () => {
    expect(canRegisterAsTeam(seat('spy'), 'townsfolk')).toBe(true)
    expect(canRegisterAsTeam(poison(seat('spy')), 'townsfolk')).toBe(false)
    expect(getAmbiguousPlayers([poison(seat('recluse'))], 'role')).toEqual([])
    expect(
      canRegisterAsTeam(addEffectTo(seat('recluse'), 'dead'), 'demon'),
    ).toBe(true)
  })

  it('ignores a false registration decided before the poison', () => {
    const recluse = poison(seat('recluse'))
    const state = applyPerceptionOverrides(
      makeState({ players: [recluse, seat('empath')] }),
      { recluse: { alignment: 'evil' } },
    )
    expect(
      perceive(state.players[0], state.players[1], 'alignment', state)
        .alignment,
    ).toBe('good')
  })

  it('only counts as unclear for the team an ability looks for', () => {
    const players = [seat('spy'), seat('recluse'), seat('chef')]
    const ids = (team: 'demon' | 'minion' | 'outsider' | 'townsfolk') =>
      getAmbiguousPlayers(players, 'roleTeam', team).map((p) => p.id)
    expect(ids('demon')).toEqual(['recluse'])
    expect(ids('minion')).toEqual(['spy', 'recluse'])
    expect(ids('outsider')).toEqual(['spy', 'recluse'])
    expect(ids('townsfolk')).toEqual(['spy'])
  })
})

describe('Chef pairs', () => {
  const pairs = (...players: PlayerState[]) => {
    const state = makeState({ players: [...players, seat('chef')] })
    return getEvilPairs(state, state.players.at(-1)!).map(
      ({ id, isEvil, isOpen }) => ({ id, isEvil, isOpen }),
    )
  }

  it('leaves each pair of a Recluse between two evil players to decide', () => {
    expect(pairs(seat('imp'), seat('recluse'), seat('poisoner'))).toEqual([
      { id: 'imp|recluse', isEvil: false, isOpen: true },
      { id: 'recluse|poisoner', isEvil: false, isOpen: true },
    ])
  })

  it('counts a Spy as evil unless the Storyteller says otherwise', () => {
    expect(pairs(seat('imp'), seat('spy'))).toEqual([
      { id: 'imp|spy', isEvil: true, isOpen: true },
    ])
    const state = makeState({
      players: [seat('imp'), seat('spy'), seat('chef')],
    })
    expect(countEvilPairs(state, state.players[2])).toBe(1)
  })

  it('has nothing to decide when nobody evil is next to a Recluse', () => {
    expect(pairs(seat('imp'), seat('monk'), seat('recluse'))).toEqual([])
    expect(pairs(seat('imp'), poison(seat('spy')))).toEqual([
      { id: 'imp|spy', isEvil: true, isOpen: false },
    ])
  })

  it('asks again if poison changed what there was to decide', () => {
    const get = (recluse: PlayerState) => {
      const state = makeState({ players: [seat('imp'), recluse, seat('chef')] })
      return getEvilPairs(state, state.players[2])
    }
    const choices = { 'imp|recluse': true }
    expect(arePreparedPairsCurrent(get(seat('recluse')), choices)).toBe(true)
    expect(arePreparedPairsCurrent(get(poison(seat('recluse'))), choices)).toBe(
      false,
    )
    expect(arePreparedPairsCurrent(get(seat('recluse')))).toBe(false)
  })
})

describe('nominating the Virgin', () => {
  const nominateVirgin = (nominator: PlayerState, virgin = seat('virgin')) => {
    const game = makeGameWithHistory(
      [{ type: 'day_started' }],
      makeState({ phase: 'day', players: [nominator, virgin, seat('imp')] }),
    )
    return { game, result: resolveNomination(game, nominator.id, virgin.id)! }
  }

  it.each([true, false])('asks how the Spy registers: %s', (isTownsfolk) => {
    const { game, result } = nominateVirgin(seat('spy'))
    if (result.type !== 'needs_input') throw new Error(result.type)
    const settled = result.resume(isTownsfolk)
    if (settled.type === 'needs_input') throw new Error(settled.type)

    const after = applyPipelineChanges(game, settled.stateChanges)
    const [spy, virgin] = getCurrentState(after).players
    expect(hasEffect(spy, 'dead')).toBe(isTownsfolk)
    expect(hasVirginExecutionToday(after)).toBe(isTownsfolk)
    expect(hasEffect(virgin, 'pure')).toBe(false)
    expect(after.history.some((e) => e.type === 'nomination')).toBe(
      !isTownsfolk,
    )
  })

  it('does not ask when there is nothing to decide', () => {
    const types = [
      nominateVirgin(poison(seat('spy'))),
      nominateVirgin(seat('spy'), poison(seat('virgin'))),
      nominateVirgin(seat('recluse')),
      nominateVirgin(seat('poisoner')),
      nominateVirgin(seat('chef')),
    ].map(({ result }) => result.type)
    expect(types).toEqual([
      'resolved',
      'resolved',
      'resolved',
      'resolved',
      'prevented',
    ])
  })
})

describe('abilities about what happened today', () => {
  it('follow how the Spy and Recluse register', () => {
    const state = makeState({
      round: 2,
      players: [seat('spy'), seat('recluse'), seat('flowergirl')],
    })
    const observer = state.players[2]
    const game = makeGameWithHistory(
      [
        { type: 'day_started' },
        {
          type: 'nomination',
          data: { nominatorId: 'spy', nomineeId: 'recluse' },
        },
        { type: 'vote', data: { votedIds: ['recluse'], nomineeId: 'recluse' } },
      ],
      state,
    )
    const as = (overrides: Parameters<typeof applyPerceptionOverrides>[1]) =>
      applyPerceptionOverrides(state, overrides)

    expect(didMinionNominateToday(game, observer, state)).toBe(true)
    expect(
      didMinionNominateToday(
        game,
        observer,
        as({ spy: { roleTeam: 'outsider' } }),
      ),
    ).toBe(false)
    expect(didDemonVoteToday(game, observer, state)).toBe(false)
    expect(
      didDemonVoteToday(game, observer, as({ recluse: { roleTeam: 'demon' } })),
    ).toBe(true)
  })
})

describe('who players may see as dead', () => {
  const before = [addEffectTo(seat('saint'), 'dead'), seat('chef')]
  const after = [before[0], addEffectTo(before[1], 'dead')]
  const dead = (phase: 'night' | 'day') => [
    ...getPubliclyDead(
      makeGameWithHistory(
        [
          { type: 'night_started' },
          { type: 'night_action', stateOverrides: { players: after, phase } },
        ],
        makeState({ phase: 'night', players: before }),
      ),
    ),
  ]

  it("leaves out tonight's deaths until morning", () => {
    expect(dead('night')).toEqual(['saint'])
    expect(dead('day')).toEqual(['saint', 'chef'])
  })
})
