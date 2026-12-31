/**
 * A small read-only client for the YouTube Data API v3.
 *
 * Only the cheap endpoints are used: `playlistItems`, `videos` and `playlists`
 * cost one quota unit per call, while `search` costs a hundred — at this size a
 * full sync is a handful of units against a 10,000/day allowance.
 *
 * The admin's requests go out from the browser (the API sends CORS headers), so
 * the key is public and must be HTTP-referrer restricted in the Google Cloud console.
 */
import type { FetchJson, PlaylistItemsResponse, PlaylistsResponse, VideosResponse } from './types'

const BASE = 'https://www.googleapis.com/youtube/v3'

/** Items per page; 50 is the API's maximum. */
export const PAGE_SIZE = 50

/** Every channel's uploads live in a playlist whose id is its own with UC→UU. */
export const uploadsPlaylistId = (channelId: string): string =>
  channelId.startsWith('UC') ? `UU${channelId.slice(2)}` : channelId

/**
 * A JSON fetcher with fixed request options (the server sync needs a header).
 * Reads the API's own error message so a bad key says so, in the admin.
 */
export const fetchJsonWith = (init?: RequestInit): FetchJson => async (url) => {
  const res = await fetch(url, init)
  const body = await res.json().catch(() => null)
  if (!res.ok) {
    const message =
      (body as { error?: { message?: string } } | null)?.error?.message ?? `HTTP ${res.status}`
    throw new Error(message)
  }
  return body
}

export const defaultFetchJson: FetchJson = fetchJsonWith()

const buildUrl = (path: string, params: Record<string, string | number>): string => {
  const query = new URLSearchParams(
    Object.entries(params).map(([k, v]) => [k, String(v)]),
  ).toString()
  return `${BASE}/${path}?${query}`
}

export class YouTubeClient {
  constructor(
    private readonly apiKey: string,
    private readonly fetchJson: FetchJson = defaultFetchJson,
  ) {}

  private get<T>(path: string, params: Record<string, string | number>): Promise<T> {
    return this.fetchJson(buildUrl(path, { ...params, key: this.apiKey })) as Promise<T>
  }

  /** One page of a playlist's items. */
  playlistItems(playlistId: string, pageToken?: string): Promise<PlaylistItemsResponse> {
    return this.get<PlaylistItemsResponse>('playlistItems', {
      part: 'snippet,contentDetails',
      playlistId,
      maxResults: PAGE_SIZE,
      ...(pageToken ? { pageToken } : {}),
    })
  }

  /** Durations and canonical titles for up to 50 ids at a time. */
  videos(ids: string[]): Promise<VideosResponse> {
    return this.get<VideosResponse>('videos', {
      part: 'snippet,contentDetails',
      id: ids.join(','),
    })
  }

  /** One page of the channel's public playlists. */
  playlists(channelId: string, pageToken?: string): Promise<PlaylistsResponse> {
    return this.get<PlaylistsResponse>('playlists', {
      part: 'snippet',
      channelId,
      maxResults: PAGE_SIZE,
      ...(pageToken ? { pageToken } : {}),
    })
  }
}
