/**
 * What the "התפילה הבאה" strip says right now.
 *
 * The schedule stores times as "HH:MM" text in two day groups (see
 * lib/tefilot.ts). Those lists describe ordinary weekdays and Shabbat, so the
 * strip only speaks when they apply: on a Friday afternoon it gives candle
 * lighting instead of the weekday mincha, once Shabbat's prayers are over it
 * gives צאת שבת, and around a Yom Tov it says nothing at all.
 */
import { normalizeTefila } from './tefilot'
import type { ScheduleItem, TefilaDay, Zmanim } from '../types/models'

const FRIDAY = 5
const SHABBAT = 6
const NOON = 12 * 60

/** Minutes after midnight for "HH:MM"; null when there is no readable time. */
export function minutesOf(time?: string): number | null {
  const m = (time ?? '').match(/(\d{1,2})[:.](\d{2})/)
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2])
  return h < 24 && min < 60 ? h * 60 + min : null
}

const WEEKDAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי']
/** " - יום שישי בלבד": how the gabbai marks a prayer held on one weekday only. */
const ONE_DAY = /\s*[-–—]?\s*\(?(?:ב?יום|ב?ימי)\s+(ראשון|שני|שלישי|רביעי|חמישי|שישי)(?:\s+בלבד)?\)?/

export interface NextTefila {
  kind: 'tefila'
  name: string
  time: string
  location?: string
  /** Minutes from now; for a prayer tomorrow, not meaningful. */
  inMinutes: number
  tomorrow: boolean
}

export interface NextShabbatTime {
  kind: 'shabbat'
  label: 'הדלקת נרות' | 'צאת שבת'
  time: string
  inMinutes: number
}

/** The prayers held on `weekday`, earliest first. */
function tefilotOn(items: ScheduleItem[], weekday: number) {
  const group: TefilaDay = weekday === SHABBAT ? 'שבת' : 'חול'
  return items
    .map(normalizeTefila)
    .filter((item) => item.day === group)
    .flatMap((item) => {
      const { time = '', location } = item
      const at = minutesOf(time)
      const only = item.name.match(ONE_DAY)?.[1]
      if (at === null || (only && WEEKDAYS.indexOf(only) !== weekday)) return []
      return [{ at, name: item.name.replace(ONE_DAY, '').trim(), time, location }]
    })
    .sort((a, b) => a.at - b.at)
}

export function nextUp(
  items: ScheduleItem[],
  zmanim: Zmanim,
  now: Date,
): NextTefila | NextShabbatTime | null {
  const weekday = now.getDay()
  const minute = now.getHours() * 60 + now.getMinutes()

  if (zmanim.yomTovToday || (zmanim.yomTovTomorrow && minute >= NOON)) return null

  const today = tefilotOn(items, weekday).find(
    (t) => t.at >= minute && (weekday !== FRIDAY || t.at < NOON),
  )
  if (today) {
    const { at, ...tefila } = today
    return { kind: 'tefila', ...tefila, inMinutes: at - minute, tomorrow: false }
  }

  if (weekday === FRIDAY || weekday === SHABBAT) {
    const time = weekday === FRIDAY ? zmanim.candlesToday : zmanim.havdalahToday
    const at = minutesOf(time)
    // Without today's real time, silence beats a guess.
    if (!time || at === null) return null
    if (at >= minute) {
      return {
        kind: 'shabbat',
        label: weekday === FRIDAY ? 'הדלקת נרות' : 'צאת שבת',
        time,
        inMinutes: at - minute,
      }
    }
  }

  const first = tefilotOn(items, (weekday + 1) % 7)[0]
  if (!first) return null
  const { at, ...tefila } = first
  return { kind: 'tefila', ...tefila, inMinutes: at + 24 * 60 - minute, tomorrow: true }
}

/** "בעוד 40 דק׳" — only when it is close enough to be useful. */
export function countdown(inMinutes: number): string {
  if (inMinutes === 0) return 'עכשיו'
  if (inMinutes === 1) return 'בעוד דקה'
  return inMinutes <= 90 ? `בעוד ${inMinutes} דק׳` : ''
}
