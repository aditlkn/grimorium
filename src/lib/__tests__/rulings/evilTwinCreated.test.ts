import { expect, it } from 'vitest'
import {
  getTwinChoices,
  linkTwins,
} from '../../effects/definition/evil-twin-link/twins'
import {
  applyPipelineChanges,
  getAvailableNightFollowUps,
} from '../../pipeline'
import { startNight } from '../../game'
import { getCurrentState, type Game } from '../../types'
import { become, deal, firstDay, has, player } from './play'

const asked = (game: Game) =>
  getAvailableNightFollowUps(getCurrentState(game), game, { game: {} }).map(
    ({ label, playerName }) => `${playerName}: ${label}`,
  )

it('asks for a twin when the Pit-Hag makes an Evil Twin', () => {
  const night = startNight(
    firstDay(deal('pit_hag', 'artist', 'sage', 'oracle', 'vortox')),
  )
  const game = become(night, {
    artist: { newRoleId: 'evil_twin', newAlignment: 'evil' },
  })
  expect(asked(game)).toContain('artist: Choose the twin')

  const state = getCurrentState(game)
  const twin = player(game, 'artist')
  expect(getTwinChoices(state, twin).map(({ name }) => name)).toEqual([
    'sage',
    'oracle',
  ])

  const linked = applyPipelineChanges(game, {
    entries: [],
    ...linkTwins(state, twin, player(game, 'sage').id),
  })
  expect(has(linked, 'artist', 'evil_twin_link')).toBe(true)
  expect(asked(linked)).toEqual([
    'artist: Reveal Evil Twin',
    'sage: Reveal Evil Twin',
  ])
})

it('a new Evil Twin who is still good gets a twin on the evil side', () => {
  const night = startNight(
    firstDay(deal('pit_hag', 'artist', 'sage', 'oracle', 'vortox')),
  )
  const game = become(night, {
    artist: { newRoleId: 'evil_twin', newAlignment: 'good' },
  })
  expect(
    getTwinChoices(getCurrentState(game), player(game, 'artist')).map(
      ({ name }) => name,
    ),
  ).toEqual(['pit_hag', 'vortox'])
})
