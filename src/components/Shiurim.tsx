import { useEffect, useMemo, useRef, useState } from 'react'
import SectionTitle from './ui/SectionTitle'
import VideoModal from './VideoModal'
import { ChevronLeft, ChevronRight, PlayIcon, WhatsAppIcon, YouTubeIcon } from './ui/Icons'

import { useCollection } from '../hooks/useCollection'
import { useSectionText } from '../hooks/useSectionText'
import { useYouTube } from '../hooks/useYouTube'
import { youTubePosterHandlers } from '../lib/youtube'
import {
  categoriesOf,
  formatDuration,
  resolveShiurim,
  subscribeUrl,
  watchUrl,
  whatsappShare,
  type ShiurVideo,
} from '../lib/youtubeVideos'
import { DEFAULT_HANDLE } from '../services/youtube/config'
import type { Shiur } from '../types/models'

const ALL = 'הכל'

/** Longest Shorts strip worth rendering; the rest stay in the grid below. */
const MAX_SHORTS = 12

/** Hebrew month-and-year, e.g. "אוקטובר 2026". Empty for curated items with no timestamp. */
function publishedLabel(iso: string): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('he-IL', { year: 'numeric', month: 'long' })
}

/** The poster for a tile, with YouTube's own frame as the fallback. */
function Poster({ video, className = '' }: { video: ShiurVideo; className?: string }) {
  // A curated cover is never swapped for YouTube's frame; a synced one may be.
  const handlers = youTubePosterHandlers(watchUrl(video.id), Boolean(video.curated))
  const duration = formatDuration(video.durationSeconds)
  return (
    <>
      {video.thumbnail ? (
        <img
          src={video.thumbnail}
          alt={video.title}
          loading="lazy"
          onLoad={handlers.onLoad}
          onError={handlers.onError}
          className={`absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${className}`}
        />
      ) : (
        <span className="pointer-events-none absolute inset-0 grid place-items-center font-heading text-6xl text-white/10">
          ב
        </span>
      )}
      <span className="absolute inset-0 bg-ink/10 transition-colors group-hover:bg-ink/35" />
      {duration && (
        <span className="absolute bottom-2 left-2 rounded-md bg-ink/80 px-1.5 py-0.5 text-[11px] font-semibold text-white tabular-nums">
          {duration}
        </span>
      )}
    </>
  )
}

/** The round play button that sits over every poster. */
const PlayBadge = ({ size = 'h-14 w-14' }: { size?: string }) => (
  <span className="absolute inset-0 grid place-items-center">
    <span
      className={`grid ${size} place-items-center rounded-full bg-white/90 text-ink shadow-lg transition-transform group-hover:scale-110`}
    >
      <PlayIcon className="h-6 w-6 translate-x-0.5" />
    </span>
  </span>
)

/**
 * Shiurim — the rav's video shiurim, mirroring his YouTube channel.
 *
 * Everything here comes from the `youtube` singleton that a sync writes (see
 * services/youtube), layered with the gabbai's own curated entries, so the
 * public page never calls the YouTube API. Four tiers: the newest shiur as a
 * hero, a Shorts strip, the topic-filtered grid, and a subscribe banner.
 *
 * Like the notice board, the whole section hides itself while empty.
 */
export default function Shiurim() {
  const text = useSectionText('shiurim')
  const sync = useYouTube()
  const { items: curated } = useCollection<Shiur>('shiurim')
  const [filter, setFilter] = useState(ALL)
  const [playing, setPlaying] = useState<ShiurVideo | null>(null)

  const videos = useMemo(
    () => resolveShiurim(sync.videos ?? [], curated, sync.playlists ?? []),
    [sync.videos, sync.playlists, curated],
  )

  const fullLength = useMemo(() => videos.filter((v) => v.format === 'full'), [videos])
  const shorts = useMemo(
    () => videos.filter((v) => v.format === 'short').slice(0, MAX_SHORTS),
    [videos],
  )

  const featured = fullLength[0]
  const rest = useMemo(() => fullLength.slice(1), [fullLength])

  // Desktop arrows for the Shorts strip; touch devices just swipe it.
  const strip = useRef<HTMLUListElement>(null)
  const scrollStrip = (dir: 1 | -1) => {
    const el = strip.current
    if (!el) return
    // RTL scrollLeft runs negative, so "next" is simply the inline direction.
    el.scrollBy({ left: dir * Math.max(el.clientWidth * 0.8, 200), behavior: 'smooth' })
  }

  const categories = useMemo(() => {
    const used = categoriesOf(rest)
    return used.length > 1 ? [ALL, ...used] : []
  }, [rest])

  const shown = useMemo(
    () => (filter === ALL ? rest : rest.filter((v) => v.category === filter)),
    [rest, filter],
  )

  // A filter that no longer matches anything (an admin edit, a fresh sync)
  // would otherwise leave an empty grid with no way back.
  useEffect(() => {
    if (filter !== ALL && !categories.includes(filter)) setFilter(ALL)
  }, [categories, filter])

  if (videos.length === 0) return null

  const handle = sync.handle || DEFAULT_HANDLE

  return (
    <section id="shiurim" className="scroll-mt-28 bg-white/60 py-16 sm:py-24">
      <div className="section">
        <SectionTitle eyebrow={text.eyebrow} title={text.title} subtitle={text.subtitle} />

        {/* ── Featured: the newest full-length shiur ───────────────── */}
        {featured && (
          <article className="card mb-12 overflow-hidden p-0 lg:grid lg:grid-cols-[1.4fr_1fr]">
            <button
              onClick={() => setPlaying(featured)}
              aria-label={`צפייה בשיעור ${featured.title}`}
              className="group relative aspect-video w-full overflow-hidden bg-ink"
            >
              <Poster video={featured} />
              <PlayBadge size="h-16 w-16" />
            </button>

            <div className="flex flex-col justify-center gap-3 p-6 text-right sm:p-8">
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-gradient-to-l from-gold to-gold-light px-3 py-1 text-xs font-bold text-white shadow-gold">
                השיעור האחרון
              </span>
              <h3 className="font-heading text-xl font-bold leading-snug text-ink sm:text-2xl">
                {featured.title}
              </h3>
              <p className="text-sm text-ink-muted">
                {[featured.category, publishedLabel(featured.publishedAt)].filter(Boolean).join(' · ')}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button onClick={() => setPlaying(featured)} className="btn-primary !py-2.5 text-sm">
                  <PlayIcon className="h-4 w-4" />
                  צפייה בשיעור
                </button>
                <a
                  href={whatsappShare(featured.title, watchUrl(featured.id))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-outline !py-2.5 text-sm"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  שיתוף בוואטסאפ
                </a>
              </div>
            </div>
          </article>
        )}

        {/* ── Shorts: a horizontal strip of 9:16 tiles ─────────────── */}
        {shorts.length > 0 && (
          <div className="mb-12">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="font-heading text-lg font-bold text-ink sm:text-xl">
                פניני הלכה ומסר בדקה
              </h3>
              <div className="hidden gap-2 sm:flex">
                <button
                  onClick={() => scrollStrip(-1)}
                  aria-label="הקודם"
                  className="grid h-9 w-9 place-items-center rounded-full bg-white text-ink shadow-card ring-1 ring-ink/10 transition hover:text-gold"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
                <button
                  onClick={() => scrollStrip(1)}
                  aria-label="הבא"
                  className="grid h-9 w-9 place-items-center rounded-full bg-white text-ink shadow-card ring-1 ring-ink/10 transition hover:text-gold"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              </div>
            </div>
            {/* Scroll-snap strip; the negative margin lets it bleed to the
                screen edge on a phone while the page keeps its gutter. */}
            <ul
              ref={strip}
              className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-3 sm:-mx-8 sm:px-8 [scrollbar-width:thin]"
            >
              {shorts.map((video) => (
                <li key={video.id} className="w-[46%] shrink-0 snap-start sm:w-56 lg:w-48">
                  <button
                    onClick={() => setPlaying(video)}
                    aria-label={`צפייה ב${video.title}`}
                    className="group relative block aspect-[9/16] w-full overflow-hidden rounded-2xl bg-ink shadow-card ring-1 ring-ink/5 transition-all hover:-translate-y-1 hover:shadow-card-hover"
                  >
                    <Poster video={video} />
                    <PlayBadge size="h-12 w-12" />
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/90 to-transparent p-3 text-right">
                      <span className="line-clamp-2 text-xs font-semibold leading-snug text-white">
                        {video.title}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* ── Topic filter + grid ──────────────────────────────────── */}
        {categories.length > 0 && (
          <div className="mb-8 flex flex-wrap justify-center gap-2">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setFilter(c)}
                className={`rounded-full px-4 py-2 text-sm font-medium transition-all ${
                  filter === c
                    ? 'bg-gold text-white shadow-gold'
                    : 'bg-white text-ink/70 ring-1 ring-ink/10 hover:text-gold'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        )}

        {shown.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((video) => (
              <button
                key={video.id}
                onClick={() => setPlaying(video)}
                className="card group overflow-hidden p-0 text-right transition-all hover:-translate-y-1 hover:shadow-card-hover"
              >
                <div className="relative aspect-video w-full overflow-hidden bg-ink">
                  <Poster video={video} />
                  <PlayBadge />
                </div>
                <div className="flex flex-col gap-1 p-4">
                  <h3 className="line-clamp-2 font-semibold leading-snug text-ink">{video.title}</h3>
                  <p className="text-xs text-ink-muted">
                    {[video.category, publishedLabel(video.publishedAt)].filter(Boolean).join(' · ')}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* ── Subscribe ────────────────────────────────────────────── */}
        <div className="mt-12 overflow-hidden rounded-3xl bg-ink px-6 py-8 text-center shadow-card-hover sm:px-10">
          <div className="mx-auto flex max-w-3xl flex-col items-center gap-4 sm:flex-row sm:text-right">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-l from-gold to-gold-light text-white shadow-gold">
              <YouTubeIcon className="h-7 w-7" />
            </span>
            <div className="flex-1">
              <h3 className="font-heading text-xl font-bold text-white sm:text-2xl">
                מתחזקים יחד בשיעורי מו״ר הרב
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-white/70">
                הצטרפו למנויים בערוץ הרשמי וקבלו התראה על כל שיעור חדש שעולה.
              </p>
            </div>
            <a
              href={subscribeUrl(handle)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary shrink-0 !py-2.5"
            >
              <YouTubeIcon className="h-5 w-5" />
              הרשמה לערוץ
            </a>
          </div>
        </div>
      </div>

      {playing && (
        <VideoModal
          videoId={playing.id}
          title={playing.title}
          vertical={playing.format === 'short'}
          onClose={() => setPlaying(null)}
        />
      )}
    </section>
  )
}
