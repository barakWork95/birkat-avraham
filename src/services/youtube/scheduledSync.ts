/**
 * The unattended version of the admin's "סנכרן מיוטיוב עכשיו", run by the
 * Cloud Function in /functions. Storage is injected, so it is testable and
 * this module stays free of the server SDK.
 */
import { syncFromYouTube } from './sync'
import type { YouTubeSync } from '../../types/models'
import type { FetchJson } from './types'

export interface SyncStore {
  read(): Promise<YouTubeSync>
  /** Applies `change` to the latest stored value, atomically. */
  update(change: (latest: YouTubeSync) => YouTubeSync): Promise<void>
}

export interface ScheduledSyncConfig {
  apiKey: string
  channelId: string
  handle: string
}

/**
 * Sync the channel and store the result; resolves to the number of videos.
 *
 * A failure — including a reply with no videos at all — keeps the stored list,
 * records the reason for the admin screen, and rethrows so it reaches the logs.
 */
export async function runScheduledSync(
  store: SyncStore,
  config: ScheduledSyncConfig,
  fetchJson?: FetchJson,
): Promise<number> {
  const current = await store.read()
  try {
    const fresh = await syncFromYouTube(
      {
        apiKey: config.apiKey,
        channelId: current.channelId || config.channelId,
        handle: current.handle || config.handle,
        previousPlaylists: current.playlists,
      },
      fetchJson,
    )
    const count = fresh.videos?.length ?? 0
    if (count === 0) throw new Error('יוטיוב לא החזיר סרטונים')

    await store.update((latest) => ({
      ...latest,
      ...fresh,
      // Topics are the gabbai's: one saved while the sync was running wins.
      playlists: (fresh.playlists ?? []).map((playlist) => {
        const category = latest.playlists?.find((p) => p.id === playlist.id)?.category
        return category === undefined ? playlist : { ...playlist, category }
      }),
      lastError: '',
    }))
    return count
  } catch (err) {
    const lastError = (err as Error).message || 'הסנכרון נכשל'
    await store.update((latest) => ({ ...latest, lastError }))
    throw err
  }
}
