import { EffectDefinition } from '../../types'
import type {
  NightFollowUpDefinition,
  NightFollowUpProps,
} from '../../../pipeline/types'
import { StorytellerChoiceScreen } from '../../../../components/screens/SectsAndVioletsActionScreens'
import { getRoleTranslations, useI18n } from '../../../i18n'
import { getTwinChoices, linkTwins } from '../evil-twin-link/twins'

function ChooseTwin({ state, playerId, onComplete }: NightFollowUpProps) {
  const { language } = useI18n()
  const roleT = getRoleTranslations('evil_twin', language)
  const evilTwin = state.players.find((player) => player.id === playerId)
  if (!evilTwin) return null

  return (
    <StorytellerChoiceScreen
      state={state}
      icon='users'
      title={roleT.twinTitle}
      description={roleT.twinDescription}
      confirmLabel={roleT.setupConfirm}
      players={getTwinChoices(state, evilTwin)}
      onConfirm={([counterpartId]) =>
        onComplete({
          entries: [],
          ...linkTwins(state, evilTwin, counterpartId),
        })
      }
    />
  )
}

const followUp: NightFollowUpDefinition = {
  id: 'evil_twin_choose',
  icon: 'users',
  getLabel: () => 'Choose the twin',
  placement: 'before_player_action',
  condition: () => true,
  ActionComponent: ChooseTwin,
}

/**
 * An Evil Twin without a twin. At the start the choice is part of setup; this
 * asks for it when someone becomes the Evil Twin later on.
 */
const definition: EffectDefinition = {
  id: 'evil_twin_unpaired',
  icon: 'users',
  defaultType: 'pending',
  persistence: { targetRoleChange: 'remove' },
  nightFollowUps: [followUp],
}

export default definition
