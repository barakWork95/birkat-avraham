import { useEffect, useState } from 'react'
import { provider } from '../services/dataProvider'
import type { Singleton, YouTubeSync } from '../types/models'

/**
 * useYouTube — the `youtube` singleton: the channel mirror the section renders.
 *
 * Read-only and reactive, like the other singletons, so a gabbai pressing
 * "סנכרן מיוטיוב עכשיו" updates the public section without a reload. The site
 * never calls the YouTube API itself; only a sync writes here.
 */
export function useYouTube(): YouTubeSync {
  const [data, setData] = useState<YouTubeSync>(
    () => provider.getSingletonSync('youtube') as YouTubeSync,
  )

  useEffect(() => {
    let alive = true
    const apply = (d: Singleton) => alive && setData(d as YouTubeSync)
    provider.getSingleton('youtube').then(apply)
    const unsub = provider.subscribeSingleton('youtube', apply)
    return () => {
      alive = false
      unsub()
    }
  }, [])

  return data
}
