import { useState } from 'react'
import { useI18n, getRoleName } from '../../lib/i18n'
import { getCurrentRole } from '../../lib/identity'
import { canBeDrunk } from '../../lib/scripts/drunk'
import type { PlayerState } from '../../lib/types'
import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Icon,
} from '../atoms'
import { PlayerCard, PlayerCardGrid } from '../inputs/PlayerCard'

type Props = {
  players: PlayerState[]
  currentDrunkId?: string
  onAssign: (playerId: string) => void
  onClose: () => void
}

/** Lets the storyteller pick which Townsfolk player is the Drunk. */
export function AssignDrunkSheet({
  players,
  currentDrunkId,
  onAssign,
  onClose,
}: Props) {
  const { t, language } = useI18n()
  const [pickedId, setPickedId] = useState(currentDrunkId)

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='sm:mx-auto'>
        <DialogHeader className='px-12'>
          <DialogTitle className='text-lg'>{t.newGame.assignDrunk}</DialogTitle>
          <DialogDescription className='mt-2'>
            {t.newGame.drunkPlayerHelp}
          </DialogDescription>
        </DialogHeader>
        <DialogBody className='px-4 pb-4'>
          <PlayerCardGrid>
            {players.map((player) => {
              const role = getCurrentRole(player)
              if (!role || !canBeDrunk(role.id)) return null

              return (
                <PlayerCard
                  key={player.id}
                  name={player.name}
                  icon={
                    <Icon
                      name={role.icon}
                      size='xl'
                      className='text-mystic-gold'
                    />
                  }
                  detail={getRoleName(role.id, language)}
                  isSelected={player.id === pickedId}
                  selectedIcon='beer'
                  variant='gold'
                  onClick={() => setPickedId(player.id)}
                />
              )
            })}
          </PlayerCardGrid>
        </DialogBody>
        <div className='px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] border-t border-white/10'>
          <Button
            onClick={() => pickedId && onAssign(pickedId)}
            disabled={!pickedId}
            fullWidth
            size='lg'
            variant='gold'
          >
            {t.common.confirm}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
