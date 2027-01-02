import { expect, it } from 'vitest'
import { getRole } from '../../roles'
import { applyDistributionModifiers } from '../../scripts'

const withVigormortis = (townsfolk: number, outsider: number) =>
  applyDistributionModifiers({ townsfolk, outsider, minion: 1, demon: 1 }, [
    getRole('vigormortis')!.distributionModifier,
  ])

it('nine players: one Outsider becomes a Townsfolk', () => {
  expect(withVigormortis(5, 2)).toMatchObject({ townsfolk: 6, outsider: 1 })
})

it('seven players: there is no Outsider to take away', () => {
  expect(withVigormortis(5, 0)).toMatchObject({ townsfolk: 5, outsider: 0 })
})
