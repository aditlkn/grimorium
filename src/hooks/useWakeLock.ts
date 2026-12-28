import { useEffect } from 'react'

/** Keeps the screen on, where the browser allows it. */
export function useWakeLock(isActive: boolean) {
  useEffect(() => {
    if (!isActive || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let isDone = false

    // The browser lets go whenever the page is hidden, so ask again on return.
    const request = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const next = await navigator.wakeLock.request('screen')
        if (isDone) void next.release()
        else lock = next
      } catch {
        // Not allowed, for example on low battery.
      }
    }

    void request()
    document.addEventListener('visibilitychange', request)
    return () => {
      isDone = true
      document.removeEventListener('visibilitychange', request)
      void lock?.release()
    }
  }, [isActive])
}
