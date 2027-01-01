import { describe, expect, it } from 'vitest'
import { cleanDescription, headHtml, shiurMeta, sitemapXml } from './seo'
import type { ShiurVideo } from './youtubeVideos'

const video: ShiurVideo = {
  id: 'abcdefghijk',
  title: 'מלאכת "לש" | הלכות שבת',
  publishedAt: '2026-12-24T10:00:00Z',
  thumbnail: 'https://i/x.jpg',
  durationSeconds: 3725,
  format: 'full',
  description: 'מלאכת "לש" | הלכות שבת\n\nמה מותר? </script>\n\n#שבת #הלכה',
}

describe('shiur page metadata', () => {
  it('drops the repeated title and hashtags from the description', () => {
    expect(cleanDescription(video)).toBe('מה מותר? </script>')
  })
  it('describes the video to Google', () => {
    expect(shiurMeta(video).jsonLd).toMatchObject({
      '@type': 'VideoObject',
      duration: 'PT1H2M5S',
      uploadDate: '2026-12-24T10:00:00Z',
    })
  })
  it('escapes titles and cannot be broken out of by a description', () => {
    const html = headHtml(shiurMeta(video))
    expect(html).toContain('<title>מלאכת &quot;לש&quot; | הלכות שבת | ברכת אברהם</title>')
    expect(html.match(/<\/script>/g)).toHaveLength(1)
  })
  it('keeps unnamed live broadcasts out of Google', () => {
    const live = { ...video, id: 'live0000000', title: 'הרב איתן אברהם שליט"א בשידור חי!' }
    expect(shiurMeta(live).noindex).toBe(true)
    const xml = sitemapXml([video, live])
    expect(xml).toContain('/shiurim/abcdefghijk</loc><lastmod>2026-12-24')
    expect(xml).not.toContain('live0000000')
  })
})
