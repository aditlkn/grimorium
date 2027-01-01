import { useState } from 'react'
import { EffectDefinition, EffectConfigEditorProps } from '../../types'
import {
  registerEffectTranslations,
  getEffectTranslations,
} from '../../../i18n'
import type { Language } from '../../../i18n'
import { Button } from '../../../../components/atoms'
import { PlayerPickerList } from '../../../../components/inputs'

import en from './i18n/en'
import es from './i18n/es'

registerEffectTranslations('butler_master', 'en', en)
registerEffectTranslations('butler_master', 'es', es)

function ButlerMasterConfigEditor({
  data,
  state,
  playerId,
  language,
  onSave,
  onCancel,
}: EffectConfigEditorProps) {
  const t = getEffectTranslations('butler_master', language as Language)
  const [selectedMasterId, setSelectedMasterId] = useState<string | null>(
    (data?.masterId as string) ?? null,
  )

  // Show all players except the Butler themselves
  const players = state.players.filter((p) => p.id !== playerId)

  const handleSave = () => {
    if (!selectedMasterId) return
    onSave({ ...data, masterId: selectedMasterId })
  }

  return (
    <div className='space-y-4'>
      <p className='text-parchment-300 text-xs font-bold uppercase tracking-wider'>
        {t.configSelectMaster as string}
      </p>
      <div className='max-h-72 overflow-y-auto'>
        <PlayerPickerList
          players={players}
          selected={selectedMasterId ? [selectedMasterId] : []}
          onSelect={setSelectedMasterId}
          variant='gold'
        />
      </div>

      <div className='flex gap-2 pt-2'>
        <Button onClick={onCancel} variant='ghost' className='flex-1'>
          {t.configCancel as string}
        </Button>
        <Button
          onClick={handleSave}
          variant='primary'
          className='flex-1'
          disabled={!selectedMasterId}
        >
          {t.configSave as string}
        </Button>
      </div>
    </div>
  )
}

import { hasEffect } from '../../../types'

/**
 * Butler Master — marks which player is the Butler's chosen master.
 *
 * The Butler may only vote if their master is also voting.
 * This effect is applied to the Butler (not the master) each night
 * and stores the master's player ID in `data.masterId`.
 *
 * Voting restriction is enforced visually in VotingPhase — the narrator
 * sees a prominent indicator and manually enforces the rule, consistent
 * with how the physical game works.
 */
const definition: EffectDefinition = {
  id: 'butler_master',
  icon: 'handHeart',
  defaultType: 'marker',
  reminder: {
    // The effect is on the Butler, but the token belongs beside their master.
    describe: (instance, player) =>
      typeof instance.data?.masterId === 'string'
        ? { holderId: instance.data.masterId, otherId: player.id }
        : null,
  },
  persistence: {
    targetRoleChange: 'remove',
  },
  ConfigEditor: ButlerMasterConfigEditor,
  preventsVoting: true,
  canVote: (player, _state, votes) => {
    // If the Butler is dead, they lose their ability, so the restriction lifts
    if (hasEffect(player, 'dead')) return true

    // If we're not in an active voting session or don't have vote data, default allow so they aren't fully disabled globally
    if (!votes) return true

    // Check if the master has voted
    const masterId = player.effects.find((e) => e.type === 'butler_master')?.data?.masterId as string
    if (!masterId) return true // No master assigned, no restriction

    // Can only vote if the master has voted
    return !!votes[masterId]
  }
}

export default definition
