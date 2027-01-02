import { RoleDefinition, SetupActionProps } from '../../../types'
import { isAlive } from '../../../../types'
import {
  registerRoleTranslations,
  getRoleTranslations,
  useI18n,
} from '../../../../i18n'
import { getTwinChoices, linkTwins } from '../../../../effects/definition/evil-twin-link/twins'
import { DefaultRoleReveal } from '../../../../../components/items/DefaultRoleReveal'
import { StorytellerChoiceScreen } from '../../../../../components/screens/SectsAndVioletsActionScreens'

import en from './i18n/en'
import es from './i18n/es'

registerRoleTranslations('evil_twin', 'en', en)
registerRoleTranslations('evil_twin', 'es', es)

function EvilTwinSetupAction({ player, state, onComplete }: SetupActionProps) {
  const { language } = useI18n()
  const roleT = getRoleTranslations('evil_twin', language)
  const availablePlayers = getTwinChoices(state, player)

  return (
    <StorytellerChoiceScreen
      state={state}
      icon='users'
      title={roleT.setupTitle}
      description={roleT.setupDescription}
      confirmLabel={roleT.setupConfirm}
      players={availablePlayers}
      selectionCount={1}
      onConfirm={(ids) => {
        const counterpartId = ids[0]
        if (!counterpartId) return

        onComplete(linkTwins(state, player, counterpartId))
      }}
    />
  )
}

const definition: RoleDefinition = {
  id: 'evil_twin',
  roleTeam: 'minion',
  icon: 'users',
  nightOrder: null,
  chaos: 84,
  shouldWake: (_game, player) => isAlive(player),
  RoleReveal: DefaultRoleReveal,
  initialEffects: [{ type: 'evil_twin_unpaired', expiresAt: 'never' }],
  NightAction: null,
  SetupAction: EvilTwinSetupAction,
}

export default definition
