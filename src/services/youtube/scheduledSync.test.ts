import { describe, expect, it } from 'vitest'
import { runScheduledSync, type SyncStore } from './scheduledSync'
import type { YouTubeSync } from '../../types/models'

const config = { apiKey: 'k', channelId: 'UCabc', handle: '@rav' }

function memoryStore(initial: YouTubeSync) {
  const state = { value: initial }
  const store: SyncStore = {
    read: async () => state.value,
    update: async (change) => {
      state.value = change(state.value)
    },
  }
  return { state, store }
}

const channel = async (url: string): Promise<unknown> => {
  if (url.includes('/playlists?')) return { items: [{ id: 'PL1', snippet: { title: 'הלכה' } }] }
  if (url.includes('/videos?'))
    return {
      items: [
        { id: 'new', snippet: { title: 'שיעור חדש', publishedAt: '2026-12-31T10:00:00Z' }, contentDetails: { duration: 'PT40M' } },
      ],
    }
  return { items: [{ contentDetails: { videoId: 'new' } }] }
}

const old: YouTubeSync = {
  videos: [{ id: 'old', title: 'ישן', publishedAt: '', thumbnail: '', durationSeconds: 0, format: 'full', playlistIds: [] }],
  playlists: [{ id: 'PL1', title: 'הלכה', category: 'הלכה ושו"ת' }],
  lastError: 'תקלה קודמת',
}

describe('runScheduledSync', () => {
  it('stores the fresh videos, keeps the topics and clears the last error', async () => {
    const { state, store } = memoryStore(old)
    expect(await runScheduledSync(store, config, channel)).toBe(1)
    expect(state.value.videos?.map((v) => v.id)).toEqual(['new'])
    expect(state.value.playlists?.[0].category).toBe('הלכה ושו"ת')
    expect(state.value.lastError).toBe('')
  })

  it('keeps a topic the gabbai saved while the sync was running', async () => {
    const { state, store } = memoryStore(old)
    await runScheduledSync(store, config, async (url) => {
      state.value = { ...state.value, playlists: [{ id: 'PL1', title: 'הלכה', category: 'חדש' }] }
      return channel(url)
    })
    expect(state.value.playlists?.[0].category).toBe('חדש')
  })

  it('keeps the stored videos and records the reason when YouTube fails', async () => {
    const { state, store } = memoryStore(old)
    const fail = async () => {
      throw new Error('quota')
    }
    await expect(runScheduledSync(store, config, fail)).rejects.toThrow('quota')
    expect(state.value.videos).toEqual(old.videos)
    expect(state.value.lastError).toBe('quota')
  })

  it('treats an empty channel reply as a failure, never as an empty site', async () => {
    const { state, store } = memoryStore(old)
    await expect(runScheduledSync(store, config, async () => ({ items: [] }))).rejects.toThrow()
    expect(state.value.videos).toEqual(old.videos)
  })
})
