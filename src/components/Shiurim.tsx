import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Carousel from './ui/Carousel'
import SectionTitle from './ui/SectionTitle'
import VideoModal from './VideoModal'
import { PlayIcon, WhatsAppIcon, YouTubeIcon } from './ui/Icons'

import ShiurCard, { PlayBadge, playLink, Poster, publishedLabel } from './shiurim/ShiurCard'
import ShiurSearch from './shiurim/ShiurSearch'
import { useCollection } from '../hooks/useCollection'
import { useSectionText } from '../hooks/useSectionText'
import { useYouTube } from '../hooks/useYouTube'
import { absoluteUrl, isUntitledLive, LIBRARY_PATH, shiurPath } from '../lib/seo'
import {
  categoriesOf,
  resolveShiurim,
  subscribeUrl,
  whatsappShare,
  type ShiurVideo,
} from '../lib/youtubeVideos'
import { DEFAULT_HANDLE } from '../services/youtube/config'
import type { Shiur } from '../types/models'

const ALL = 'הכל'

/** Longest Shorts strip worth rendering; the rest stay in the grid below. */
const MAX_SHORTS = 12

/**
 * Shiurim — the rav's video shiurim, mirroring his YouTube channel.
 *
 * Everything here comes from the `youtube` singleton that a sync writes (see
 * services/youtube), layered with the gabbai's own curated entries, so the
 * public page never calls the YouTube API. Four tiers: the newest shiur as a
 * hero, a Shorts strip, the topic-filtered shiurim, and a subscribe banner.
 * The two long lists are carousels, so the section keeps its height however
 * many videos the channel has.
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

  // A live broadcast nobody named makes a poor headline; it stays in the list below.
  const featured = fullLength.find((v) => !isUntitledLive(v.title)) ?? fullLength[0]
  const rest = useMemo(() => fullLength.filter((v) => v !== featured), [fullLength, featured])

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

        <ShiurSearch />

        {/* ── Featured: the newest full-length shiur ───────────────── */}
        {featured && (
          <article className="card mb-12 overflow-hidden p-0 lg:grid lg:grid-cols-[1.4fr_1fr]">
            <Link
              {...playLink(featured, setPlaying)}
              aria-label={`צפייה בשיעור ${featured.title}`}
              className="group relative block aspect-video w-full overflow-hidden bg-ink"
            >
              <Poster video={featured} />
              <PlayBadge size="h-16 w-16" />
            </Link>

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
                  href={whatsappShare(featured.title, absoluteUrl(shiurPath(featured.id)))}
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
          <div className="mb-10">
            <Carousel
              label="פניני הלכה ומסר בדקה"
              header={
                <h3 className="font-heading text-lg font-bold text-ink sm:text-xl">
                  פניני הלכה ומסר בדקה
                </h3>
              }
              listClassName="flex gap-3"
            >
              {shorts.map((video) => (
                <li key={video.id} className="w-[46%] shrink-0 snap-start sm:w-56 lg:w-48">
                  <Link
                    {...playLink(video, setPlaying)}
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
                  </Link>
                </li>
              ))}
            </Carousel>
          </div>
        )}

        {/* ── Topic filter + shiurim: two rows, scrolled sideways ──── */}
        {shown.length > 0 && (
          <Carousel
            label="כל השיעורים"
            resetKey={filter}
            header={
              categories.length > 0 && (
                // One swipeable line on a phone; wraps where there is room.
                <div className="-mx-5 -my-3 flex gap-2 overflow-x-auto px-5 py-4 [scrollbar-width:none] sm:m-0 sm:flex-wrap sm:overflow-visible sm:p-0 [&::-webkit-scrollbar]:hidden">
                  {categories.map((c) => (
                    <button
                      key={c}
                      onClick={() => setFilter(c)}
                      aria-pressed={filter === c}
                      className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-all ${
                        filter === c
                          ? 'bg-gold text-white shadow-gold'
                          : 'bg-white text-ink/70 ring-1 ring-ink/10 hover:text-gold'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )
            }
            listClassName={`grid grid-flow-col gap-4 auto-cols-[78%] sm:auto-cols-[calc((100%-1rem)/2)] lg:auto-cols-[calc((100%-2rem)/3)] ${
              // A short list reads better as one row than as stacked pairs.
              shown.length > 3 ? 'grid-rows-2' : 'grid-rows-1'
            }`}
          >
            {shown.map((video) => (
              <li key={video.id} className="snap-start">
                <ShiurCard video={video} onPlay={setPlaying} />
              </li>
            ))}
          </Carousel>
        )}

        <div className="mt-8 text-center">
          <Link to={LIBRARY_PATH} className="btn-outline">
            לכל שיעורי הרב
          </Link>
        </div>

        {/* ── Subscribe ────────────────────────────────────────────── */}
        <div className="mt-10 flex flex-col overflow-hidden rounded-3xl bg-ink shadow-card-hover sm:grid sm:grid-cols-[1fr_16rem] lg:grid-cols-[1fr_22rem]">
          <div className="flex flex-col items-center justify-center gap-5 px-6 pb-8 pt-2 text-center sm:items-start sm:py-10 sm:ps-10 sm:text-right">
            <div>
              <h3 className="font-heading text-xl font-bold text-white sm:text-2xl lg:text-3xl">
                מתחזקים יחד בשיעורי מו״ר הרב
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-white/70 sm:text-base">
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

          {/* Last in RTL, i.e. on the left, so the rav looks towards the words. */}
          <div className="relative order-first h-52 sm:order-last sm:h-full sm:min-h-[17rem]">
            <img
              src="/rav/teaching.webp"
              alt="הרב איתן אברהם מוסר שיעור"
              width={800}
              height={841}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover object-[50%_12%]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink to-transparent to-50% sm:bg-gradient-to-l sm:to-40%" />
          </div>
        </div>
      </div>

      {playing && (
        <VideoModal
          videoId={playing.id}
          title={playing.title}
          vertical={playing.format === 'short'}
          pageHref={shiurPath(playing.id)}
          onClose={() => setPlaying(null)}
        />
      )}
    </section>
  )
}
