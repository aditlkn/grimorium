import { useMemo } from 'react'
import { encode } from 'uqr'
import { cn } from '../../lib/utils'

type Props = { code: string; className?: string }

/** Opens the join page with the code filled in. */
export function RoomQr({ code, className }: Props) {
  const link = `${window.location.origin}${import.meta.env.BASE_URL}join/${code}`
  const { size, path } = useMemo(() => {
    const qr = encode(link)
    const squares = qr.data.flatMap((row, y) =>
      row.flatMap((isDark, x) => (isDark ? [`M${x} ${y}h1v1h-1z`] : [])),
    )
    return { size: qr.size, path: squares.join('') }
  }, [link])

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering='crispEdges'
      className={cn('bg-white', className)}
      role='img'
      aria-label={link}
    >
      <path d={path} fill='#000' />
    </svg>
  )
}
