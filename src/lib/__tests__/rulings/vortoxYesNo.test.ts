import type { ComponentProps } from 'react'
import { expect, it, vi } from 'vitest'
import { StorytellerBooleanScreen } from '../../../components/screens/SectsAndVioletsActionScreens'
import { resolveVote, startNight } from '../../game'
import { getRole } from '../../roles'
import { getCurrentState, type Game } from '../../types'
import { deal, firstDay, nominate, player } from './play'
import { openScreen } from './screen'

vi.mock('react', async (load) =>
  (await import('./screen')).steppable(await load<object>()),
)

/** Tonight, after a day on which `nominator` nominated and `voter` voted. */
const after = (nominator: string, voter: string, demon = 'vortox') => {
  let game = firstDay(
    deal('flowergirl', 'town_crier', 'seamstress', 'sage', 'witch', demon),
  )
  game = nominate(game, nominator, 'sage')
  game = resolveVote(game, player(game, 'sage').id, 1, [player(game, voter).id])
  return startNight(game)
}
const open = (game: Game, name: string) =>
  openScreen(getRole(name)!.NightAction!, {
    game,
    state: getCurrentState(game),
    player: player(game, name),
    onComplete: () => {},
  } as never)
/** The answers the Storyteller can give: [yes, no]. */
const answers = (turn: ReturnType<typeof open>) =>
  openScreen(
    StorytellerBooleanScreen,
    turn.part<ComponentProps<typeof StorytellerBooleanScreen>>('trueLabel'),
  )
    .buttons()
    .slice(-2)
    .map(({ disabled }) => !disabled)

it('the Demon voted, so the Flowergirl must hear "no"', () => {
  expect(answers(open(after('sage', 'vortox'), 'flowergirl'))).toEqual([
    false,
    true,
  ])
})

it('no Minion nominated, so the Town Crier must hear "yes"', () => {
  expect(answers(open(after('sage', 'vortox'), 'town_crier'))).toEqual([
    true,
    false,
  ])
})

it('the Witch and the Demon are on the same side, so the Seamstress must hear "different"', () => {
  const game = after('sage', 'sage')
  const turn = open(game, 'seamstress')
  turn.pick(player(game, 'witch').id)
  turn.pick(player(game, 'vortox').id)
  turn.next()
  expect(answers(turn)).toEqual([false, true])
})
