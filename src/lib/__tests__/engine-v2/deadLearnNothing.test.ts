import { expect, it } from 'vitest'
import { setEnginePhase } from '../../engine-v2'
import { kill, seat } from './table'

const day = seat(
  ['oracle', 'flowergirl', 'artist', 'sage', 'witch', 'vigormortis'],
  'day',
)
const learners = (state: typeof day) =>
  setEnginePhase(state, 'other_night').pendingInformation.map(
    ({ playerId }) => playerId,
  )

it('a dead Oracle learns nothing', () => {
  expect(learners(day)).toEqual(['oracle', 'flowergirl'])
  expect(learners(kill(day, 'oracle'))).toEqual(['flowergirl'])
})
