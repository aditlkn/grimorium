import type { RoleId } from './roles/types'
import { getDealtRoleIds } from './scripts/drunk'

/** The roles that go on the cards, in a random order. */
export function dealRoles(selectedRoles: readonly string[]): RoleId[] {
  const cards = getDealtRoleIds(selectedRoles)
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[cards[i], cards[j]] = [cards[j], cards[i]]
  }
  return cards
}
