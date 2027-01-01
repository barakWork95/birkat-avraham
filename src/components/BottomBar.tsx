import type { ReactNode } from 'react'
import { ClockIcon, HeartIcon, PinIcon, PlayIcon } from './ui/Icons'
import HomeLink from './HomeLink'
import { useInfo } from '../hooks/useInfo'
import { useOptionalSections } from '../hooks/useOptionalSections'
import { wazeUrl } from '../lib/maps'

const ITEM =
  'flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold'

const LINK = `${ITEM} text-ink-soft active:bg-gold/10`

const Item = ({
  href,
  external,
  icon,
  label,
}: {
  href: string
  external?: boolean
  icon: ReactNode
  label: string
}) =>
  external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={LINK}>
      {icon}
      {label}
    </a>
  ) : (
    <HomeLink href={href} className={LINK}>
      {icon}
      {label}
    </HomeLink>
  )

/**
 * BottomBar — the phone's thumb-reach shortcuts: the four things people open
 * the site for. App reserves matching space under the footer, so it never
 * covers the end of the page.
 */
export default function BottomBar({ onDonate }: { onDonate: () => void }) {
  const { mapQuery } = useInfo()
  const visible = useOptionalSections()

  return (
    <nav
      aria-label="קיצורי דרך"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-ink/10 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(26,17,16,0.08)] backdrop-blur sm:hidden"
    >
      <div className="flex h-[3.75rem] gap-1 px-2 py-1.5">
        <button
          onClick={onDonate}
          className={`${ITEM} bg-gradient-to-l from-gold to-gold-light text-white`}
        >
          <HeartIcon className="h-5 w-5" />
          תרומה
        </button>
        <Item href="#schedule" icon={<ClockIcon className="h-5 w-5 text-gold" />} label="זמנים" />
        {visible.shiurim && (
          <Item href="#shiurim" icon={<PlayIcon className="h-5 w-5 text-gold" />} label="שיעורים" />
        )}
        {mapQuery && (
          <Item
            href={wazeUrl(mapQuery)}
            external
            icon={<PinIcon className="h-5 w-5 text-gold" />}
            label="ניווט"
          />
        )}
      </div>
    </nav>
  )
}
