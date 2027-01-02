import { useI18n, interpolate } from '../../lib/i18n'
import { RoomQr } from './RoomQr'

/** The code to read out, and a QR code that joins straight away. */
export function RoomInvite({ code }: { code: string }) {
  const { t } = useI18n()
  return (
    <div className='flex items-center gap-4 rounded-2xl border border-mystic-gold/20 bg-white/5 p-3'>
      <RoomQr code={code} className='w-32 h-32 shrink-0 rounded-lg' />
      <div className='min-w-0'>
        <p className='text-xs text-parchment-400'>{t.room.codeLabel}</p>
        <p className='font-tarot text-3xl tracking-[0.15em] text-mystic-gold'>
          {code}
        </p>
        <p className='mt-1 text-xs text-parchment-400 break-words'>
          {interpolate(t.room.scanToJoin, { site: window.location.host })}
        </p>
      </div>
    </div>
  )
}
