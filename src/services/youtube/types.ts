/** The slices of the YouTube Data API v3 responses this sync actually reads. */

export interface PlaylistItemsResponse {
  items?: { contentDetails?: { videoId?: string }; snippet?: PlaylistItemSnippet }[]
  nextPageToken?: string
}

export interface PlaylistItemSnippet {
  title?: string
  publishedAt?: string
  /** The upload's own timestamp; the item's `publishedAt` is when it joined the playlist. */
  videoOwnerChannelId?: string
  thumbnails?: Thumbnails
}

export interface VideosResponse {
  items?: {
    id?: string
    snippet?: {
      title?: string
      publishedAt?: string
      description?: string
      thumbnails?: Thumbnails
    }
    contentDetails?: { duration?: string }
  }[]
}

export interface PlaylistsResponse {
  items?: { id?: string; snippet?: { title?: string } }[]
  nextPageToken?: string
}

export type Thumbnails = Record<string, { url?: string; width?: number } | undefined>

/** `fetch`, narrowed to what the client needs — injectable so the sync is testable. */
export type FetchJson = (url: string) => Promise<unknown>
