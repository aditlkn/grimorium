import { describe, expect, it } from 'vitest'
import { getCircle, SEAT_HEIGHT, SEAT_WIDTH } from './circle'

describe('getCircle', () => {
  const screens = [
    [1920, 1000],
    [1024, 700],
    [390, 740],
  ] as const

  it('keeps every seat on screen and apart, for any table', () => {
    for (const [width, height] of screens) {
      for (let count = 1; count <= 20; count++) {
        const { size, points } = getCircle(count, width, height)
        const halfWidth = (size * SEAT_WIDTH) / 2
        const halfHeight = (size * SEAT_HEIGHT) / 2
        expect(points).toHaveLength(count)
        points.forEach((a, index) => {
          expect(a.x - halfWidth).toBeGreaterThanOrEqual(-0.01)
          expect(a.x + halfWidth).toBeLessThanOrEqual(width + 0.01)
          expect(a.y - halfHeight).toBeGreaterThanOrEqual(-0.01)
          expect(a.y + halfHeight).toBeLessThanOrEqual(height + 0.01)
          for (const b of points.slice(index + 1)) {
            expect(
              Math.abs(a.x - b.x) >= halfWidth * 2 ||
                Math.abs(a.y - b.y) >= halfHeight * 2,
            ).toBe(true)
          }
        })
      }
    }
  })

  it('starts at the top and goes clockwise', () => {
    const { points } = getCircle(8, 1600, 900)
    expect(points[0].x).toBeCloseTo(800)
    expect(points[0].y).toBeLessThan(200)
    expect(points[2].x).toBeGreaterThan(1300)
    expect(points[6].x).toBeLessThan(300)
  })
})
