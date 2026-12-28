import { describe, expect, it } from 'vitest'
import {
  applyHostMessage,
  applyPlayerMessage,
  createRoom,
  getHostView,
  getPlayerView,
  getSpectatorView,
  isWaitingForRole,
  joinRoom,
  type Result,
  type Room,
} from './room'

const ok = (result: Result): Room => {
  if ('error' in result) throw new Error(result.error)
  return result.room
}
const host = (room: Room, message: Parameters<typeof applyHostMessage>[1]) =>
  applyHostMessage(room, message, 'new-seat')
const join = (room: Room, name: string) =>
  joinRoom(room, name, name.toLowerCase(), `token-${name}`)

const emptyRoom = (cardCount = 2) =>
  createRoom({ code: 'BCDF', hostToken: 'host', cardCount })
const fullRoom = () => ok(join(ok(join(emptyRoom(), 'Akshay')), 'Priya'))
const startDraw = { type: 'start_draw', isAssigned: false } as const
const drawing = () => ok(host(fullRoom(), startDraw))
const playing = () => {
  let room = drawing()
  for (const [seatId, card] of [
    ['akshay', 2],
    ['priya', 1],
  ] as const) {
    room = ok(applyPlayerMessage(room, seatId, { type: 'claim_card', card }))
    room = ok(applyPlayerMessage(room, seatId, { type: 'mark_seen' }))
  }
  return ok(host(room, { type: 'start_game' }))
}

describe('joining', () => {
  it('turns away repeated, empty and extra names', () => {
    const room = ok(join(emptyRoom(), 'Akshay'))
    expect(join(room, ' akshay ')).toEqual({ error: 'name_taken' })
    expect(join(room, '  ')).toEqual({ error: 'bad_name' })
    expect(join(fullRoom(), 'Sam')).toEqual({ error: 'room_full' })
    expect(join(drawing(), 'Sam')).toEqual({ error: 'already_started' })
  })

  it('lets a player without a phone pick one up later', () => {
    let room = ok(host(emptyRoom(), { type: 'add_seat', name: 'Sam' }))
    expect(getHostView(room, new Set()).seats[0].hasPhone).toBe(false)
    room = ok(joinRoom(room, 'sam', 'ignored', 'new-token'))
    expect(room.seats).toHaveLength(1)
    expect(room.seats[0]).toMatchObject({ id: 'new-seat', token: 'new-token' })
  })

  it('lets the storyteller move a player to another phone', () => {
    const room = ok(host(playing(), { type: 'unlink_phone', seatId: 'priya' }))
    const seat = ok(joinRoom(room, 'Priya', 'x', 'second')).seats[1]
    expect(seat).toMatchObject({ id: 'priya', token: 'second', card: 1 })
  })
})

describe('setting up while players join', () => {
  const setUp = (cardCount: number, scriptRoleIds: string[] = ['imp']) =>
    ({ type: 'set_up', cardCount, scriptRoleIds }) as const

  it('keeps everyone seated when the storyteller changes the game', () => {
    const room = ok(host(fullRoom(), setUp(3)))
    expect(room.seats).toHaveLength(2)
    expect(getPlayerView(room, 'priya')).toMatchObject({
      cardCount: 3,
      scriptRoleIds: ['imp'],
    })
    expect(ok(join(room, 'Sam')).seats).toHaveLength(3)
  })

  it('waits for someone to be removed when there are too many players', () => {
    const room = ok(host(fullRoom(), setUp(1)))
    expect(join(room, 'Sam')).toEqual({ error: 'room_full' })
    expect(host(room, startDraw)).toEqual({ error: 'not_allowed' })
    const fewer = ok(host(room, { type: 'remove_seat', seatId: 'priya' }))
    expect(ok(host(fewer, startDraw)).phase).toBe('draw')
  })

  it('refuses nonsense, and any change once cards are dealt', () => {
    for (const count of [0, 21, 1.5, NaN]) {
      expect(host(fullRoom(), setUp(count))).toEqual({ error: 'not_allowed' })
    }
    expect(host(drawing(), setUp(2))).toEqual({ error: 'not_allowed' })
  })
})

describe('drawing cards', () => {
  it('can hand each seat its own card', () => {
    const room = ok(host(fullRoom(), { type: 'start_draw', isAssigned: true }))
    expect(room.seats.map((seat) => seat.card)).toEqual([1, 2])
    expect(isWaitingForRole(room, 'priya')).toBe(true)
  })

  it('waits for every seat to be filled', () => {
    const room = ok(join(emptyRoom(), 'Akshay'))
    expect(host(room, startDraw)).toEqual({ error: 'not_allowed' })
  })

  it('gives a card to the first to claim it', () => {
    const room = ok(
      applyPlayerMessage(drawing(), 'priya', { type: 'claim_card', card: 1 }),
    )
    expect(
      applyPlayerMessage(room, 'akshay', { type: 'claim_card', card: 1 }),
    ).toEqual({ error: 'card_taken' })
    expect(room.seats.map((seat) => seat.card)).toEqual([null, 1])
  })

  it('never gives anyone a second card, but accepts a repeated claim', () => {
    const claim = (room: Room, card: number) =>
      applyPlayerMessage(room, 'priya', { type: 'claim_card', card })
    const room = ok(claim(drawing(), 1))
    expect(ok(claim(room, 1))).toEqual(room)
    expect(claim(room, 2)).toEqual({ error: 'not_allowed' })
  })

  it('refuses cards that do not exist', () => {
    for (const card of [0, 3, 1.5, NaN]) {
      expect(
        applyPlayerMessage(drawing(), 'priya', { type: 'claim_card', card }),
      ).toEqual({ error: 'not_allowed' })
    }
  })

  it('knows who is waiting to see their character', () => {
    let room = drawing()
    expect(isWaitingForRole(room, 'priya')).toBe(false)
    room = ok(
      applyPlayerMessage(room, 'priya', { type: 'claim_card', card: 1 }),
    )
    expect(isWaitingForRole(room, 'priya')).toBe(true)
    room = ok(applyPlayerMessage(room, 'priya', { type: 'mark_seen' }))
    expect(isWaitingForRole(room, 'priya')).toBe(false)
    room = ok(host(room, { type: 'show_again', seatId: 'priya' }))
    expect(isWaitingForRole(room, 'priya')).toBe(true)
  })

  it('starts the game only once everyone has seen theirs', () => {
    expect(host(drawing(), { type: 'start_game' })).toEqual({
      error: 'not_allowed',
    })
    expect(playing().phase).toBe('playing')
  })
})

describe('what players are sent', () => {
  it('does not say who holds which card', () => {
    const view = getPlayerView(playing(), 'akshay')!
    expect(view.takenCards).toEqual([1, 2])
    expect(view.table).toEqual([
      { id: 'akshay', name: 'Akshay', isDead: false, hasUsedGhostVote: false },
      { id: 'priya', name: 'Priya', isDead: false, hasUsedGhostVote: false },
    ])
    expect(JSON.stringify(view)).not.toMatch(/hostToken|token-/)
  })

  it('gives a shared screen nothing private, not even whose card is whose', () => {
    const view = getSpectatorView(playing(), new Set(['priya']))
    expect(view.phones).toBeNull()
    expect(Object.keys(view).sort()).toEqual([
      'cardCount',
      'code',
      'phase',
      'phones',
      'reveal',
      'scriptRoleIds',
      'stage',
      'table',
      'takenCards',
    ])
    expect(view.reveal).toBeNull()
    expect(JSON.stringify(view)).not.toMatch(/hostToken|token-/)
  })

  it('shows whose phone is connected only until the cards are dealt', () => {
    const room = ok(
      host(
        ok(
          host(fullRoom(), { type: 'set_up', cardCount: 3, scriptRoleIds: [] }),
        ),
        {
          type: 'add_seat',
          name: 'Sam',
        },
      ),
    )
    const connected = new Set(['priya'])
    expect(getSpectatorView(room, connected).phones).toEqual({
      akshay: 'away',
      priya: 'connected',
      'new-seat': 'none',
    })
    expect(getSpectatorView(drawing(), connected).phones).toBeNull()
  })

  it('drops anything extra from the table', () => {
    const seat = {
      id: 'priya',
      name: 'Priya',
      isDead: true,
      hasUsedGhostVote: false,
      roleId: 'imp',
    }
    const room = ok(
      host(playing(), { type: 'update_table', table: [seat], stage: null }),
    )
    expect(JSON.stringify(getPlayerView(room, 'akshay'))).not.toContain('imp')
  })

  it('passes on the stage of the game and nothing else with it', () => {
    const stage = {
      name: 'vote',
      round: 2,
      nominatorId: 'akshay',
      nomineeId: 'priya',
      roleId: 'imp',
    } as const
    const room = ok(host(playing(), { type: 'update_table', table: [], stage }))
    expect(getPlayerView(room, 'akshay')!.stage).toEqual({
      name: 'vote',
      round: 2,
      nominatorId: 'akshay',
      nomineeId: 'priya',
    })
  })

  it('holds the true Grimoire back until the storyteller reveals it', () => {
    const reveal = [{ id: 'priya', roleId: 'imp', isDrunk: false }]
    expect(host(drawing(), { type: 'reveal', reveal })).toEqual({
      error: 'not_allowed',
    })
    expect(getPlayerView(playing(), 'akshay')!.reveal).toBeNull()
    const room = ok(host(playing(), { type: 'reveal', reveal }))
    expect(getPlayerView(room, 'akshay')!.reveal).toEqual(reveal)
  })
})
