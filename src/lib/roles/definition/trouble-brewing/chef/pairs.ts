import { canRegisterAsAlignment, perceive } from '../../../../pipeline'
import { GameState, PlayerState, isAlive } from '../../../../types'

export type EvilPair = {
  id: string
  players: [PlayerState, PlayerState]
  /** Whether it counts if everyone registers as what they are. */
  isEvil: boolean
  /**
   * Whether the Storyteller can decide that it counts, or that it doesn't.
   * They decide for each pair: a Recluse can register as evil next to one
   * neighbour and as good next to the other.
   */
  isOpen: boolean
}

/** Living neighbours, in circular order, who are or could be an evil pair. */
export function getEvilPairs(
  state: GameState,
  observer: PlayerState,
): EvilPair[] {
  const alive = state.players.filter(isAlive)
  if (alive.length < 2) return []

  return alive.flatMap<EvilPair>((player, index) => {
    const players: EvilPair['players'] = [
      player,
      alive[(index + 1) % alive.length],
    ]
    const isActuallyEvil = (p: PlayerState) =>
      perceive(p, observer, 'alignment', state).alignment === 'evil'
    const isEvil = players.every(isActuallyEvil)
    const canBeEvil = players.every(
      (p) => isActuallyEvil(p) || canRegisterAsAlignment(p, 'evil'),
    )
    const canBeGood = players.some(
      (p) => !isActuallyEvil(p) || canRegisterAsAlignment(p, 'good'),
    )
    if (!canBeEvil) return []
    return {
      id: players.map((p) => p.id).join('|'),
      players,
      isEvil,
      isOpen: canBeGood,
    }
  })
}

/** How many pairs of living evil players sit together. */
export function countEvilPairs(
  state: GameState,
  observer: PlayerState,
): number {
  return getEvilPairs(state, observer).filter((pair) => pair.isEvil).length
}

/**
 * Whether a result prepared earlier still stands. Poison since then can take
 * away a Spy's or Recluse's false registration.
 */
export function arePreparedPairsCurrent(
  pairs: EvilPair[],
  choices: Record<string, boolean> = {},
): boolean {
  const open = pairs.filter((pair) => pair.isOpen)
  return (
    open.length === Object.keys(choices).length &&
    open.every((pair) => pair.id in choices)
  )
}
