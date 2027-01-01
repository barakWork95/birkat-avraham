import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { CloseIcon } from './ui/Icons'
import { youTubeEmbedUrl } from '../lib/youtube'

/**
 * VideoModal — a YouTube player over the page, so a visitor who taps a Short
 * stays on the site instead of being handed to youtube.com.
 *
 * `vertical` switches the frame to 9:16 for Shorts; the box is capped against
 * the viewport height so a tall phone player never runs off the screen.
 */
export default function VideoModal({
  videoId,
  title,
  vertical = false,
  pageHref,
  onClose,
}: {
  videoId: string
  title: string
  vertical?: boolean
  /** The video's own page on the site, when it has one. */
  pageHref?: string
  onClose: () => void
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-ink/90 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
        onClick={onClose}
        aria-label="סגירה"
      >
        <CloseIcon />
      </button>

      <div
        className={`animate-scale-in w-full ${vertical ? 'max-w-[min(26rem,calc((100vh-7rem)*0.5625))]' : 'max-w-4xl'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`w-full overflow-hidden rounded-2xl bg-black ${vertical ? 'aspect-[9/16]' : 'aspect-video'}`}
        >
          <iframe
            key={videoId}
            src={`${youTubeEmbedUrl(`https://www.youtube.com/watch?v=${videoId}`)}?autoplay=1&rel=0`}
            title={title}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
        <p className="mt-3 text-center font-heading text-base font-bold text-white sm:text-lg">
          {title}
        </p>
        {pageHref && (
          <p className="mt-2 text-center">
            <Link to={pageHref} className="text-sm font-semibold text-gold-light hover:underline">
              לעמוד השיעור ולשיתוף
            </Link>
          </p>
        )}
      </div>
    </div>
  )
}
