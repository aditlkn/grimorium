export type Point = { x: number; y: number }

/** How much room a seat takes, compared with its size. */
export const SEAT_WIDTH = 1.15
export const SEAT_HEIGHT = 1

const STEPS = 720

/** Evenly spaced points on an oval, clockwise from the top. */
function getPoints(count: number, center: Point, radius: Point): Point[] {
  const at = (step: number): Point => {
    const angle = (step / STEPS) * 2 * Math.PI
    return {
      x: center.x + radius.x * Math.sin(angle),
      y: center.y - radius.y * Math.cos(angle),
    }
  }
  // Equal angles would crowd the narrow ends, so walk equal distances.
  const lengths = [0]
  for (let step = 1; step <= STEPS; step++) {
    const [from, to] = [at(step - 1), at(step)]
    lengths.push(lengths[step - 1] + Math.hypot(to.x - from.x, to.y - from.y))
  }
  return Array.from({ length: count }, (_, index) => {
    const distance = (index / count) * lengths[STEPS]
    return at(lengths.findIndex((length) => length >= distance))
  })
}

/** Seats around an oval that fills the space, as large as they fit. */
export function getCircle(
  count: number,
  width: number,
  height: number,
): { size: number; points: Point[] } {
  const center = { x: width / 2, y: height / 2 }
  let size = Math.min(height * 0.27, width * 0.25)
  for (;;) {
    const [seatWidth, seatHeight] = [size * SEAT_WIDTH, size * SEAT_HEIGHT]
    const points = getPoints(count, center, {
      x: (width - seatWidth) / 2,
      y: (height - seatHeight) / 2,
    })
    const isCrowded = points.some((a, index) =>
      points
        .slice(index + 1)
        .some(
          (b) =>
            Math.abs(a.x - b.x) < seatWidth && Math.abs(a.y - b.y) < seatHeight,
        ),
    )
    if (!isCrowded || size < 20) return { size, points }
    size *= 0.96
  }
}
