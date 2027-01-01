import type { Language } from '../i18n/types'
import type { RoleId } from './types'

/** What is true of a person in a guide's picture. */
export type GuideMark =
  | 'chosen'
  | 'dead'
  | 'executed'
  | 'nominates'
  | 'poisoned'
  | 'protected'

export type GuideSeat = {
  /** Left out for the character the guide is about, who is shown as "You". */
  name?: string
  /** Their real character. */
  roleId: RoleId
  mark?: GuideMark
  /** The character their holder believes they have (the Drunk). */
  believes?: RoleId
  /** The character they turn into. */
  becomes?: RoleId
  /** The character an ability takes them for. */
  seenAs?: RoleId
}

export type GuideText = {
  title: string
  story: string
  /** What it comes to, in a few words. */
  outcome: string
}

export type GuideScenario = {
  /** Neighbours in the picture sit next to each other. */
  seats: GuideSeat[]
  text: Record<Language, GuideText>
}

/**
 * Teaches players a character through situations that come up in play. Both
 * languages sit together, so that neither can be forgotten.
 */
export type RoleGuide = {
  scenarios: GuideScenario[]
  tips: Record<Language, string[]>
}
