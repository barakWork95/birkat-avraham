/** Finding a shiur: free-text search over the channel, and "more like this". */
import { isUntitledLive } from './seo'
import type { ShiurVideo } from './youtubeVideos'

/** Letters and digits only, with final letters folded, so spelling habits don't matter. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u0591-\u05C7]/g, '') // nikud and cantillation
    .replace(/["'׳״“”‘’`]/g, '') // שו"ע = שוע
    .replace(/[ךםןףץ]/g, (c) => ({ ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' })[c] ?? c)
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

/**
 * Videos containing every word of the query, title matches first. Words match
 * anywhere inside a word, which is what makes Hebrew prefixes work: "שבת" finds
 * "בשבת". Within each group the given (newest-first) order is kept.
 */
export function searchShiurim(videos: ShiurVideo[], query: string): ShiurVideo[] {
  const words = normalize(query).split(' ').filter(Boolean)
  if (words.length === 0) return videos
  const inTitle: ShiurVideo[] = []
  const elsewhere: ShiurVideo[] = []
  for (const video of videos) {
    const title = normalize(video.title)
    if (words.every((w) => title.includes(w))) {
      inTitle.push(video)
      continue
    }
    const all = `${title} ${normalize(`${video.category ?? ''} ${video.description ?? ''}`)}`
    if (words.every((w) => all.includes(w))) elsewhere.push(video)
  }
  return [...inTitle, ...elsewhere]
}

/** The channel titles shiurim "question | topic | parasha | rav"; these are the middle parts. */
const topicsOf = (title: string): string[] =>
  title
    .split('|')
    .slice(1)
    .map(normalize)
    .filter((t) => t && !t.includes(normalize('הרב איתן אברהם')))

/** Other videos to offer after this one: shared topics first, then category, then newest. */
export function relatedTo(video: ShiurVideo, videos: ShiurVideo[], limit: number): ShiurVideo[] {
  const topics = topicsOf(video.title)
  const score = (v: ShiurVideo) =>
    topicsOf(v.title).filter((t) => topics.includes(t)).length * 4 +
    (video.category && v.category === video.category ? 2 : 0) +
    (v.format === video.format ? 1 : 0)
  return videos
    .filter((v) => v.id !== video.id && v.title !== video.title && !isUntitledLive(v.title))
    .map((v) => ({ v, s: score(v) }))
    .sort((a, b) => b.s - a.s) // stable: ties stay newest-first
    .slice(0, limit)
    .map(({ v }) => v)
}
