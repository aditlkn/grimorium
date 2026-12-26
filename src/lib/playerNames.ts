/** Names that differ only in capitals or spacing count as the same name. */
function normalizePlayerName(name: string): string {
  return name.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase()
}

/** The name in `otherNames` that would be confused with `name`, if any. */
export function findSameName(
  name: string,
  otherNames: string[],
): string | undefined {
  const normalized = normalizePlayerName(name)
  if (!normalized) return undefined
  return otherNames
    .find((other) => normalizePlayerName(other) === normalized)
    ?.trim()
}
