import { expect, it } from 'vitest'
import {
  applyRoleAbility,
  resolveStorytellerChoice,
  type EngineState,
} from '../../engine-v2'
import { isDead, kill, poison, seat } from './table'

const night = seat(['imp', 'sage', 'witch', 'artist', 'assassin', 'klutz'])
const choose = (state: EngineState, targetPlayerId: string) =>
  applyRoleAbility(state, 'imp', { kind: 'kill', targetPlayerId })
const demons = (state: EngineState) =>
  state.players.filter(({ roleId }) => roleId === 'imp').map(({ id }) => id)

it('kills the chosen player', () => {
  expect(isDead(choose(night, 'sage'), 'sage')).toBe(true)
  expect(isDead(choose(poison(night, 'imp'), 'sage'), 'sage')).toBe(false)
})

it('the Storyteller picks the new Imp, then the old one dies', () => {
  const asked = choose(night, 'imp')
  const [choice] = asked.pendingStorytellerChoices
  expect(choice.candidatePlayerIds).toEqual(['witch', 'assassin'])
  expect(isDead(asked, 'imp')).toBe(false)

  const passed = resolveStorytellerChoice(asked, choice.id, 'assassin')
  expect(isDead(passed, 'imp')).toBe(true)
  expect(demons(passed)).toEqual(['imp', 'assassin'])
  expect(passed.pendingInformation[0].playerId).toBe('assassin')
})

it('with one living Minion, they become the Imp', () => {
  const passed = choose(kill(night, 'assassin'), 'imp')
  expect(passed.pendingStorytellerChoices).toEqual([])
  expect(demons(passed)).toEqual(['imp', 'witch'])
})

it('with no living Minions, the Imp just dies', () => {
  const alone = choose(kill(kill(night, 'assassin'), 'witch'), 'imp')
  expect(isDead(alone, 'imp')).toBe(true)
  expect(demons(alone)).toEqual(['imp'])
})
