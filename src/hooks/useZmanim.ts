import { useEffect, useState } from 'react'
import { zmanimData } from '../data/mockData'
import { shabbatTime } from '../lib/shabbatTimes'
import type { Zmanim } from '../types/models'

/**
 * useZmanim — Hebrew date, weekly parasha, Shabbat times & daf yomi.
 *
 * Live source: Hebcal (free, no API key). We fetch four things and map them
 * into the same Zmanim shape:
 *   - Shabbat days + parasha   → /shabbat   (which days have candles/havdalah)
 *   - Visible sunset           → /zmanim    (sets their times, see lib/shabbatTimes)
 *   - Today's Hebrew date      → /converter (Gregorian → Hebrew)
 *   - Daf yomi + Yom Tov       → /hebcal    (today and tomorrow)
 *
 * Resilience: results are cached in localStorage for the day, and any network
 * failure falls back to the static `zmanimData` so the ribbon never breaks.
 */

// GeoNames id for Tel Aviv: the horizon the institution goes by.
const TEL_AVIV_GEONAMEID = 293397
// Bump the suffix when the cached shape changes.
const CACHE_KEY = 'ba:zmanim:3'

const fallback = zmanimData as Zmanim

const pad = (n: number) => String(n).padStart(2, '0')
const dateISO = (offsetDays = 0) => {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
// Hebcal Hebrew strings arrive with nikud; strip it to match the site's style.
const stripNikud = (s: string | undefined) => (s || '').replace(/[֑-ׇ]/g, '').trim()

async function fetchZmanim(): Promise<Zmanim> {
  const [shabbat, converter, learning, sun] = await Promise.all([
    fetch(
      `https://www.hebcal.com/shabbat?cfg=json&geonameid=${TEL_AVIV_GEONAMEID}&lg=he&b=18&M=on`,
    ).then((r) => r.json()),
    fetch(`https://www.hebcal.com/converter?cfg=json&date=${dateISO()}&g2h=1&strict=1`).then((r) =>
      r.json(),
    ),
    fetch(
      `https://www.hebcal.com/hebcal?cfg=json&v=1&maj=on&min=off&mod=off&nx=off&ss=off&mf=off&c=off&i=on&F=on&lg=he&start=${dateISO()}&end=${dateISO(1)}`,
    )
      .then((r) => r.json())
      .catch(() => null),
    // ue=on allows for elevation, which is what makes it the visible sunset.
    fetch(
      `https://www.hebcal.com/zmanim?cfg=json&geonameid=${TEL_AVIV_GEONAMEID}&ue=on&sec=1&start=${dateISO(-1)}&end=${dateISO(9)}`,
    )
      .then((r) => r.json())
      .catch(() => null),
  ])

  const items: any[] = shabbat?.items || []
  const candles = items.find((i) => i.category === 'candles')
  const havdalah = items.find((i) => i.category === 'havdalah')
  const sunsets: Record<string, string> = sun?.times?.sunset || {}
  const parasha = items.find((i) => i.category === 'parashat')
  const calendar: any[] = learning?.items || []
  const daf = calendar.find((i) => i.category === 'dafyomi' && i.date === dateISO())
  const isYomTov = (date: string) => calendar.some((i) => i.yomtov && i.date === date)
  // A week with a chag in it has several of each, so look for today's own.
  const timeToday = (category: string) =>
    shabbatTime(
      items.find((i) => i.category === category && i.date?.startsWith(dateISO())),
      sunsets,
    )

  return {
    hebrewDate: stripNikud(converter?.hebrew) || fallback.hebrewDate,
    gregorianDate: new Date().toLocaleDateString('he-IL', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }),
    parasha: stripNikud(parasha?.hebrew) || fallback.parasha,
    city: 'תל אביב',
    candleLighting: shabbatTime(candles, sunsets) || fallback.candleLighting,
    havdalah: shabbatTime(havdalah, sunsets) || fallback.havdalah,
    dafYomi: stripNikud(daf?.hebrew) || fallback.dafYomi,
    candlesToday: timeToday('candles'),
    havdalahToday: timeToday('havdalah'),
    yomTovToday: isYomTov(dateISO()),
    yomTovTomorrow: isYomTov(dateISO(1)),
  }
}

export function useZmanim() {
  const [zmanim, setZmanim] = useState<Zmanim>(fallback)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true

    // Serve today's cached result instantly if we already fetched it today.
    try {
      const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null')
      if (cached?.date === dateISO() && cached.data) {
        setZmanim(cached.data)
        setLoading(false)
        return
      }
    } catch {
      /* ignore cache read errors */
    }

    fetchZmanim()
      .then((data) => {
        if (!alive) return
        setZmanim(data)
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify({ date: dateISO(), data }))
        } catch {
          /* ignore quota errors */
        }
      })
      .catch(() => {
        /* keep the static fallback already in state */
      })
      .finally(() => alive && setLoading(false))

    return () => {
      alive = false
    }
  }, [])

  return { zmanim, loading }
}
