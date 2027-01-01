/**
 * Pure helpers behind the "שיעורי הרב" section: turning what the YouTube Data
 * API returns into what the site shows, and layering the gabbai's own curation
 * (categories, custom covers) over the synced data.
 */
import { youTubeId, youTubeThumbnail } from './youtube'
import type { Shiur, SyncedPlaylist, SyncedVideo, VideoFormat } from '../types/models'

/**
 * Longest a video can be and still be treated as a Short.
 *
 * The Data API has no "is this a Short" field, so duration is the signal.
 * YouTube itself allows Shorts up to three minutes, so that is the cut-off —
 * it can still miscall an unusually brief full shiur, which is why a curated
 * entry's own `format` (when set) wins over this.
 */
export const SHORT_MAX_SECONDS = 180

/** Seconds from an ISO-8601 duration ("PT1H2M3S"). 0 when unparseable. */
export function parseDuration(iso?: string): number {
  if (!iso) return 0
  const m = iso.match(/^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/)
  if (!m) return 0
  const [, w, d, h, min, s] = m
  return (
    Number(w ?? 0) * 604800 +
    Number(d ?? 0) * 86400 +
    Number(h ?? 0) * 3600 +
    Number(min ?? 0) * 60 +
    Math.round(Number(s ?? 0))
  )
}

export const formatOf = (durationSeconds: number): VideoFormat =>
  durationSeconds > 0 && durationSeconds <= SHORT_MAX_SECONDS ? 'short' : 'full'

/** "12:05" / "1:02:05" — omitted entirely for an unknown (0) duration. */
export function formatDuration(seconds: number): string {
  if (!seconds || seconds < 0) return ''
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)
  const mm = h ? String(m).padStart(2, '0') : String(m)
  return `${h ? `${h}:` : ''}${mm}:${String(s).padStart(2, '0')}`
}

/** A description line that opens with a timestamp: "1:02:30 topic". */
export function parseChapter(line: string): { time: string; seconds: number; label: string } | null {
  const m = line.match(/^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})\s*[-–—]?\s+(\S.*)$/)
  if (!m) return null
  const [, h = '0', min, sec, label] = m
  return {
    time: line.slice(0, line.search(/[^\d:]/)),
    seconds: Number(h) * 3600 + Number(min) * 60 + Number(sec),
    label,
  }
}

/** A video as the section renders it: synced data plus any curated overrides. */
export interface ShiurVideo {
  id: string
  title: string
  publishedAt: string
  thumbnail: string
  durationSeconds: number
  format: VideoFormat
  /** Resolved topic, from a curated entry or the video's playlists. */
  category?: string
  description?: string
  /** True when it came from the curated list rather than the channel sync. */
  curated?: boolean
}

/** Topic for a playlist: an explicit mapping, else its own title; '' hides it. */
const categoryOfPlaylist = (playlist?: SyncedPlaylist): string =>
  playlist ? (playlist.category ?? playlist.title) : ''

/** First topic among a video's playlists that isn't hidden. */
function categoryFromPlaylists(playlistIds: string[], playlists: SyncedPlaylist[]): string {
  for (const id of playlistIds) {
    const category = categoryOfPlaylist(playlists.find((p) => p.id === id)).trim()
    if (category) return category
  }
  return ''
}

const newestFirst = (a: ShiurVideo, b: ShiurVideo) =>
  (b.publishedAt || '').localeCompare(a.publishedAt || '')

/**
 * The section's videos: everything synced from the channel, with each curated
 * entry's category and cover layered on top of its matching video.
 *
 * A curated entry whose video isn't in the synced window is kept as its own
 * item, so nothing a gabbai published by hand can vanish when the channel feed
 * scrolls past it. Curated entries carry no duration, so they stay 'full'.
 */
export function resolveShiurim(
  synced: SyncedVideo[],
  curated: Shiur[],
  playlists: SyncedPlaylist[],
): ShiurVideo[] {
  const overrides = new Map<string, Shiur>()
  for (const item of curated) {
    const id = youTubeId(item.videoUrl)
    if (id) overrides.set(id, item)
  }

  const videos: ShiurVideo[] = synced.map((v) => {
    const override = overrides.get(v.id)
    return {
      id: v.id,
      title: v.title,
      publishedAt: v.publishedAt,
      thumbnail: override?.image || v.thumbnail,
      durationSeconds: v.durationSeconds,
      format: v.format,
      category: override?.category?.trim() || categoryFromPlaylists(v.playlistIds, playlists),
      ...(v.description ? { description: v.description } : {}),
      curated: Boolean(override),
    }
  })

  const seen = new Set(synced.map((v) => v.id))
  const extras: ShiurVideo[] = curated
    .filter((item) => {
      const id = youTubeId(item.videoUrl)
      return id && !seen.has(id)
    })
    .map((item) => ({
      id: youTubeId(item.videoUrl) as string,
      title: item.title,
      // Curated entries carry a free-text period ("אב תשפ״ו"), not a timestamp,
      // so they sort last rather than pretending to a date.
      publishedAt: '',
      // No synced record to borrow a still from, but the id is enough to ask
      // YouTube for one — the tile's own handlers downgrade it if maxres is missing.
      thumbnail: item.image || youTubeThumbnail(item.videoUrl) || '',
      durationSeconds: 0,
      format: 'full' as const,
      category: item.category?.trim() || '',
      curated: true,
    }))

  return [...videos, ...extras].sort(newestFirst)
}

/**
 * The whole channel: the archive, plus anything in the recent list it lacks.
 * Both are written by the same sync, so this only matters when one write failed.
 */
export function mergeArchive(
  recent: SyncedVideo[] = [],
  archive: SyncedVideo[] = [],
): SyncedVideo[] {
  const known = new Set(archive.map((v) => v.id))
  return [...recent.filter((v) => !known.has(v.id)), ...archive]
}

/** Topics present in the given videos, in order of first appearance. */
export function categoriesOf(videos: ShiurVideo[]): string[] {
  const used: string[] = []
  for (const v of videos) {
    const c = v.category?.trim()
    if (c && !used.includes(c)) used.push(c)
  }
  return used
}

/** A WhatsApp share link for a video. */
export const whatsappShare = (title: string, url: string): string =>
  `https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`

export const watchUrl = (id: string): string => `https://www.youtube.com/watch?v=${id}`

/** The channel's subscribe link, with YouTube's confirm prompt. */
export const subscribeUrl = (handle: string): string =>
  `https://www.youtube.com/${handle.startsWith('@') ? handle : `@${handle}`}?sub_confirmation=1`
