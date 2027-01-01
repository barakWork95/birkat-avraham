/**
 * syncFromYouTube — mirrors the rav's channel into the shape the site caches.
 *
 * The public site never calls YouTube: it reads the `youtube` singleton that
 * this writes. Running a sync costs a handful of API quota units, so it is a
 * deliberate action (the admin's button, or a scheduled job reusing this same
 * function) rather than something that happens on page load.
 *
 * Previous playlist→topic mappings are carried over, because those are the
 * gabbai's decisions and the channel does not store them.
 */
import { PAGE_SIZE, uploadsPlaylistId, YouTubeClient } from './api'
import { formatOf, parseDuration } from '../../lib/youtubeVideos'
import type { SyncedPlaylist, SyncedVideo, YouTubeSync } from '../../types/models'
import type { FetchJson, Thumbnails } from './types'

/** Most uploads to mirror. The channel has under 800; this keeps the archive inside Firestore's 1MB document limit. */
export const MAX_VIDEOS = 1500

/** How many of them the home page loads — enough for the hero, the Shorts strip and the grid. */
export const RECENT_VIDEOS = 60

/** Descriptions are for search and the shiur page; the long tail is links and hashtags. */
const MAX_DESCRIPTION = 1500

/** What the home page loads, and what only the library does. */
export function splitForStorage(videos: SyncedVideo[]): {
  recent: SyncedVideo[]
  archive: SyncedVideo[]
} {
  return {
    recent: videos.slice(0, RECENT_VIDEOS).map(({ description: _, ...video }) => video),
    archive: videos,
  }
}

/** Sharpest still that actually exists for a video; `maxres` is missing on older uploads. */
export function bestThumbnail(thumbnails: Thumbnails | undefined, videoId: string): string {
  for (const key of ['maxres', 'standard', 'high', 'medium', 'default']) {
    const url = thumbnails?.[key]?.url
    if (url) return url
  }
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`
}

const chunk = <T>(items: T[], size: number): T[][] => {
  const out: T[][] = []
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size))
  return out
}

export interface SyncConfig {
  apiKey: string
  channelId: string
  handle?: string
  /** Mappings from the last sync, so the gabbai's topic choices survive. */
  previousPlaylists?: SyncedPlaylist[]
}

/**
 * Pull the channel's uploads, their durations, and its playlists.
 *
 * Playlist membership drives each video's topic, so every playlist is walked;
 * in all a full sync is a few dozen quota units out of 10,000 a day. A playlist that fails to load is
 * skipped rather than failing the whole sync — a missing topic is recoverable,
 * losing every video is not.
 */
export async function syncFromYouTube(
  config: SyncConfig,
  fetchJson?: FetchJson,
): Promise<Pick<YouTubeSync, 'channelId' | 'handle' | 'videos' | 'playlists' | 'syncedAt'>> {
  const client = new YouTubeClient(config.apiKey, fetchJson)

  // 1. Uploads, newest first (the uploads playlist is already in that order).
  const uploadIds: string[] = []
  let pageToken: string | undefined
  do {
    const page = await client.playlistItems(uploadsPlaylistId(config.channelId), pageToken)
    for (const item of page.items ?? []) {
      const id = item.contentDetails?.videoId
      if (id && !uploadIds.includes(id)) uploadIds.push(id)
    }
    pageToken = page.nextPageToken
  } while (pageToken && uploadIds.length < MAX_VIDEOS)

  const wanted = uploadIds.slice(0, MAX_VIDEOS)

  // 2. Titles, timestamps and durations — 50 ids per call.
  const videos: SyncedVideo[] = []
  for (const ids of chunk(wanted, PAGE_SIZE)) {
    const page = await client.videos(ids)
    for (const item of page.items ?? []) {
      if (!item.id) continue
      const description = item.snippet?.description?.trim().slice(0, MAX_DESCRIPTION)
      const durationSeconds = parseDuration(item.contentDetails?.duration)
      videos.push({
        id: item.id,
        title: item.snippet?.title?.trim() || '',
        publishedAt: item.snippet?.publishedAt ?? '',
        thumbnail: bestThumbnail(item.snippet?.thumbnails, item.id),
        durationSeconds,
        format: formatOf(durationSeconds),
        playlistIds: [],
        ...(description ? { description } : {}),
      })
    }
  }

  // 3. Playlists, keeping any topic mapping chosen for them before.
  const playlists: SyncedPlaylist[] = []
  let playlistPage: string | undefined
  do {
    const page = await client.playlists(config.channelId, playlistPage)
    for (const item of page.items ?? []) {
      if (!item.id) continue
      const previous = config.previousPlaylists?.find((p) => p.id === item.id)
      playlists.push({
        id: item.id,
        title: item.snippet?.title?.trim() || '',
        ...(previous?.category !== undefined ? { category: previous.category } : {}),
      })
    }
    playlistPage = page.nextPageToken
  } while (playlistPage)

  // 4. Which videos are in which playlist.
  const byId = new Map(videos.map((v) => [v.id, v]))
  for (const playlist of playlists) {
    try {
      let token: string | undefined
      do {
        const page = await client.playlistItems(playlist.id, token)
        for (const item of page.items ?? []) {
          const video = byId.get(item.contentDetails?.videoId ?? '')
          if (video && !video.playlistIds.includes(playlist.id)) video.playlistIds.push(playlist.id)
        }
        token = page.nextPageToken
      } while (token)
    } catch {
      /* One unreadable playlist only costs its topic mapping — keep the sync. */
    }
  }

  // Newest first, so the hero is simply the first full-length video.
  videos.sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''))

  return {
    channelId: config.channelId,
    ...(config.handle ? { handle: config.handle } : {}),
    videos,
    playlists,
    syncedAt: new Date().toISOString(),
  }
}
