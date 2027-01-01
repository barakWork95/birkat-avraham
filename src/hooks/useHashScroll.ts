import { useEffect } from 'react'

/** How long content above the target may still be arriving and pushing it down. */
const SETTLE_MS = 3000

/**
 * Arriving at "/#donate" from elsewhere: scroll to the section once it exists,
 * and hold it there while the page above fills in — until the visitor scrolls.
 */
export function useHashScroll(ready: boolean) {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1))
    if (!ready || !id) return
    const align = () =>
      document.getElementById(id)?.scrollIntoView({ behavior: 'instant', block: 'start' })
    align()
    const observer = new ResizeObserver(align)
    observer.observe(document.body)
    const stop = () => observer.disconnect()
    const timer = setTimeout(stop, SETTLE_MS)
    const events = ['wheel', 'touchstart', 'keydown', 'mousedown'] as const
    events.forEach((e) => window.addEventListener(e, stop, { once: true, passive: true }))
    return () => {
      stop()
      clearTimeout(timer)
      events.forEach((e) => window.removeEventListener(e, stop))
    }
  }, [ready])
}
