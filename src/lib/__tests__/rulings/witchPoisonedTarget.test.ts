import { expect, it } from 'vitest'
import { deal, firstDay, give, has, nominate } from './play'

it.each(['poisoned', 'drunk'])(
  'a cursed player who is %s still dies',
  (state) => {
    let game = firstDay(deal('dreamer', 'sage', 'oracle', 'witch', 'vortox'))
    game = give(give(game, 'dreamer', 'witch_curse'), 'dreamer', state)
    expect(has(nominate(game, 'dreamer', 'sage'), 'dreamer', 'dead')).toBe(true)
  },
)
