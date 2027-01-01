import { useEffect, useState } from 'react'
import { provider } from '../services/dataProvider'
import { splitForStorage, syncFromYouTube } from '../services/youtube/sync'
import { isYouTubeConfigured, youtubeConfig } from '../services/youtube/config'
import { SHORT_MAX_SECONDS } from '../lib/youtubeVideos'
import type { SyncedPlaylist, YouTubeArchive, YouTubeSync } from '../types/models'

const fieldCls =
  'w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-ink placeholder:text-ink-muted/60 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20'

/** "30 באוקטובר 2026, 11:04" — or a dash before the first sync. */
function syncedLabel(iso?: string): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('he-IL', { dateStyle: 'long', timeStyle: 'short' })
}

/**
 * YouTubeSyncEditor — mirrors the rav's channel into the site.
 *
 * "סנכרן מיוטיוב עכשיו" fetches the channel and replaces the cached videos, so
 * a shiur published minutes ago can be on the site without waiting for anything
 * scheduled. A failed sync leaves the previous videos in place: a stale list is
 * better than an empty section.
 *
 * Each playlist also gets a topic here — the channel's own playlist names mix
 * format ("שיעורים קצרים") with subject, and only the gabbai knows which is
 * which.
 */
export default function YouTubeSyncEditor() {
  const [data, setData] = useState<YouTubeSync | null>(null)
  const [archived, setArchived] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)

  useEffect(() => {
    provider.getSingleton('youtube').then((d) => setData((d || {}) as YouTubeSync))
    provider
      .getSingleton('youtubeArchive')
      .then((d) => setArchived((d as YouTubeArchive).videos?.length ?? 0))
      .catch(() => setArchived(0))
  }, [])

  if (!data) return <p className="text-ink-muted">טוען…</p>

  const videos = data.videos ?? []
  const playlists = data.playlists ?? []
  const shorts = videos.filter((v) => v.format === 'short').length

  const persist = async (next: YouTubeSync) => {
    setData(next)
    await provider.setSingleton('youtube', next as Record<string, unknown>)
  }

  const runSync = async () => {
    setBusy(true)
    setError(null)
    setNote(null)
    try {
      const fresh = await syncFromYouTube({
        apiKey: youtubeConfig.apiKey,
        channelId: data.channelId || youtubeConfig.channelId,
        handle: data.handle || youtubeConfig.handle,
        previousPlaylists: playlists,
      })
      const { recent, archive } = splitForStorage(fresh.videos ?? [])
      await persist({ ...data, ...fresh, videos: recent, lastError: '' })
      await provider.setSingleton('youtubeArchive', { videos: archive })
      setArchived(archive.length)
      setNote(`סונכרנו ${archive.length} סרטונים.`)
    } catch (err) {
      // Keep the cached videos: the section stays up with the previous list.
      const message = (err as Error).message || 'הסנכרון נכשל'
      setError(message)
      await persist({ ...data, lastError: message })
    } finally {
      setBusy(false)
    }
  }

  const setPlaylist = (id: string, patch: Partial<SyncedPlaylist>) => {
    setData((d) => ({
      ...d!,
      playlists: (d!.playlists ?? []).map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }))
    setSaved(false)
  }

  const saveMappings = async () => {
    setBusy(true)
    try {
      await persist(data)
      setSaved(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-1 font-heading text-2xl font-bold">סנכרון יוטיוב</h1>
      <p className="mb-6 text-ink-muted">
        הסרטונים בקטע ״שיעורי הרב״ נמשכים אוטומטית מהערוץ הרשמי. לחצו על הכפתור אחרי העלאת שיעור
        חדש.
      </p>

      {/* Sync */}
      <div className="card space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-lg font-bold">מצב הסנכרון</h2>
            <p className="text-sm text-ink-muted">
              סונכרן לאחרונה:{' '}
              <span className="font-semibold text-ink">{syncedLabel(data.syncedAt)}</span>
            </p>
          </div>
          <button
            onClick={runSync}
            disabled={busy || !isYouTubeConfigured()}
            className="btn-primary disabled:opacity-60"
          >
            {busy ? 'מסנכרן…' : 'סנכרן מיוטיוב עכשיו'}
          </button>
        </div>

        <dl className="grid grid-cols-3 gap-3 text-center">
          {[
            { label: 'בספריית השיעורים', value: archived ?? '…' },
            { label: 'שיעורים בעמוד הבית', value: videos.length - shorts },
            { label: 'Shorts בעמוד הבית', value: shorts },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl bg-cream px-3 py-3">
              <dd className="font-heading text-2xl font-bold text-gold-hover">{stat.value}</dd>
              <dt className="text-xs text-ink-muted">{stat.label}</dt>
            </div>
          ))}
        </dl>

        {!isYouTubeConfigured() && (
          <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
            לא הוגדר מפתח API של יוטיוב (<span dir="ltr">VITE_YOUTUBE_API_KEY</span>) — הסנכרון החי
            כבוי, והאתר מציג את הסרטונים ששמורים כרגע.
          </p>
        )}
        {note && <p className="text-sm font-medium text-green-700">✓ {note}</p>}
        {(error || data.lastError) && (
          <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">
            הסנכרון האחרון נכשל: {error || data.lastError}
            <br />
            הסרטונים הקודמים נשמרו וממשיכים להופיע באתר.
          </p>
        )}
      </div>

      {/* Playlist → topic */}
      <div className="card mt-5 space-y-4 p-6">
        <div>
          <h2 className="font-heading text-lg font-bold">נושאים (לשוניות הסינון)</h2>
          <p className="text-sm text-ink-muted">
            לכל פלייליסט בערוץ אפשר לקבוע את שם הנושא שיופיע באתר. שדה ריק — הפלייליסט לא יוצג
            כלשונית (מתאים לפלייליסטים שמתארים אורך ולא נושא).
          </p>
        </div>

        {playlists.length === 0 ? (
          <p className="rounded-xl border border-dashed border-ink/15 bg-cream px-4 py-6 text-center text-sm text-ink-muted">
            אין עדיין פלייליסטים — הריצו סנכרון.
          </p>
        ) : (
          playlists.map((playlist) => (
            <div key={playlist.id} className="grid gap-2 sm:grid-cols-2 sm:items-center">
              <div className="min-w-0">
                <p className="truncate font-semibold text-ink" title={playlist.title}>
                  {playlist.title}
                </p>
                <p className="truncate text-xs text-ink-muted" dir="ltr">
                  {playlist.id}
                </p>
              </div>
              <input
                type="text"
                value={playlist.category ?? playlist.title}
                onChange={(e) => setPlaylist(playlist.id, { category: e.target.value })}
                placeholder="שם הנושא באתר (ריק = מוסתר)"
                className={`${fieldCls} !py-2 text-sm`}
              />
            </div>
          ))
        )}

        <div className="flex items-center gap-3">
          <button
            onClick={saveMappings}
            disabled={busy}
            className="btn-primary !py-2.5 disabled:opacity-60"
          >
            שמירת נושאים
          </button>
          {saved && <span className="text-sm font-medium text-green-700">✓ נשמר</span>}
        </div>
      </div>

      <p className="mt-4 text-xs leading-relaxed text-ink-muted">
        סרטון באורך עד {SHORT_MAX_SECONDS / 60} דקות מוצג כ־Short ברצועה האופקית. שיעורים שנוספו
        ידנית תחת ״שיעורי הרב (וידאו)״ ממשיכים לעבוד — הנושא והתמונה שנבחרו שם גוברים על מה שמגיע
        מיוטיוב.
      </p>
    </div>
  )
}
