import { describe, expect, it } from 'vitest'
import { getTableLayout } from '../tableSeats'

const COUNTS = Array.from({ length: 20 }, (_, i) => i + 1)

describe('getTableLayout', () => {
  it.each(COUNTS)('gives each of %i players a place of their own', (count) => {
    const { seats, columns, rows } = getTableLayout(count)
    expect(seats).toHaveLength(count)
    for (const seat of seats) {
      expect(seat.halfColumn).toBeGreaterThanOrEqual(0)
      expect(seat.halfColumn).toBeLessThanOrEqual((columns - 1) * 2)
      expect(seat.row).toBeLessThan(rows)
    }
    seats.forEach((a, i) =>
      seats.slice(i + 1).forEach((b) => {
        // Seats are two half columns wide.
        const overlaps =
          a.row === b.row && Math.abs(a.halfColumn - b.halfColumn) < 2
        expect(overlaps).toBe(false)
      }),
    )
  })

  it.each(COUNTS.filter((n) => n >= 5))(
    'keeps neighbours next to each other with %i players',
    (count) => {
      const { seats } = getTableLayout(count)
      seats.forEach((seat, i) => {
        const next = seats[(i + 1) % count]
        expect(Math.abs(seat.row - next.row)).toBeLessThanOrEqual(1)
        expect(Math.abs(seat.halfColumn - next.halfColumn)).toBeLessThanOrEqual(
          2,
        )
      })
    },
  )
})
