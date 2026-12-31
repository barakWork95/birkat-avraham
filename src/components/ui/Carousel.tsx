import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from './Icons'

interface CarouselProps {
  /** Names the list for screen readers. */
  label: string
  /** Sits opposite the arrows — a heading, or the filter chips. */
  header?: ReactNode
  /** Layout of the scrolling list: flex or grid, gaps, column widths. */
  listClassName: string
  /** When this changes (a new filter), the list jumps back to its start. */
  resetKey?: string
  /** The `<li>` items. */
  children: ReactNode
}

const ARROW =
  'grid h-10 w-10 place-items-center rounded-full bg-white text-ink shadow-card ring-1 ring-ink/10 transition enabled:hover:text-gold disabled:opacity-35'

/**
 * Carousel — a sideways scroll-snap list, so a long collection keeps a fixed
 * height on the page. Touch devices swipe it; from `sm` up there are arrows,
 * which appear only when there is something to scroll to.
 */
export default function Carousel({ label, header, listClassName, resetKey, children }: CarouselProps) {
  const list = useRef<HTMLUListElement>(null)
  const [edges, setEdges] = useState({ start: true, end: true })

  const measure = useCallback(() => {
    const el = list.current
    if (!el) return
    // scrollLeft is negative in RTL; its magnitude is the distance travelled.
    const travelled = Math.abs(el.scrollLeft)
    const start = travelled < 8
    const end = travelled + el.clientWidth > el.scrollWidth - 8
    setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }))
  }, [])

  useEffect(() => {
    list.current?.scrollTo({ left: 0, behavior: 'instant' })
  }, [resetKey])

  // Items arrive (or get filtered) without resizing the list itself, so
  // re-measure whenever they change as well as when the viewport does.
  useEffect(measure, [measure, children])
  useEffect(() => {
    const el = list.current
    if (!el) return
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [measure])

  const page = (direction: 'next' | 'prev') => {
    const el = list.current
    if (!el) return
    // The page is RTL, so moving on through the list means scrolling left.
    const sign = direction === 'next' ? -1 : 1
    el.scrollBy({ left: sign * el.clientWidth * 0.9, behavior: 'smooth' })
  }

  const scrollable = !(edges.start && edges.end)

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-4">
        <div className="min-w-0 flex-1">{header}</div>
        {scrollable && (
          <div className="hidden shrink-0 gap-2 sm:flex">
            <button onClick={() => page('prev')} disabled={edges.start} aria-label="הקודם" className={ARROW}>
              <ChevronRight className="h-5 w-5" />
            </button>
            <button onClick={() => page('next')} disabled={edges.end} aria-label="הבא" className={ARROW}>
              <ChevronLeft className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>

      {/* Below `lg` the negative margin bleeds the list to the screen edge while
          its items keep the page gutter; the vertical padding leaves room for shadows. */}
      <ul
        ref={list}
        onScroll={measure}
        aria-label={label}
        className={`scrollbar-thin -mx-5 snap-x snap-mandatory scroll-px-5 overflow-x-auto overscroll-x-contain px-5 pb-4 pt-2 sm:-mx-8 sm:scroll-px-8 sm:px-8 lg:-mx-2 lg:scroll-px-2 lg:px-2 ${listClassName}`}
      >
        {children}
      </ul>
    </div>
  )
}
