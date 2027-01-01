import { describe, it, expect } from 'vitest'
import {
  categoriesOf,
  formatDuration,
  formatOf,
  parseDuration,
  resolveShiurim,
  subscribeUrl,
  whatsappShare,
  mergeArchive,
  parseChapter,
} from './youtubeVideos'
import type { Shiur, SyncedPlaylist, SyncedVideo } from '../types/models'

const video = (p: Partial<SyncedVideo> & { id: string }): SyncedVideo => ({
  title: `video ${p.id}`,
  publishedAt: '2026-10-01T00:00:00Z',
  thumbnail: `https://img.youtube.com/vi/${p.id}/maxresdefault.jpg`,
  durationSeconds: 900,
  format: 'full',
  playlistIds: [],
  ...p,
})

describe('parseDuration', () => {
  it('reads the forms the API returns', () => {
    expect(parseDuration('PT45S')).toBe(45)
    expect(parseDuration('PT2M3S')).toBe(123)
    expect(parseDuration('PT1H2M3S')).toBe(3723)
    expect(parseDuration('PT1H')).toBe(3600)
    expect(parseDuration('P1DT2H')).toBe(93600)
  })

  it('is 0 for missing or unparseable input', () => {
    expect(parseDuration(undefined)).toBe(0)
    expect(parseDuration('')).toBe(0)
    expect(parseDuration('12:34')).toBe(0)
  })
})

describe('formatOf', () => {
  it('calls three minutes or less a Short', () => {
    expect(formatOf(59)).toBe('short')
    expect(formatOf(180)).toBe('short')
    expect(formatOf(181)).toBe('full')
  })

  it('treats an unknown duration as full length, not a Short', () => {
    expect(formatOf(0)).toBe('full')
  })
})

describe('formatDuration', () => {
  it('pads minutes only once there are hours', () => {
    expect(formatDuration(65)).toBe('1:05')
    expect(formatDuration(3723)).toBe('1:02:03')
    expect(formatDuration(600)).toBe('10:00')
  })

  it('shows nothing when the duration is unknown', () => {
    expect(formatDuration(0)).toBe('')
  })
})

describe('resolveShiurim', () => {
  const playlists: SyncedPlaylist[] = [
    { id: 'PL_couples', title: 'זוגיות נכונה!', category: 'זוגיות וחינוך' },
    { id: 'PL_short', title: 'שיעורים קצרים', category: '' }, // format, not a topic
    { id: 'PL_faith', title: 'אמונה יומית' }, // no mapping → its own title
  ]

  it('takes a topic from the first playlist that maps to one', () => {
    const out = resolveShiurim(
      [video({ id: 'aaaaaaaaaaa', playlistIds: ['PL_couples'] })],
      [],
      playlists,
    )
    expect(out[0].category).toBe('זוגיות וחינוך')
  })

  it('falls back to the playlist title when none is mapped', () => {
    const out = resolveShiurim(
      [video({ id: 'bbbbbbbbbbb', playlistIds: ['PL_faith'] })],
      [],
      playlists,
    )
    expect(out[0].category).toBe('אמונה יומית')
  })

  it('skips playlists hidden with an empty category', () => {
    const out = resolveShiurim(
      [video({ id: 'ccccccccccc', playlistIds: ['PL_short', 'PL_couples'] })],
      [],
      playlists,
    )
    expect(out[0].category).toBe('זוגיות וחינוך')
  })

  it("lets a curated entry's category and cover win over the synced video", () => {
    const curated: Shiur[] = [
      {
        id: 's1',
        title: 'ignored — the channel title is used',
        videoUrl: 'https://www.youtube.com/embed/ddddddddddd?si=x',
        category: 'הלכה ושו"ת',
        image: 'https://storage/cover.jpg',
      },
    ]
    const out = resolveShiurim(
      [video({ id: 'ddddddddddd', playlistIds: ['PL_couples'] })],
      curated,
      playlists,
    )
    expect(out).toHaveLength(1)
    expect(out[0]).toMatchObject({
      title: 'video ddddddddddd',
      category: 'הלכה ושו"ת',
      thumbnail: 'https://storage/cover.jpg',
      curated: true,
    })
  })

  it("falls back to YouTube's own still for a curated video with no cover", () => {
    const curated: Shiur[] = [
      { id: 's5', title: 'ללא תמונה', videoUrl: 'https://youtu.be/jjjjjjjjjjj' },
    ]
    expect(resolveShiurim([], curated, playlists)[0].thumbnail).toBe(
      'https://img.youtube.com/vi/jjjjjjjjjjj/maxresdefault.jpg',
    )
  })

  it('keeps a curated video the channel sync no longer returns', () => {
    const curated: Shiur[] = [
      {
        id: 's2',
        title: 'שיעור ישן',
        videoUrl: 'https://youtu.be/eeeeeeeeeee',
        category: 'נוער וחיזוק',
      },
    ]
    const out = resolveShiurim([video({ id: 'fffffffffff' })], curated, playlists)
    expect(out.map((v) => v.id)).toContain('eeeeeeeeeee')
    expect(out.find((v) => v.id === 'eeeeeeeeeee')).toMatchObject({ format: 'full', curated: true })
  })

  it('ignores a curated entry whose link has no video id', () => {
    const curated: Shiur[] = [
      { id: 's3', title: 'broken', videoUrl: 'https://example.com/not-youtube' },
    ]
    expect(resolveShiurim([], curated, playlists)).toEqual([])
  })

  it('orders newest first and sorts undated curated extras last', () => {
    const out = resolveShiurim(
      [
        video({ id: 'ggggggggggg', publishedAt: '2026-01-01T00:00:00Z' }),
        video({ id: 'hhhhhhhhhhh', publishedAt: '2026-10-30T00:00:00Z' }),
      ],
      [{ id: 's4', title: 'old', videoUrl: 'https://youtu.be/iiiiiiiiiii' }],
      playlists,
    )
    expect(out.map((v) => v.id)).toEqual(['hhhhhhhhhhh', 'ggggggggggg', 'iiiiiiiiiii'])
  })
})

describe('categoriesOf', () => {
  it('lists each topic once, in first-seen order, ignoring blanks', () => {
    const videos = [
      { category: 'הלכה' },
      { category: '' },
      { category: 'זוגיות' },
      { category: 'הלכה' },
      {},
    ] as Parameters<typeof categoriesOf>[0]
    expect(categoriesOf(videos)).toEqual(['הלכה', 'זוגיות'])
  })
})

describe('share and subscribe links', () => {
  it('builds a WhatsApp share with the title and link', () => {
    expect(whatsappShare('שיעור', 'https://youtu.be/x')).toBe(
      'https://wa.me/?text=%D7%A9%D7%99%D7%A2%D7%95%D7%A8%0Ahttps%3A%2F%2Fyoutu.be%2Fx',
    )
  })

  it('adds the subscribe prompt, with or without a leading @', () => {
    expect(subscribeUrl('@channel')).toBe('https://www.youtube.com/@channel?sub_confirmation=1')
    expect(subscribeUrl('channel')).toBe('https://www.youtube.com/@channel?sub_confirmation=1')
  })
})

describe('parseChapter', () => {
  it('reads a timestamp at the start of a line', () => {
    expect(parseChapter('36:24 פרשת ויחי')).toEqual({
      time: '36:24',
      seconds: 2184,
      label: 'פרשת ויחי',
    })
    expect(parseChapter('1:02:30 - סיכום')).toMatchObject({ seconds: 3750, label: 'סיכום' })
  })
  it('leaves ordinary text alone', () => {
    expect(parseChapter('בדקה 36:24 עוברים לפרשה')).toBeNull()
    expect(parseChapter('')).toBeNull()
  })
})

describe('mergeArchive', () => {
  it('adds recent videos the archive lacks, without repeating the rest', () => {
    const v = (id: string) => ({ id }) as SyncedVideo
    expect(mergeArchive([v('new'), v('a')], [v('a'), v('b')]).map((x) => x.id)).toEqual([
      'new',
      'a',
      'b',
    ])
    expect(mergeArchive([v('a')], undefined)).toHaveLength(1)
  })
})
