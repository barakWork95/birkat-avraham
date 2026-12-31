/**
 * Shabbat and chag times by the "אור החיים" calendar's method, on the Tel Aviv
 * horizon: candle lighting 20 minutes before the visible sunset, and the end of
 * Shabbat 30 minutes after it plus one minute kept as a stringency.
 */
const CANDLES_BEFORE = 20
const ENDS_AFTER = 30 + 1

/** Minutes after midnight in an ISO time, to the nearest minute. */
function minuteOfDay(iso: string): number | null {
  const m = iso.match(/T(\d{2}):(\d{2})(?::(\d{2}))?/)
  return m ? Math.round(Number(m[1]) * 60 + Number(m[2]) + Number(m[3] ?? 0) / 60) : null
}

const clock = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`

/**
 * The time to show for one of Hebcal's candle/havdalah items. Hebcal decides
 * which days have one; `sunsets` (visible, by date) sets the hour. Without that
 * day's sunset it returns Hebcal's own time.
 */
export function shabbatTime(
  item: { category: string; date?: string } | undefined,
  sunsets: Record<string, string>,
): string {
  const date = item?.date ?? ''
  const given = minuteOfDay(date)
  if (!item || given === null) return ''
  const sunset = minuteOfDay(sunsets[date.slice(0, 10)] ?? '')
  if (sunset === null) return clock(given)
  // Candles for a chag that follows Shabbat or another chag wait for nightfall.
  const afterNightfall = item.category === 'havdalah' || given > sunset
  return clock(afterNightfall ? sunset + ENDS_AFTER : sunset - CANDLES_BEFORE)
}
