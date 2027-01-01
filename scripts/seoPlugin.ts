/**
 * Bakes each page's title, description, preview tags and structured data into
 * static HTML, so Google and WhatsApp (which doesn't run JavaScript) see the
 * right page:
 *   - index.html gets the home page's tags in place of its <!--head--> marker.
 *   - A build also writes /shiurim, one page per video, and sitemap.xml, from
 *     the published videos in Firestore (public read; no credentials).
 *
 * A video synced after the last deploy still opens — it just has the general
 * tags until the next one.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { loadEnv, type Plugin } from 'vite'
import {
  headHtml,
  HOME_META,
  LIBRARY_META,
  shiurMeta,
  sitemapXml,
  type PageMeta,
} from '../src/lib/seo'
import { mergeArchive, resolveShiurim, type ShiurVideo } from '../src/lib/youtubeVideos'
import type { Shiur, YouTubeArchive, YouTubeSync } from '../src/types/models'

/** A Firestore REST value as plain JSON. */
function plain(value: any): any {
  if ('mapValue' in value) return fields(value.mapValue.fields)
  if ('arrayValue' in value) return (value.arrayValue.values ?? []).map(plain)
  if ('integerValue' in value) return Number(value.integerValue)
  return Object.values(value)[0]
}
const fields = (f: Record<string, any> = {}) =>
  Object.fromEntries(Object.entries(f).map(([k, v]) => [k, plain(v)]))

async function publishedVideos(projectId: string): Promise<ShiurVideo[]> {
  const base = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`
  const get = async (path: string): Promise<any> => {
    const res = await fetch(`${base}/${path}`, { signal: AbortSignal.timeout(30_000) })
    if (res.status === 404) return {}
    if (!res.ok) throw new Error(`Firestore ${path}: HTTP ${res.status}`)
    return res.json()
  }
  const [sync, archive, curated] = await Promise.all([
    get('singletons/youtube'),
    get('singletons/youtubeArchive'),
    get('shiurim?pageSize=300'),
  ])
  const youtube = fields(sync.fields) as YouTubeSync
  return resolveShiurim(
    mergeArchive(youtube.videos, (fields(archive.fields) as YouTubeArchive).videos),
    (curated.documents ?? []).map((d: any) => fields(d.fields)) as Shiur[],
    youtube.playlists ?? [],
  )
}

export function seoPlugin(): Plugin {
  let outDir = 'dist'
  let projectId = ''
  let building = false
  return {
    name: 'seo-pages',
    configResolved(config) {
      outDir = config.build.outDir
      building = config.command === 'build'
      const env = loadEnv(config.mode, config.root)
      projectId = env.VITE_DATA_PROVIDER === 'firebase' ? (env.VITE_FB_PROJECT_ID ?? '') : ''
    },
    transformIndexHtml: (html) =>
      html.replace('<!--head-->', `<!--head:start-->${headHtml(HOME_META)}<!--head:end-->`),
    async closeBundle() {
      if (!building || !projectId) return
      // A failure here fails the build on purpose: deploying without these
      // pages would drop every shiur from Google.
      const videos = await publishedVideos(projectId)
      const template = await readFile(join(outDir, 'index.html'), 'utf8')
      const page = (meta: PageMeta) =>
        template.replace(/<!--head:start-->[\s\S]*<!--head:end-->/, () => headHtml(meta))
      const dir = join(outDir, 'shiurim')
      await mkdir(dir, { recursive: true })
      await Promise.all([
        writeFile(join(dir, 'index.html'), page(LIBRARY_META)),
        writeFile(join(outDir, 'sitemap.xml'), sitemapXml(videos)),
        ...videos.map((v) => writeFile(join(dir, `${v.id}.html`), page(shiurMeta(v)))),
      ])
      this.info(`${videos.length} shiur pages and sitemap.xml`)
    },
  }
}
