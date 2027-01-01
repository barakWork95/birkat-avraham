import { useEffect, useMemo, useState } from 'react'
import { provider } from '../services/dataProvider'
import { useCollection } from './useCollection'
import { useYouTube } from './useYouTube'
import { mergeArchive, resolveShiurim, type ShiurVideo } from '../lib/youtubeVideos'
import type { Shiur, YouTubeArchive } from '../types/models'

/**
 * useShiurLibrary — every video on the channel, newest first.
 *
 * The archive is a document of its own because it is large: only the library
 * and shiur pages load it. Until the first sync writes it (or if it can't be
 * read), the recent videos the home page uses stand in.
 */
export function useShiurLibrary(): { videos: ShiurVideo[]; loading: boolean } {
  const sync = useYouTube()
  const { items: curated } = useCollection<Shiur>('shiurim')
  const [archive, setArchive] = useState<YouTubeArchive | null>(() => {
    const cached = provider.getSingletonSync('youtubeArchive') as YouTubeArchive
    return cached.videos ? cached : null
  })

  useEffect(() => {
    let alive = true
    provider
      .getSingleton('youtubeArchive')
      .catch(() => ({}))
      .then((d) => alive && setArchive(d as YouTubeArchive))
    return () => {
      alive = false
    }
  }, [])

  const videos = useMemo(
    () => resolveShiurim(mergeArchive(sync.videos, archive?.videos), curated, sync.playlists ?? []),
    [sync, archive, curated],
  )
  return { videos, loading: !archive }
}
