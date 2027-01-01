import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ShiurCard from '../components/shiurim/ShiurCard'
import SiteLayout from '../components/SiteLayout'
import { SearchIcon } from '../components/ui/Icons'
import { useHead } from '../hooks/useHead'
import { useShiurLibrary } from '../hooks/useShiurLibrary'
import { LIBRARY_META } from '../lib/seo'
import { searchShiurim } from '../lib/shiurSearch'

const PAGE = 24
const LENGTHS = [
  { value: '', label: 'הכול' },
  { value: 'full', label: 'שיעורים מלאים' },
  { value: 'short', label: 'קצרים' },
]

/** Searches worth one tap, by what the rav teaches most. */
const SUGGESTIONS = ['הלכות שבת', 'פרשת השבוע', 'שלום בית', 'חינוך ילדים', 'אמונה', 'תשובה']

const CHIP = 'shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-all'
const chip = (on: boolean) =>
  `${CHIP} ${on ? 'bg-gold text-white shadow-gold' : 'bg-white text-ink/70 ring-1 ring-ink/10 hover:text-gold'}`

/**
 * ShiurimPage — the whole channel, searchable. The search, filters and how far
 * the list is open live in the URL, so a result can be shared and "back" from a
 * shiur returns to the same list.
 */
export default function ShiurimPage() {
  useHead(LIBRARY_META)
  const { videos, loading } = useShiurLibrary()
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const length = params.get('length') ?? ''
  const pages = Math.max(1, Number(params.get('pages')) || 1)

  // Typed text shows at once; the URL (and the list) follow a moment later.
  const [text, setText] = useState(query)
  useEffect(() => setText(query), [query])

  const change = (patch: Record<string, string>) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (!('pages' in patch)) next.delete('pages')
        for (const [k, v] of Object.entries(patch)) v ? next.set(k, v) : next.delete(k)
        return next
      },
      { replace: true, preventScrollReset: true },
    )
  useEffect(() => {
    if (text.trim() === query) return
    const timer = setTimeout(() => change({ q: text.trim() }), 250)
    return () => clearTimeout(timer)
  }, [text])

  const found = useMemo(
    () => searchShiurim(length ? videos.filter((v) => v.format === length) : videos, query),
    [videos, query, length],
  )
  const shown = found.slice(0, pages * PAGE)
  const filtered = Boolean(query || length)

  return (
    <SiteLayout>
      <section className="section py-10 sm:py-14">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-ink sm:text-4xl">שיעורי הרב</h1>
          <div className="gold-rule" />
          <p className="mt-4 text-ink-muted">כל השיעורים והסרטונים של הרב איתן אברהם שליט״א</p>
        </div>

        <div role="search" className="relative mx-auto mt-8 max-w-2xl">
          <SearchIcon className="pointer-events-none absolute right-5 top-1/2 h-5 w-5 -translate-y-1/2 text-gold" />
          <input
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label="חיפוש שיעור"
            placeholder="מה תרצו ללמוד?"
            className="w-full rounded-full border border-ink/15 bg-white py-4 pe-5 ps-14 text-base text-ink shadow-card placeholder:text-ink-muted focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20 sm:text-lg"
          />
        </div>

        <div className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => change({ q: s })}
              className="py-1.5 font-medium text-gold-hover underline-offset-4 hover:underline"
            >
              {s}
            </button>
          ))}
        </div>

        <div className="mt-4 flex justify-center gap-2">
          {LENGTHS.map((l) => (
            <button
              key={l.value}
              onClick={() => change({ length: l.value })}
              aria-pressed={length === l.value}
              className={chip(length === l.value)}
            >
              {l.label}
            </button>
          ))}
        </div>
        <p className="mt-8 text-sm text-ink-muted" aria-live="polite">
          {loading && videos.length === 0
            ? 'טוען שיעורים…'
            : found.length === 1
              ? 'נמצא סרטון אחד'
              : found.length > 0 && `${found.length} סרטונים`}
        </p>

        {found.length > 0 ? (
          <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((video) => (
              <li key={video.id}>
                <ShiurCard video={video} fullDate />
              </li>
            ))}
          </ul>
        ) : (
          !loading && (
            <div className="card mx-auto mt-4 max-w-lg p-8 text-center">
              <p className="font-heading text-lg font-bold text-ink">לא נמצאו שיעורים</p>
              <p className="mt-2 text-ink-muted">נסו מילה אחת, או חפשו בכל השיעורים.</p>
              {filtered && (
                <button
                  onClick={() => {
                    setText('')
                    change({ q: '', length: '' })
                  }}
                  className="btn-outline mt-5"
                >
                  הצגת כל השיעורים
                </button>
              )}
            </div>
          )
        )}

        {found.length > shown.length && (
          <div className="mt-8 text-center">
            <button onClick={() => change({ pages: String(pages + 1) })} className="btn-outline">
              הצגת שיעורים נוספים
            </button>
          </div>
        )}
      </section>
    </SiteLayout>
  )
}
