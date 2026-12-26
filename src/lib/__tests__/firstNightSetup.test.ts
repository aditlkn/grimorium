import { beforeEach, describe, expect, it } from 'vitest'
import {
  addHistoryEntry,
  createGame,
  getPreparedNightActionData,
  recordPreparedNightAction,
  startNight,
} from '../game'
import {
  assignDrunk,
  canMoveDrunk,
  getDrunkPlayer,
  hasBeenTold,
  hasNightBegun,
  needsDrunkAssigned,
} from '../firstNightSetup'
import { getCurrentState } from '../types'
import type { Game } from '../types'
import { isMalfunctioning } from '../effects'

const ROLES = ['washerwoman', 'chef', 'librarian', 'soldier', 'imp']
let game: Game

const player = (roleId: string) =>
  getCurrentState(game).players.find((p) => p.roleId === roleId)!
const prepared = (roleId: string) =>
  getPreparedNightActionData(game, player(roleId).id, roleId)
const prepare = (roleId: string, data: Record<string, unknown>) => {
  game = recordPreparedNightAction(game, player(roleId).id, roleId, data)
}
const act = (roleId: string, systemStepId?: string) => {
  game = addHistoryEntry(game, {
    type: 'night_action',
    message: [],
    data: { playerId: player(roleId).id, roleId, systemStepId },
  })
}

beforeEach(() => {
  game = startNight({
    ...createGame(
      'Test',
      'trouble-brewing',
      ROLES.map((roleId) => ({ name: roleId, roleId })),
    ),
    undealtRoleIds: ['drunk'],
  })
})

describe('assigning the Drunk', () => {
  it('is needed until someone is chosen', () => {
    expect(needsDrunkAssigned(game)).toBe(true)
    game = assignDrunk(game, player('chef').id)
    expect(needsDrunkAssigned(game)).toBe(false)
  })

  it('is not needed when the Drunk is not in play', () => {
    expect(needsDrunkAssigned({ ...game, undealtRoleIds: undefined })).toBe(
      false,
    )
  })

  it('leaves the player their character, but it malfunctions', () => {
    game = assignDrunk(game, player('chef').id)
    expect(player('chef').name).toBe('chef')
    expect(isMalfunctioning(player('chef'))).toBe(true)
  })

  it('moves cleanly to someone else', () => {
    game = assignDrunk(game, player('soldier').id)
    game = assignDrunk(game, player('chef').id)
    expect(getDrunkPlayer(getCurrentState(game))?.roleId).toBe('chef')
    expect(isMalfunctioning(player('soldier'))).toBe(false)
    expect(player('soldier').effects.map((e) => e.type)).toContain('safe')
  })
})

describe('what was already prepared', () => {
  it('is dropped for the new and the previous Drunk', () => {
    game = assignDrunk(game, player('chef').id)
    prepare('chef', { evilPairs: 2, malfunctioned: true })
    prepare('washerwoman', { action: 'see_target', targetId: 'other' })
    game = assignDrunk(game, player('washerwoman').id)
    expect(prepared('chef')).toBeNull()
    expect(prepared('washerwoman')).toBeNull()
  })

  it('is dropped when it points at a player who is now the Drunk', () => {
    prepare('washerwoman', {
      action: 'see_target',
      targetId: player('soldier').id,
    })
    game = assignDrunk(game, player('soldier').id)
    expect(prepared('washerwoman')).toBeNull()
  })

  it('is dropped when it says there are no Outsiders', () => {
    prepare('librarian', { action: 'no_target' })
    game = assignDrunk(game, player('soldier').id)
    expect(prepared('librarian')).toBeNull()
  })

  it('is kept when it is still true, and can be prepared again', () => {
    prepare('washerwoman', {
      action: 'see_target',
      targetId: player('chef').id,
    })
    prepare('imp', { bluffRoleIds: ['monk'] })
    game = assignDrunk(game, player('soldier').id)
    expect(prepared('washerwoman')).not.toBeNull()
    expect(prepared('imp')).not.toBeNull()

    game = assignDrunk(game, player('chef').id)
    expect(prepared('washerwoman')).toBeNull()
    prepare('washerwoman', { action: 'see_target', targetId: 'other' })
    expect(prepared('washerwoman')).not.toBeNull()
  })
})

describe('what can still change once the night begins', () => {
  it('locks only what a player has been told', () => {
    act('washerwoman')
    expect(hasNightBegun(game)).toBe(true)
    expect(hasBeenTold(game, player('washerwoman'), 'washerwoman')).toBe(true)
    expect(hasBeenTold(game, player('chef'), 'chef')).toBe(false)
  })

  it('locks the bluffs once the Demon has had their info', () => {
    expect(hasBeenTold(game, player('imp'), 'imp')).toBe(false)
    act('imp', 'demon_info')
    expect(hasBeenTold(game, player('imp'), 'imp')).toBe(true)
  })

  it('locks the Drunk once a character has acted', () => {
    act('imp', 'demon_info')
    expect(canMoveDrunk(game)).toBe(true)
    act('chef')
    expect(canMoveDrunk(game)).toBe(false)
  })
})
