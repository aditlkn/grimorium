import { expect, it } from 'vitest'
import { mergeNightDashboardItems } from '../../../components/screens/NightDashboard'
import { getNightRolesStatus, startNight } from '../../game'
import { getAvailableNightFollowUps } from '../../pipeline'
import { getCurrentState } from '../../types'
import { deal, execute, firstDay } from './play'

it('the Demon kills, then may swap two players, then the Dreamer wakes', () => {
  const day = firstDay(deal('dreamer', 'barber', 'sage', 'witch', 'vortox'))
  const night = startNight(execute(day, 'barber'))
  const order = mergeNightDashboardItems(
    getNightRolesStatus(night),
    getAvailableNightFollowUps(getCurrentState(night), night, { game: {} }),
  ).map(({ type, data }) =>
    type === 'night_follow_up' ? 'Barber swap' : data.roleId,
  )

  expect(order.slice(-3)).toEqual(['vortox', 'Barber swap', 'dreamer'])
})
