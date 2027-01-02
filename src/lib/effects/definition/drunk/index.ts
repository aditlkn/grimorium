import { EffectDefinition } from '../../types'
import { registerEffectTranslations } from '../../../i18n'

import en from './i18n/en'
import es from './i18n/es'

registerEffectTranslations('drunk', 'en', en)
registerEffectTranslations('drunk', 'es', es)

/**
 * Drunk effect — permanently causes the player's ability to malfunction.
 *
 * The Drunk is an Outsider who believes they are a Townsfolk. At game setup,
 * the narrator chooses which Townsfolk role the Drunk believes they are.
 * The Drunk's `roleId` is then changed to that Townsfolk role, and this
 * effect is applied permanently.
 *
 * For the Drunk, the perception modifier ensures that any role checking this
 * player's identity (Undertaker, Ravenkeeper, Washerwoman, etc.) sees "Drunk"
 * and "Outsider" instead of the believed Townsfolk role. Players made drunk by
 * someone else (Sweetheart, Philosopher) have no `actualRole`, and are seen as
 * who they are.
 *
 * Unlike Recluse's `canRegisterAs`, this does NOT declare `canRegisterAs`
 * because the misregistration is unconditional — no narrator configuration
 * step should be triggered by `getAmbiguousPlayers()`.
 *
 * Instance data: `{ actualRole: "drunk" }` — preserves the ground truth.
 */
const definition: EffectDefinition = {
  id: 'drunk',
  icon: 'beer',
  defaultType: 'nerf',
  reminder: {
    describe: (instance) =>
      instance.data?.actualRole === 'drunk' ? { line: 'tokenLineTheDrunk' } : {},
  },
  poisonsAbility: true,
  perceptionModifiers: [
    {
      context: ['role', 'roleTeam'],
      modify: (perception, _target, _observer, _state, data) =>
        data?.actualRole === 'drunk'
          ? { ...perception, roleId: 'drunk', roleTeam: 'outsider' }
          : perception,
    },
  ],
}

export default definition
