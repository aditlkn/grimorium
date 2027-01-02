/** Differs each time the app loads, so a saved game's ids are never reused. */
const session = Math.random().toString(36).slice(2, 8)
let nextId = 1

export function createEngineId(prefix: string): string {
  return `${prefix}-${session}-${nextId++}`
}
