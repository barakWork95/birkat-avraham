import { describe, expect, it } from 'vitest'
import { countdown, minutesOf, nextUp } from './nextTefila'
import type { ScheduleItem, Zmanim } from '../types/models'

// The production schedule, as of December 2026.
const items = [
  { id: '1', name: 'שחרית (ספרדי)', time: '08:05', day: 'חול' },
  { id: '2', name: 'שחרית (תימני)', time: '06:00', day: 'חול' },
  { id: '3', name: 'ערבית', time: '16:50', day: 'חול', location: 'עזרת נשים' },
  { id: '4', name: 'ערבית', time: '18:00', day: 'חול' },
  { id: '5', name: 'מנחה', time: '14:30', day: 'שבת' },
  { id: '6', name: 'שחרית (שבת)', time: '08:00' },
  { id: '7', name: 'מנחה', time: '16:30', day: 'חול', location: 'עזרת נשים' },
  { id: '8', name: 'שחרית - יום שישי בלבד (ספרדי)', time: '08:20', day: 'חול' },
  { id: '9', name: 'סליחות', time: 'אחרי ערבית', day: 'חול' },
] as ScheduleItem[]

const zmanim = { candlesToday: '', havdalahToday: '' } as Zmanim
const thursday = (h: number, m = 0) => new Date(2026, 11, 31, h, m)
const friday = (h: number, m = 0) => new Date(2027, 0, 1, h, m)
const shabbat = (h: number, m = 0) => new Date(2027, 0, 2, h, m)

describe('nextUp', () => {
  it('gives the next weekday prayer with its place and countdown', () => {
    expect(nextUp(items, zmanim, thursday(15, 50))).toEqual({
      kind: 'tefila',
      name: 'מנחה',
      time: '16:30',
      location: 'עזרת נשים',
      inMinutes: 40,
      tomorrow: false,
    })
    expect(nextUp(items, zmanim, thursday(16, 30))).toMatchObject({ name: 'מנחה', inMinutes: 0 })
  })

  it("rolls over to tomorrow's first prayer", () => {
    expect(nextUp(items, zmanim, thursday(21))).toMatchObject({ time: '06:00', tomorrow: true })
  })

  it('shows a Friday-only prayer on Friday alone, without the note in its name', () => {
    expect(nextUp(items, zmanim, thursday(8, 10))).toMatchObject({ name: 'מנחה' })
    expect(nextUp(items, zmanim, friday(8, 10))).toMatchObject({
      name: 'שחרית (ספרדי)',
      time: '08:20',
    })
  })

  it('gives candle lighting on Friday afternoon, not the weekday mincha', () => {
    const z = { ...zmanim, candlesToday: '16:27' }
    expect(nextUp(items, z, friday(13))).toMatchObject({
      kind: 'shabbat',
      label: 'הדלקת נרות',
      time: '16:27',
    })
    expect(nextUp(items, z, friday(19))).toMatchObject({
      kind: 'tefila',
      time: '08:00',
      tomorrow: true,
    })
  })

  it('gives צאת שבת after the last Shabbat prayer, then Sunday', () => {
    const z = { ...zmanim, havdalahToday: '17:28' }
    expect(nextUp(items, z, shabbat(10))).toMatchObject({
      kind: 'tefila',
      name: 'מנחה',
      time: '14:30',
    })
    expect(nextUp(items, z, shabbat(15))).toMatchObject({ kind: 'shabbat', label: 'צאת שבת' })
    expect(nextUp(items, z, shabbat(19))).toMatchObject({
      kind: 'tefila',
      time: '06:00',
      tomorrow: true,
    })
  })

  it('says nothing when it cannot know: no live Shabbat times, or a Yom Tov', () => {
    expect(nextUp(items, zmanim, friday(13))).toBeNull()
    expect(nextUp(items, { ...zmanim, yomTovToday: true }, thursday(7))).toBeNull()
    expect(nextUp(items, { ...zmanim, yomTovTomorrow: true }, thursday(13))).toBeNull()
    expect(nextUp(items, { ...zmanim, yomTovTomorrow: true }, thursday(7))).toMatchObject({
      time: '08:05',
    })
    expect(nextUp([], zmanim, thursday(7))).toBeNull()
  })
})

describe('helpers', () => {
  it('reads times and ignores text', () => {
    expect(minutesOf('6:05')).toBe(365)
    expect(minutesOf('אחרי ערבית')).toBeNull()
    expect(minutesOf('25:00')).toBeNull()
  })
  it('counts down only when close', () => {
    expect(countdown(0)).toBe('עכשיו')
    expect(countdown(40)).toBe('בעוד 40 דק׳')
    expect(countdown(200)).toBe('')
  })
})
