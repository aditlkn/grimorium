import { expect, it } from 'vitest'
import { getEngineNightQueue, getEngineRoleDefinition } from '../../engine-v2'
import { BUILTIN_SCRIPTS } from '../../scripts'
import { seat } from './table'

it('the Baron is a Minion', () => {
  expect(getEngineRoleDefinition('baron')?.roleTeam).toBe('minion')
})

it('the Baron is never woken', () => {
  for (const night of ['first_night', 'other_night'] as const) {
    const queue = getEngineNightQueue(
      seat(['baron', 'monk', 'empath'], night),
      BUILTIN_SCRIPTS['trouble-brewing'],
    )
    expect(queue.map(({ playerId }) => playerId)).not.toContain('baron')
  }
})
