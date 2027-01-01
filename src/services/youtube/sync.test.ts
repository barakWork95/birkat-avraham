import { describe, it, expect, vi } from 'vitest'
import { bestThumbnail, MAX_VIDEOS, syncFromYouTube } from './sync'
import { uploadsPlaylistId } from './api'

/** A stub standing in for the API: routes by endpoint and records every call. */
function stubApi(overrides: Record<string, unknown[]> = {}) {
  const calls: string[] = []
  const uploads = Array.from({ length: 3 }, (_, i) => ({
    contentDetails: { videoId: `vid${i}`.padEnd(11, '0') },
  }))
  const videos = uploads.map((u, i) => ({
    id: u.contentDetails.videoId,
    snippet: {
      title: `שיעור ${i}`,
      publishedAt: `2026-10-0${i + 1}T00:00:00Z`,
      thumbnails: { high: { url: `https://i/${i}-hq.jpg` } },
    },
    contentDetails: { duration: i === 0 ? 'PT45S' : 'PT20M' },
  }))
  const fetchJson = vi.fn(async (url: string) => {
    calls.push(url)
    if (url.includes('/playlistItems')) {
      const id = new URL(url).searchParams.get('playlistId') ?? ''
      if (id.startsWith('UU')) return { items: uploads }
      if (id === 'PL_fail') throw new Error('playlist unavailable')
      return { items: [{ contentDetails: { videoId: 'vid1'.padEnd(11, '0') } }] }
    }
    if (url.includes('/videos')) return { items: videos }
    if (url.includes('/playlists')) {
      return { items: overrides.playlists ?? [{ id: 'PL_a', snippet: { title: 'אמונה יומית' } }] }
    }
    return {}
  })
  return { fetchJson, calls }
}

describe('uploadsPlaylistId', () => {
  it('derives the uploads playlist from the channel id', () => {
    expect(uploadsPlaylistId('UCcOm8ZYWASRpKZwNvH460mw')).toBe('UUcOm8ZYWASRpKZwNvH460mw')
  })

  it('passes through an id that is already a playlist', () => {
    expect(uploadsPlaylistId('UUabc')).toBe('UUabc')
  })
})

describe('bestThumbnail', () => {
  it('prefers the sharpest still that exists', () => {
    expect(bestThumbnail({ high: { url: 'h' }, maxres: { url: 'm' } }, 'v')).toBe('m')
    expect(bestThumbnail({ default: { url: 'd' }, high: { url: 'h' } }, 'v')).toBe('h')
  })

  it('falls back to a URL built from the video id', () => {
    expect(bestThumbnail(undefined, 'abc')).toBe('https://img.youtube.com/vi/abc/hqdefault.jpg')
    expect(bestThumbnail({}, 'abc')).toBe('https://img.youtube.com/vi/abc/hqdefault.jpg')
  })
})

describe('syncFromYouTube', () => {
  const config = { apiKey: 'k', channelId: 'UCcOm8ZYWASRpKZwNvH460mw', handle: '@rav' }

  it('maps uploads into videos, newest first, classifying Shorts by duration', async () => {
    const { fetchJson } = stubApi()
    const out = await syncFromYouTube(config, fetchJson)
    expect(out.videos?.map((v) => v.publishedAt)).toEqual([
      '2026-10-03T00:00:00Z',
      '2026-10-02T00:00:00Z',
      '2026-10-01T00:00:00Z',
    ])
    const short = out.videos?.find((v) => v.durationSeconds === 45)
    expect(short?.format).toBe('short')
    expect(out.videos?.filter((v) => v.format === 'full')).toHaveLength(2)
    expect(out.syncedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/)
    expect(out.handle).toBe('@rav')
  })

  it('records which playlists a video belongs to', async () => {
    const { fetchJson } = stubApi()
    const out = await syncFromYouTube(config, fetchJson)
    const inPlaylist = out.videos?.find((v) => v.playlistIds.includes('PL_a'))
    expect(inPlaylist?.id).toBe('vid1'.padEnd(11, '0'))
  })

  it('never calls the expensive search endpoint', async () => {
    const { fetchJson, calls } = stubApi()
    await syncFromYouTube(config, fetchJson)
    expect(calls.some((u) => u.includes('/search'))).toBe(false)
    expect(calls.every((u) => u.includes('key=k'))).toBe(true)
  })

  it('carries previous topic mappings over, including a deliberate blank', async () => {
    const { fetchJson } = stubApi({
      playlists: [
        { id: 'PL_a', snippet: { title: 'אמונה יומית' } },
        { id: 'PL_b', snippet: { title: 'שיעורים קצרים' } },
        { id: 'PL_c', snippet: { title: 'חדש' } },
      ],
    })
    const out = await syncFromYouTube(
      {
        ...config,
        previousPlaylists: [
          { id: 'PL_a', title: 'אמונה יומית', category: 'אמונה' },
          { id: 'PL_b', title: 'שיעורים קצרים', category: '' },
        ],
      },
      fetchJson,
    )
    expect(out.playlists).toEqual([
      { id: 'PL_a', title: 'אמונה יומית', category: 'אמונה' },
      { id: 'PL_b', title: 'שיעורים קצרים', category: '' },
      { id: 'PL_c', title: 'חדש' },
    ])
  })

  it('keeps going when one playlist cannot be read', async () => {
    const { fetchJson } = stubApi({
      playlists: [
        { id: 'PL_fail', snippet: { title: 'שבור' } },
        { id: 'PL_a', snippet: { title: 'תקין' } },
      ],
    })
    const out = await syncFromYouTube(config, fetchJson)
    expect(out.videos).toHaveLength(3)
    expect(out.playlists?.map((p) => p.id)).toEqual(['PL_fail', 'PL_a'])
  })

  it('lets a failing uploads fetch reject, so the caller keeps the old cache', async () => {
    const fetchJson = vi.fn(async () => {
      throw new Error('API key not valid. Please pass a valid API key.')
    })
    await expect(syncFromYouTube(config, fetchJson)).rejects.toThrow('API key not valid')
  })

  it('stops paging at the cap', async () => {
    let page = 0
    const fetchJson = vi.fn(async (url: string) => {
      if (url.includes('/playlistItems')) {
        page += 1
        const items = Array.from({ length: 50 }, (_, i) => ({
          contentDetails: { videoId: `p${page}i${i}`.padEnd(11, 'x') },
        }))
        return { items, nextPageToken: 'more' }
      }
      if (url.includes('/videos')) return { items: [] }
      return { items: [] }
    })
    await syncFromYouTube(config, fetchJson)
    // 50 per page, so it stops after the page that crosses MAX_VIDEOS.
    expect(page).toBe(Math.ceil(MAX_VIDEOS / 50))
  })
})
