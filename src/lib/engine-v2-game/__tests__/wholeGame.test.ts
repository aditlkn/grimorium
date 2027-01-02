import { describe, expect, it } from 'vitest'
import { getLastNightDeaths, getBlockStatus } from '../../game'
import { getCurrentState } from '../../types'
import type { Game } from '../../types'
import { resolveStorytellerChoice } from '../../engine-v2'
import {
  addEffectByHand,
  chooseDrunk,
  decide,
  endDay,
  endNight,
  getEngine,
  getInfoChoice,
  getOpenNomination,
  getPreparations,
  getUrgentChoice,
  nominatePlayer,
  openPreparation,
  recordVotes,
  reseat,
  settle,
  shoot,
} from '..'
import { has, id, player, playTurn, reload, startGame, waiting } from './helpers'

const everyone = (game: Game) =>
  getCurrentState(game)
    .players.filter((p) => !p.effects.some((e) => e.type === 'dead'))
    .map((p) => p.id)

const urgent = (game: Game) => getUrgentChoice(getEngine(game).state)

function execute(game: Game, name: string, by: string) {
  let next = nominatePlayer(game, id(game, by), id(game, name))
  next = recordVotes(next, everyone(next))
  return settle(reload(endDay(next)))
}

describe('the first night', () => {
  it('asks only the characters that have something to prepare', () => {
    const game = startGame([
      'washerwoman',
      'chef',
      'fortune_teller',
      'empath',
      'saint',
      'poisoner',
      'imp',
    ])
    expect(getPreparations(game).map(({ roleId }) => roleId)).toEqual([
      'washerwoman',
      'fortune_teller',
    ])
  })

  it('shows two players for the Washerwoman, in the order they sit', () => {
    const game = startGame([
      'washerwoman',
      'butler',
      'chef',
      'saint',
      'poisoner',
      'imp',
      'monk',
    ])
    const { shown, game: after } = playTurn(game, 'washerwoman', {
      answers: ['chef', id(game, 'butler')],
    })
    expect(shown).toEqual({
      kind: 'role_among_two',
      roleId: 'chef',
      playerIds: [id(game, 'butler'), id(game, 'chef')],
    })
    expect(has(after, 'chef', 'shown_right')).toBe(true)
    expect(has(after, 'butler', 'shown_wrong')).toBe(true)
  })

  it('asks again once the Poisoner changes what someone learns', () => {
    let game = startGame([
      'chef',
      'saint',
      'empath',
      'monk',
      'butler',
      'poisoner',
      'imp',
    ])
    expect(waiting(game)[0]).toBe('poisoner')
    game = playTurn(game, 'poisoner', { targets: ['chef'] }).game
    expect(has(game, 'chef', 'poisoned')).toBe(true)
    const { shown, questions } = playTurn(game, 'chef', { answers: ['3'] })
    expect(questions).toHaveLength(1)
    expect(shown).toEqual({ kind: 'number', value: 3 })
  })

  it('keeps what was changed by hand when setting someone else up', () => {
    let game = startGame(['washerwoman', 'chef', 'empath', 'monk', 'poisoner', 'imp'])
    game = addEffectByHand(game, id(game, 'washerwoman'), 'poisoned')
    game = reseat(
      game,
      getCurrentState(game)
        .players.map((p) => p.id)
        .reverse(),
    )
    expect(has(game, 'washerwoman', 'poisoned')).toBe(true)

    // Poisoned, so after the character any two players can be shown.
    const washerwomanId = id(game, 'washerwoman')
    const engine = openPreparation(game)
    const character = getInfoChoice(engine, washerwomanId, 'washerwoman')!
    const pair = getInfoChoice(
      resolveStorytellerChoice(engine, character.id, 'chef'),
      washerwomanId,
      'washerwoman',
    )
    expect(pair?.candidatePlayerIds[0]).toContain('|')
  })

  it('keeps the Drunk on the character they were dealt', () => {
    let game = startGame(
      ['chef', 'saint', 'empath', 'monk', 'butler', 'poisoner', 'imp'],
      ['drunk'],
    )
    game = chooseDrunk(game, id(game, 'chef'))
    expect(player(game, 'chef').roleId).toBe('chef')
    expect(has(game, 'chef', 'drunk')).toBe(true)
    expect(getPreparations(game).map(({ roleId }) => roleId)).toEqual(['chef'])
    game = chooseDrunk(game, id(game, 'empath'))
    expect(has(game, 'chef', 'drunk')).toBe(false)
    expect(getPreparations(game).map(({ roleId }) => roleId)).toEqual(['empath'])
  })
})

describe('later nights and days', () => {
  const players = [
    'undertaker',
    'mayor',
    'monk',
    'ravenkeeper',
    'virgin',
    'butler',
    'slayer',
    'scarlet_woman',
    'imp',
  ]
  const day1 = () => {
    let game = startGame(players)
    game = playTurn(game, 'butler', { targets: ['mayor'] }).game
    expect(waiting(game)).toEqual([])
    return endNight(game)
  }

  it('runs a whole game to a win for good', () => {
    let game = day1()
    expect(getCurrentState(game).phase).toBe('day')
    expect(has(game, 'butler', 'butler_master')).toBe(true)

    game = execute(game, 'butler', 'monk')
    expect(getCurrentState(game)).toMatchObject({ phase: 'night', round: 2 })
    expect(waiting(game)).toEqual(['monk', 'imp', 'undertaker'])

    game = playTurn(game, 'monk', { targets: ['slayer'] }).game
    expect(has(game, 'slayer', 'safe')).toBe(true)
    game = playTurn(game, 'imp', { targets: ['ravenkeeper'] }).game
    expect(waiting(game)).toEqual(['ravenkeeper', 'undertaker'])
    const raven = playTurn(game, 'ravenkeeper', { targets: ['imp'] })
    expect(raven.shown).toMatchObject({ kind: 'role', roleId: 'imp' })
    const undertaker = playTurn(raven.game, 'undertaker')
    expect(undertaker.shown).toMatchObject({ kind: 'role', roleId: 'butler' })

    game = endNight(undertaker.game)
    expect(has(game, 'slayer', 'safe')).toBe(false)
    expect(getLastNightDeaths(game)).toEqual([id(game, 'ravenkeeper')])

    // The Scarlet Woman takes over, as seven players are alive.
    game = settle(shoot(game, id(game, 'slayer'), id(game, 'imp')))
    expect(has(game, 'slayer', 'slayer_bullet')).toBe(false)
    expect(player(game, 'scarlet_woman').roleId).toBe('imp')
    expect(has(game, 'scarlet_woman', 'pending_role_reveal')).toBe(true)
    expect(urgent(game)).toBeNull()

    game = execute(game, 'scarlet_woman', 'monk')
    expect(urgent(game)).not.toBeNull()
    expect(getCurrentState(game).phase).toBe('day')
    game = settle(decide(game, 'true'))
    expect(getCurrentState(game)).toMatchObject({
      phase: 'ended',
      winner: 'townsfolk',
    })
    expect(game.history.at(-1)?.data.winReason).toBe('all_demons_dead')
  })

  it('starts the night if the Storyteller plays on', () => {
    let game = startGame(['chef', 'empath', 'saint', 'butler', 'poisoner', 'imp'])
    game = endNight(game)
    game = execute(game, 'saint', 'chef')
    expect(urgent(game)).not.toBeNull()
    game = settle(decide(game, 'false'))
    expect(getCurrentState(game)).toMatchObject({ phase: 'night', round: 2 })
  })

  it('offers to end the game again each morning after playing on', () => {
    let game = startGame(['chef', 'empath', 'saint', 'butler', 'poisoner', 'imp'])
    game = endNight(game)
    game = settle(decide(execute(game, 'imp', 'chef'), 'false'))
    expect(urgent(game)).toBeNull()
    game = endNight(game)
    expect(urgent(game)).not.toBeNull()
    expect(settle(decide(game, 'true')).history.at(-1)?.data.winReason).toBe(
      'all_demons_dead',
    )
  })

  it('executes a Townsfolk who nominates the Virgin', () => {
    const game = day1()
    const next = nominatePlayer(game, id(game, 'monk'), id(game, 'virgin'))
    expect(has(next, 'monk', 'dead')).toBe(true)
    expect(has(next, 'virgin', 'pure')).toBe(false)
    expect(getOpenNomination(next)).toBeNull()
    expect(next.history.at(-1)?.type).toBe('virgin_execution')
  })

  it('goes on to the vote if the nominator is not a Townsfolk', () => {
    const game = day1()
    const next = nominatePlayer(game, id(game, 'butler'), id(game, 'virgin'))
    expect(has(next, 'butler', 'dead')).toBe(false)
    expect(has(next, 'virgin', 'pure')).toBe(false)
    expect(getOpenNomination(reload(next))?.nomineeId).toBe(id(game, 'virgin'))
  })

  it('leaves nobody on the block after a tie', () => {
    let game = day1()
    const five = everyone(game).slice(0, 5)
    game = nominatePlayer(game, id(game, 'monk'), id(game, 'imp'))
    game = recordVotes(game, five)
    expect(getBlockStatus(game)?.playerId).toBe(id(game, 'imp'))
    game = nominatePlayer(game, id(game, 'imp'), id(game, 'monk'))
    game = recordVotes(game, five)
    expect(getBlockStatus(game)).toBeNull()
    game = settle(endDay(game))
    expect(everyone(game)).toHaveLength(9)
  })

  it('lets someone else die instead of the Mayor', () => {
    let game = execute(day1(), 'butler', 'monk')
    game = playTurn(game, 'monk', { targets: ['slayer'] }).game
    game = playTurn(game, 'imp', { targets: ['mayor'] }).game
    expect(has(game, 'mayor', 'dead')).toBe(false)
    game = settle(decide(game, id(game, 'virgin')))
    expect(has(game, 'virgin', 'dead')).toBe(true)
    expect(has(game, 'mayor', 'dead')).toBe(false)
  })

  it('tells the new Imp when the old one dies by choice', () => {
    let game = execute(day1(), 'butler', 'monk')
    game = playTurn(game, 'monk', { targets: ['slayer'] }).game
    game = playTurn(game, 'imp', { targets: ['imp'] }).game
    expect(has(game, 'imp', 'dead')).toBe(true)
    expect(player(game, 'scarlet_woman').roleId).toBe('imp')
    expect(has(game, 'scarlet_woman', 'pending_role_reveal')).toBe(true)
    // They don't kill again tonight.
    expect(waiting(game)).toEqual(['undertaker'])
  })

  it('does not wake someone who died earlier tonight', () => {
    let game = execute(day1(), 'butler', 'monk')
    game = playTurn(game, 'monk', { targets: ['slayer'] }).game
    game = playTurn(game, 'imp', { targets: ['undertaker'] }).game
    expect(waiting(game)).toEqual([])
  })
})
