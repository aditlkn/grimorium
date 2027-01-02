import { expect, it } from 'vitest'
import { startNight } from '../../game'
import { deal, execute, firstDay, give, has, kill, player } from './play'

const attackDead = (victim: string, demon = 'vortox') => {
  const day = firstDay(deal(victim, 'sage', 'oracle', 'artist', 'witch', demon))
  // Put it back as it was before the attack, whatever their death caused.
  const night = startNight(execute(day, victim))
  return { night, after: kill(night, demon, victim) }
}

it.each(['barber', 'sweetheart', 'klutz'])(
  'attacking a dead %s does not count as a new death',
  (victim) => {
    const { night, after } = attackDead(victim)
    const effects = (game: typeof night) =>
      game.history
        .at(-1)!
        .stateAfter.players.map((p) => p.effects.map(({ type }) => type))
    expect(effects(after)).toEqual(effects(night))
  },
)

it('the Fang Gu does not jump to a dead Outsider', () => {
  const { after } = attackDead('mutant', 'fang_gu')
  expect(player(after, 'mutant').roleId).toBe('mutant')
  expect(has(after, 'fang_gu', 'dead')).toBe(false)
})

it('a living player still dies', () => {
  const night = startNight(firstDay(deal('sage', 'oracle', 'artist', 'vortox')))
  expect(
    has(give(kill(night, 'vortox', 'sage'), 'oracle', 'safe'), 'sage', 'dead'),
  ).toBe(true)
})
