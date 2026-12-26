export type TableSeat = {
  /** Counted in half seats, so a shorter row can sit in the middle. */
  halfColumn: number
  row: number
}

export type TableLayout = {
  columns: number
  rows: number
  seats: TableSeat[]
}

/**
 * Seats players around a rectangular table, clockwise from the top left. Every
 * seat has a place of its own, however many players there are, which a circle
 * can't offer on a phone.
 */
export function getTableLayout(count: number): TableLayout {
  const columns = Math.min(count, count > 8 ? 4 : 3)
  const rest = count - columns
  // The bottom row takes whichever number leaves the two sides even.
  const evenBottom = (rest - columns) % 2 === 0 ? columns : columns - 1
  const bottom = Math.min(rest, evenBottom)
  const side = (rest - bottom) / 2
  const rows = 1 + side + (bottom > 0 ? 1 : 0)
  const lastHalfColumn = (columns - 1) * 2

  const across = (length: number, row: number): TableSeat[] =>
    Array.from({ length }, (_, i) => ({
      halfColumn: columns - length + i * 2,
      row,
    }))
  const down = (halfColumn: number): TableSeat[] =>
    Array.from({ length: side }, (_, i) => ({ halfColumn, row: i + 1 }))

  return {
    columns,
    rows,
    seats: [
      ...across(columns, 0),
      ...down(lastHalfColumn),
      ...across(bottom, rows - 1).reverse(),
      ...down(0).reverse(),
    ],
  }
}
