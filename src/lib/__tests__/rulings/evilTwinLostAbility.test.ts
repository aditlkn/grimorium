import { describe, expect, it } from 'vitest'
import {
  become,
  deal,
  execute,
  firstDay,
  give,
  kill,
  player,
  winner,
} from './play'

const twins = () => {
  const game = firstDay(
    deal('evil_twin', 'artist', 'sage', 'oracle', 'dreamer', 'vortox'),
  )
  const [evil, good] = ['evil_twin', 'artist'].map((n) => player(game, n).id)
  return give(
    give(game, 'evil_twin', 'evil_twin_link', {
      counterpartId: good,
      isEvilTwin: true,
    }),
    'artist',
    'evil_twin_link',
    { counterpartId: evil, isEvilTwin: false },
  )
}

describe('the good twin is executed after the Evil Twin', () => {
  it('died', () => {
    expect(
      winner(execute(kill(twins(), 'vortox', 'evil_twin'), 'artist')),
    ).toBeNull()
  })

  it('became drunk', () => {
    expect(
      winner(execute(give(twins(), 'evil_twin', 'drunk'), 'artist')),
    ).toBeNull()
  })

  it('became the Witch', () => {
    const game = become(twins(), { evil_twin: { newRoleId: 'witch' } })
    expect(winner(execute(game, 'artist'))).toBeNull()
  })
})

it('evil still wins while the Evil Twin has their ability', () => {
  expect(winner(execute(twins(), 'artist'))).toBe('demon')
})
