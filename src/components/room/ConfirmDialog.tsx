import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../atoms'

type Props = {
  title: string
  help: string
  stayLabel: string
  confirmLabel: string
  onStay: () => void
  onConfirm: () => void
}

export function ConfirmDialog({
  title,
  help,
  stayLabel,
  confirmLabel,
  onStay,
  onConfirm,
}: Props) {
  return (
    <Dialog open onOpenChange={(open) => !open && onStay()}>
      <DialogContent className='sm:mx-auto'>
        <DialogHeader className='px-12'>
          <DialogTitle className='text-lg'>{title}</DialogTitle>
          <DialogDescription className='mt-2'>{help}</DialogDescription>
        </DialogHeader>
        <DialogBody className='space-y-2'>
          <Button onClick={onStay} fullWidth variant='gold'>
            {stayLabel}
          </Button>
          <Button onClick={onConfirm} fullWidth variant='ghost'>
            {confirmLabel}
          </Button>
        </DialogBody>
      </DialogContent>
    </Dialog>
  )
}
