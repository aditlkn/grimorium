import type { InformationPacket } from '../engine-v2/types'

/** What a player learns, without the wording. */
export type Shown =
  | { kind: 'number'; value: number }
  | { kind: 'yes_no'; value: boolean; playerIds: string[] }
  | { kind: 'role'; roleId: string; playerId: string }
  | { kind: 'role_among_two'; roleId: string; playerIds: string[] }
  | { kind: 'new_role'; roleId: string }
  | { kind: 'grimoire' }
  | { kind: 'nobody' }

/** `seats` orders players as they sit, as the first one given is the answer. */
export function readPacket(
  { fragments }: Pick<InformationPacket, 'fragments'>,
  seats: string[],
): Shown {
  const playerIds = fragments
    .flatMap((part) => (part.kind === 'player' ? [part.playerId] : []))
    .sort((a, b) => seats.indexOf(a) - seats.indexOf(b))
  const roleIds = fragments.flatMap((part) =>
    part.kind === 'role' ? [part.roleId] : [],
  )

  for (const part of fragments) {
    if (part.kind === 'number') return { kind: 'number', value: part.value }
    if (part.kind === 'boolean') {
      return { kind: 'yes_no', value: part.value, playerIds }
    }
  }

  const [roleId] = roleIds
  if (!roleId) return { kind: 'nobody' }
  if (roleIds.length > 1) return { kind: 'grimoire' }
  if (playerIds.length === 0) return { kind: 'new_role', roleId }
  return playerIds.length === 1
    ? { kind: 'role', roleId, playerId: playerIds[0] }
    : { kind: 'role_among_two', roleId, playerIds }
}

/** Being told of a new character, which can happen on top of a player's turn. */
export function isRoleChange(packet: InformationPacket): boolean {
  return readPacket(packet, []).kind === 'new_role'
}
