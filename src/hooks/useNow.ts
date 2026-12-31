import { useEffect, useState } from 'react'

/** The wall clock in Israel, wherever the visitor is. */
const israelNow = () =>
  new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Jerusalem' }))

/** The current time in Israel, refreshed on the minute. */
export function useNow(): Date {
  const [now, setNow] = useState(israelNow)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const schedule = () => {
      timer = setTimeout(
        () => {
          setNow(israelNow())
          schedule()
        },
        60_000 - (Date.now() % 60_000),
      )
    }
    schedule()
    // Timers sleep with a locked phone; catch up as soon as the page is back.
    const onVisible = () => document.visibilityState === 'visible' && setNow(israelNow())
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])
  return now
}
