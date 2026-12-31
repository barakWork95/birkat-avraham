import { ClockIcon } from './ui/Icons'
import { useCollection } from '../hooks/useCollection'
import { useNow } from '../hooks/useNow'
import { useZmanim } from '../hooks/useZmanim'
import { countdown, nextUp } from '../lib/nextTefila'
import type { ScheduleItem } from '../types/models'

/**
 * NextTefila — a slim strip over the top of the hero answering "when is the
 * next prayer?", linking to the full schedule. It overlays the photo instead of
 * pushing it, so the page doesn't jump when the times arrive.
 */
export default function NextTefila() {
  const { items } = useCollection<ScheduleItem>('scheduleTefilot')
  const { zmanim } = useZmanim()
  const next = nextUp(items, zmanim, useNow())
  if (!next) return null

  const isTefila = next.kind === 'tefila'
  const when = isTefila && next.tomorrow ? 'מחר' : countdown(next.inMinutes)
  const details = [when, isTefila ? next.location : ''].filter(Boolean).join(' · ')

  return (
    <a
      href="#schedule"
      className="animate-fade-in absolute inset-x-0 top-0 z-10 border-b border-gold-light/20 bg-ink/75 text-white backdrop-blur-sm transition-colors hover:bg-ink/90"
    >
      <span className="section flex min-h-10 items-center justify-between gap-3 py-2 text-[13px] sm:justify-center sm:text-[15px]">
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <ClockIcon className="hidden h-4 w-4 text-gold-light sm:inline-block" />
          <span className="text-white/70">{isTefila ? 'התפילה הבאה:' : 'שבת שלום ·'}</span>
          <strong className="font-bold">
            {isTefila ? next.name : next.label}{' '}
            <span className="tabular-nums text-gold-light">{next.time}</span>
          </strong>
        </span>
        {details && <span className="truncate text-white/80">{details}</span>}
      </span>
    </a>
  )
}
