import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ShiurCard, { PlayBadge, Poster, publishedLabel } from '../components/shiurim/ShiurCard'
import SiteLayout from '../components/SiteLayout'
import { HeartIcon, WhatsAppIcon, YouTubeIcon } from '../components/ui/Icons'
import HomeLink from '../components/HomeLink'
import { useHead } from '../hooks/useHead'
import { useShiurLibrary } from '../hooks/useShiurLibrary'
import { copyText } from '../lib/clipboard'
import {
  absoluteUrl,
  cleanDescription,
  LIBRARY_META,
  LIBRARY_PATH,
  shiurMeta,
  shiurPath,
} from '../lib/seo'
import { relatedTo } from '../lib/shiurSearch'
import { youTubeEmbedUrl } from '../lib/youtube'
import { parseChapter, watchUrl, whatsappShare, type ShiurVideo } from '../lib/youtubeVideos'

/** The still until it is tapped, then YouTube's player — which is heavy to load unasked. */
function Player({
  video,
  startAt,
  onPlay,
}: {
  video: ShiurVideo
  /** Second to play from; null until it is asked to play. */
  startAt: number | null
  onPlay: () => void
}) {
  const vertical = video.format === 'short'
  return (
    <div
      className={`relative mx-auto overflow-hidden rounded-2xl bg-ink shadow-card-hover ${
        vertical ? 'aspect-[9/16] max-w-[min(22rem,calc(75vh*0.5625))]' : 'aspect-video'
      }`}
    >
      {startAt !== null ? (
        <iframe
          key={startAt}
          src={`${youTubeEmbedUrl(watchUrl(video.id))}?autoplay=1&rel=0&start=${startAt}`}
          title={video.title}
          className="absolute inset-0 h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <button
          onClick={onPlay}
          aria-label={`הפעלת השיעור ${video.title}`}
          className="group absolute inset-0"
        >
          <Poster video={video} />
          <PlayBadge size="h-16 w-16" />
        </button>
      )}
    </div>
  )
}

/** The description, with its "12:30 topic" lines as buttons that play from there. */
function Description({ text, onSeek }: { text: string; onSeek: (seconds: number) => void }) {
  return (
    <div className="mt-7 break-words text-base leading-relaxed text-ink/85 sm:text-lg">
      {text.split('\n').map((line, i) => {
        const chapter = parseChapter(line)
        if (!chapter) return <p key={i}>{line || '\u00A0'}</p>
        return (
          <button
            key={i}
            onClick={() => onSeek(chapter.seconds)}
            className="flex w-full gap-3 rounded-lg py-1.5 text-right transition-colors hover:text-gold-hover"
          >
            <span className="shrink-0 font-semibold tabular-nums text-gold-hover">
              {chapter.time}
            </span>
            {chapter.label}
          </button>
        )
      })}
    </div>
  )
}

/** ShiurPage — one video with its own address: to watch, share, and be found in Google. */
export default function ShiurPage() {
  const { id = '' } = useParams()
  const { videos, loading } = useShiurLibrary()
  const video = videos.find((v) => v.id === id)
  const related = useMemo(() => (video ? relatedTo(video, videos, 6) : []), [video, videos])
  const [copied, setCopied] = useState(false)
  const [startAt, setStartAt] = useState<number | null>(null)
  const player = useRef<HTMLDivElement>(null)

  // The route reuses this component from one shiur to the next.
  useEffect(() => {
    setCopied(false)
    setStartAt(null)
  }, [id])

  // While loading, leave the tags the build baked into this page alone.
  useHead(
    video
      ? shiurMeta(video)
      : loading
        ? null
        : { ...LIBRARY_META, title: 'השיעור לא נמצא | ברכת אברהם', noindex: true },
  )

  if (!video) {
    return (
      <SiteLayout>
        <section className="section min-h-[60vh] py-16 text-center">
          {loading ? (
            <div className="mx-auto aspect-video max-w-4xl animate-pulse rounded-2xl bg-ink/10" />
          ) : (
            <>
              <h1 className="text-2xl font-bold text-ink">השיעור לא נמצא</h1>
              <p className="mt-3 text-ink-muted">ייתכן שהסרטון הוסר או שהקישור השתנה.</p>
              <Link to={LIBRARY_PATH} className="btn-primary mt-6">
                לכל השיעורים
              </Link>
            </>
          )}
        </section>
      </SiteLayout>
    )
  }

  const description = cleanDescription(video)
  const url = absoluteUrl(shiurPath(video.id))

  return (
    <SiteLayout>
      <article key={video.id} className="section max-w-4xl py-8 sm:py-12">
        <nav aria-label="מיקום באתר" className="mb-5 text-sm text-ink-muted">
          <Link to="/" className="hover:text-gold">
            בית
          </Link>
          {' › '}
          <Link to={LIBRARY_PATH} className="hover:text-gold">
            שיעורי הרב
          </Link>
        </nav>

        <div ref={player}>
          <Player video={video} startAt={startAt} onPlay={() => setStartAt(0)} />
        </div>

        <h1 className="mt-6 text-2xl font-bold leading-snug text-ink sm:text-3xl">{video.title}</h1>
        <p className="mt-2 text-sm text-ink-muted">
          {[video.category, publishedLabel(video.publishedAt, true)].filter(Boolean).join(' · ')}
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          <a
            href={whatsappShare(video.title, url)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary !py-2.5 text-sm"
          >
            <WhatsAppIcon className="h-4 w-4" />
            שיתוף בוואטסאפ
          </a>
          <button
            onClick={async () => setCopied(await copyText(url))}
            className="btn-outline !py-2.5 text-sm"
          >
            {copied ? 'הקישור הועתק' : 'העתקת קישור'}
          </button>
          <a
            href={watchUrl(video.id)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-ghost !py-2.5 text-sm"
          >
            <YouTubeIcon className="h-4 w-4" />
            צפייה ביוטיוב
          </a>
        </div>

        {description && (
          <Description
            text={description}
            onSeek={(seconds) => {
              setStartAt(seconds)
              player.current?.scrollIntoView({ block: 'center' })
            }}
          />
        )}

        <div className="card mt-10 flex flex-col items-center gap-4 p-6 text-center sm:flex-row sm:text-right">
          <p className="flex-1 font-heading text-lg font-bold text-ink">
            היו שותפים בהפצת השיעורים ובלימוד התורה
          </p>
          <HomeLink href="#donate" className="btn-primary !py-2.5">
            <HeartIcon className="h-4 w-4" />
            לתרומה
          </HomeLink>
        </div>
      </article>

      {related.length > 0 && (
        <section className="border-t border-ink/5 bg-white/60 py-12">
          <div className="section">
            <div className="mb-5 flex items-center justify-between gap-4">
              <h2 className="text-xl font-bold text-ink sm:text-2xl">שיעורים נוספים</h2>
              <Link
                to={LIBRARY_PATH}
                className="text-sm font-semibold text-gold-hover hover:underline"
              >
                לכל השיעורים
              </Link>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((v) => (
                <li key={v.id}>
                  <ShiurCard video={v} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </SiteLayout>
  )
}
