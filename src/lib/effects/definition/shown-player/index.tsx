import {
  getEffectTranslations,
  getRoleName,
  interpolate,
  registerEffectTranslations,
} from '../../../i18n'
import type { Language } from '../../../i18n'
import type { NightActionResult } from '../../../roles/types'
import type { EffectDefinition, EffectDescriptionProps } from '../../types'
import { rightEn, wrongEn } from './i18n/en'
import { rightEs, wrongEs } from './i18n/es'

registerEffectTranslations('shown_right', 'en', rightEn)
registerEffectTranslations('shown_right', 'es', rightEs)
registerEffectTranslations('shown_wrong', 'en', wrongEn)
registerEffectTranslations('shown_wrong', 'es', wrongEs)

function ShownDescription({ instance, language }: EffectDescriptionProps) {
  const lang = language as Language
  const t = getEffectTranslations(instance.type, lang)
  return (
    <>
      {interpolate(t.detail as string, {
        viewer: getRoleName(instance.data?.viewerRoleId as string, lang),
        shown: getRoleName(instance.data?.shownRoleId as string, lang),
      })}
    </>
  )
}

/** The player who is the character the Washerwoman, say, was shown. */
export const ShownRight: EffectDefinition = {
  id: 'shown_right',
  icon: 'checkCircle',
  defaultType: 'marker',
  Description: ShownDescription,
}

/** The other player they were shown. */
export const ShownWrong: EffectDefinition = {
  id: 'shown_wrong',
  icon: 'x',
  defaultType: 'marker',
  Description: ShownDescription,
}

/**
 * The Grimoire's markers for two players shown to a Washerwoman, Librarian or
 * Investigator. False information leaves two wrong ones.
 */
export function getShownMarkers(
  result: NightActionResult,
): NightActionResult['addEffects'] {
  const data = result.entries[0]?.data
  if (data?.action !== 'see_target') return undefined

  return Object.fromEntries(
    (data.shownPlayers as string[]).map((playerId) => [
      playerId,
      [
        {
          type:
            playerId === data.targetId && !data.malfunctioned
              ? 'shown_right'
              : 'shown_wrong',
          data: { viewerRoleId: data.roleId, shownRoleId: data.shownRoleId },
          sourcePlayerId: data.playerId as string,
          expiresAt: 'never' as const,
        },
      ],
    ]),
  )
}
