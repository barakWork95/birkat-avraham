/**
 * What search engines and link previews are told about each page. The build
 * (scripts/seoPlugin.ts) bakes it into static HTML, and useHead applies the same
 * thing as a visitor moves between pages.
 */
import type { ShiurVideo } from './youtubeVideos'

export const SITE_URL = 'https://birkat-avraham.com'
const SITE_NAME = 'מוסדות ברכת אברהם'
const RAV = 'הרב איתן אברהם שליט״א'

export interface PageMeta {
  title: string
  description: string
  /** Path on the site, starting with "/". */
  path: string
  /** Absolute URL; the site's own share card when absent. */
  image?: string
  /** Keep out of search results. */
  noindex?: boolean
  jsonLd?: object
}

export const HOME_META: PageMeta = {
  title: 'ברכת אברהם | מוסדות תורה וחסד ברחובות',
  description:
    'שיעורי הרב איתן אברהם שליט״א, זמני תפילות, העלון השבועי ותרומות — כולל אברכים, בית כנסת קהילתי ופעילות חסד ברחובות',
  path: '/',
  jsonLd: {
    '@context': 'https://schema.org',
    '@type': ['Synagogue', 'NGO'],
    name: SITE_NAME,
    url: `${SITE_URL}/`,
    logo: `${SITE_URL}/logo.png`,
    image: `${SITE_URL}/share.jpg`,
    telephone: '+972-50-444-1821',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'כובשי החרמון 10',
      addressLocality: 'רחובות',
      addressCountry: 'IL',
    },
    sameAs: ['https://www.youtube.com/channel/UCcOm8ZYWASRpKZwNvH460mw'],
  },
}

export const LIBRARY_PATH = '/shiurim'
export const shiurPath = (id: string): string => `${LIBRARY_PATH}/${id}`
export const absoluteUrl = (path: string): string => `${SITE_URL}${path}`

export const LIBRARY_META: PageMeta = {
  title: `שיעורי ${RAV} | ברכת אברהם`,
  description: `כל שיעורי ${RAV} במקום אחד: הלכה, פרשת שבוע, זוגיות וחינוך ואמונה. חיפוש לפי נושא וצפייה ישירה.`,
  path: LIBRARY_PATH,
}

const isoDuration = (seconds: number) =>
  `PT${Math.floor(seconds / 3600)}H${Math.floor((seconds % 3600) / 60)}M${seconds % 60}S`

/** The YouTube description as prose: no hashtag lines, and no repeat of the title. */
export function cleanDescription(video: Pick<ShiurVideo, 'title' | 'description'>): string {
  return (video.description ?? '')
    .split('\n')
    .map((line) => line.replace(/#[^\s#]+/g, '').trim())
    .filter((line, i) => !(i === 0 && line === video.title.trim()))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** One line of at most `max` characters, cut between words. */
function clip(text: string, max = 155): string {
  const line = text.replace(/\s+/g, ' ').trim()
  if (line.length <= max) return line
  return `${line.slice(0, max).replace(/\s+\S*$/, '')}…`
}

/** A live broadcast that was never given a name; nothing for a searcher to find. */
export const isUntitledLive = (title: string): boolean =>
  /בשידור (חי|החי)/.test(title) && !title.includes('|')

export function shiurMeta(video: ShiurVideo): PageMeta {
  const description =
    clip(cleanDescription(video)) || clip(`שיעור וידאו באתר ${SITE_NAME}: ${video.title}`)
  return {
    title: `${video.title} | ברכת אברהם`,
    description,
    path: shiurPath(video.id),
    ...(video.thumbnail ? { image: video.thumbnail } : {}),
    ...(isUntitledLive(video.title) ? { noindex: true } : {}),
    // Google requires a date and a still; a curated entry may have neither.
    ...(video.publishedAt && video.thumbnail
      ? {
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'VideoObject',
            name: video.title,
            description,
            thumbnailUrl: [video.thumbnail],
            uploadDate: video.publishedAt,
            ...(video.durationSeconds ? { duration: isoDuration(video.durationSeconds) } : {}),
            embedUrl: `https://www.youtube.com/embed/${video.id}`,
            inLanguage: 'he',
            publisher: { '@type': 'Organization', name: SITE_NAME, url: `${SITE_URL}/` },
          },
        }
      : {}),
  }
}

/** The tags for a page, as [element, attributes] — shared by the build and the browser. */
export function headTags(
  meta: PageMeta,
): { tag: 'meta' | 'link'; attrs: Record<string, string> }[] {
  const url = absoluteUrl(meta.path)
  const prop = (property: string, content: string) => ({
    tag: 'meta' as const,
    attrs: { property, content },
  })
  const name = (n: string, content: string) => ({
    tag: 'meta' as const,
    attrs: { name: n, content },
  })
  return [
    name('description', meta.description),
    { tag: 'link', attrs: { rel: 'canonical', href: url } },
    ...(meta.noindex ? [name('robots', 'noindex')] : []),
    prop('og:type', 'website'),
    prop('og:locale', 'he_IL'),
    prop('og:site_name', SITE_NAME),
    prop('og:url', url),
    prop('og:title', meta.title),
    prop('og:description', meta.description),
    prop('og:image', meta.image ?? `${SITE_URL}/share.jpg`),
    ...(meta.image ? [] : [prop('og:image:width', '1200'), prop('og:image:height', '630')]),
    name('twitter:card', 'summary_large_image'),
  ]
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** JSON that cannot close the <script> it sits in. */
export const jsonLdText = (data: object): string => JSON.stringify(data).replace(/</g, '\\u003c')

/** The page's head as HTML. `data-head` marks what useHead replaces later. */
export function headHtml(meta: PageMeta): string {
  const tags = headTags(meta).map(
    ({ tag, attrs }) =>
      `<${tag} data-head ${Object.entries(attrs)
        .map(([k, v]) => `${k}="${escapeHtml(v)}"`)
        .join(' ')} />`,
  )
  return [
    `<title>${escapeHtml(meta.title)}</title>`,
    ...tags,
    ...(meta.jsonLd
      ? [`<script data-head type="application/ld+json">${jsonLdText(meta.jsonLd)}</script>`]
      : []),
  ].join('\n    ')
}

/** sitemap.xml for the home page, the library and every named shiur. */
export function sitemapXml(videos: ShiurVideo[]): string {
  const newest = videos[0]?.publishedAt.slice(0, 10)
  const entry = (path: string, lastmod?: string) =>
    `  <url><loc>${absoluteUrl(path)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    entry('/'),
    entry(LIBRARY_PATH, newest),
    ...videos
      .filter((v) => !isUntitledLive(v.title))
      .map((v) => entry(shiurPath(v.id), v.publishedAt.slice(0, 10))),
    '</urlset>',
    '',
  ].join('\n')
}
