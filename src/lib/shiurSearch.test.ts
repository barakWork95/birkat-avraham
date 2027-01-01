import { describe, expect, it } from 'vitest'
import { relatedTo, searchShiurim } from './shiurSearch'
import type { ShiurVideo } from './youtubeVideos'

const video = (id: string, title: string, rest: Partial<ShiurVideo> = {}): ShiurVideo => ({
  id,
  title,
  publishedAt: '2026-12-01T00:00:00Z',
  thumbnail: '',
  durationSeconds: 1800,
  format: 'full',
  ...rest,
})
const ids = (videos: ShiurVideo[]) => videos.map((v) => v.id)

const videos = [
  video('a', 'מותר לנער בגד? | הלכות שבת | הרב איתן אברהם שליט״א', { description: 'שלום בית' }),
  video('b', 'שלום בית - שיעור זוגיות'),
  video('c', 'בירכתי? | הלכות ברכת המזון | הרב איתן אברהם שליט״א'),
  video('d', 'מלאכת לש בשבת | הלכות שבת | הרב איתן אברהם שליט״א'),
]

describe('searchShiurim', () => {
  it('needs every word, in any order, and finds words behind a prefix', () => {
    expect(ids(searchShiurim(videos, 'שבת הלכות'))).toEqual(['a', 'd'])
    expect(ids(searchShiurim(videos, 'לש שבת'))).toEqual(['d'])
  })
  it('puts title matches before description matches', () => {
    expect(ids(searchShiurim(videos, 'שלום בית'))).toEqual(['b', 'a'])
  })
  it('ignores quotes, nikud and final letters', () => {
    expect(ids(searchShiurim(videos, 'שליט"א'))).toEqual(['a', 'c', 'd'])
    expect(ids(searchShiurim(videos, 'שָׁלוֹם'))).toEqual(['b', 'a'])
  })
  it('returns everything for an empty query and nothing for an unknown one', () => {
    expect(searchShiurim(videos, '  ')).toHaveLength(4)
    expect(searchShiurim(videos, 'פורים')).toEqual([])
  })
})

describe('relatedTo', () => {
  it('leads with the same topic and leaves out the video itself', () => {
    const related = ids(relatedTo(videos[0], videos, 3))
    expect(related[0]).toBe('d')
    expect(related).not.toContain('a')
  })
})
