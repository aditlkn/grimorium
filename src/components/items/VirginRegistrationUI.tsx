import type {
  NominateIntent,
  PipelineInputProps,
} from '../../lib/pipeline/types'
import { useI18n } from '../../lib/i18n'
import { RegistrationPrompt } from './RegistrationPrompt'

/** Asks if someone who could pass for a Townsfolk does so to the Virgin. */
export function VirginRegistrationUI({
  state,
  intent,
  onComplete,
}: PipelineInputProps) {
  const { t } = useI18n()
  const { nominatorId } = intent as NominateIntent
  const nominator = state.players.find((p) => p.id === nominatorId)
  if (!nominator) return null

  return (
    <RegistrationPrompt
      icon='flowerLotus'
      player={nominator}
      question={t.game.virginRegisterQuestion}
      yesLabel={t.game.virginRegisterYes}
      noLabel={t.game.virginRegisterNo}
      onAnswer={onComplete}
    />
  )
}
