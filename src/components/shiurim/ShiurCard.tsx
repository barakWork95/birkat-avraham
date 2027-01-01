import type { MouseEvent } from 'react'
import { Link } from 'react-router-dom'
import { PlayIcon } from '../ui/Icons'
import { shiurPath } from '../../lib/seo'
import { youTubePosterHandlers } from '../../lib/youtube'
import { formatDuration, watchUrl, type ShiurVideo } from '../../lib/youtubeVideos'

/** Hebrew month-and-year, e.g. "אוקטובר 2026"; with the day when `full`. Empty when undated. */
export function publishedLabel(iso: string, full = false): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('he-IL', {
    year: 'numeric',
    month: 'long',
    ...(full ? { day: 'numeric' } : {}),
  })
}

/** The poster for a tile, with YouTube's own frame as the fallback. */
export function Poster({ video, className = '' }: { video: ShiurVideo; className?: string }) {
  // A curated cover is never swapped for YouTube's frame; a synced one may be.
  const handlers = youTubePosterHandlers(watchUrl(video.id), Boolean(video.curated))
  const duration = formatDuration(video.durationSeconds)
  return (
    <>
      {video.thumbnail ? (
        <img
          src={video.thumbnail}
          alt=""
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
export const PlayBadge = ({ size = 'h-14 w-14' }: { size?: string }) => (
  <span className="absolute inset-0 grid place-items-center">
    <span
      className={`grid ${size} place-items-center rounded-full bg-white/90 text-ink shadow-lg transition-transform group-hover:scale-110`}
    >
      <PlayIcon className="h-6 w-6 translate-x-0.5" />
    </span>
  </span>
)

/**
 * A link to the shiur's page that, given `onPlay`, plays it in place on a plain
 * click. Opening in a new tab, and Google, still get the page.
 */
export function playLink(video: ShiurVideo, onPlay?: (video: ShiurVideo) => void) {
  return {
    to: shiurPath(video.id),
    onClick: onPlay
      ? (e: MouseEvent) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
          e.preventDefault()
          onPlay(video)
        }
      : undefined,
  }
}

/** A video tile: poster, title, topic and date. */
export default function ShiurCard({
  video,
  onPlay,
  fullDate = false,
}: {
  video: ShiurVideo
  onPlay?: (video: ShiurVideo) => void
  fullDate?: boolean
}) {
  return (
    <Link
      {...playLink(video, onPlay)}
      className="card group flex h-full w-full flex-col overflow-hidden p-0 text-right transition-all hover:-translate-y-1 hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-ink">
        <Poster video={video} />
        <PlayBadge />
      </div>
      <div className="flex flex-col gap-1 p-4">
        <h3 className="line-clamp-2 font-semibold leading-snug text-ink">{video.title}</h3>
        <p className="text-xs text-ink-muted">
          {[video.category, publishedLabel(video.publishedAt, fullDate)]
            .filter(Boolean)
            .join(' · ')}
        </p>
      </div>
    </Link>
  )
}
