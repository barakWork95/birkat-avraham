import { describe, expect, it } from 'vitest'
import { shabbatTime } from './shabbatTimes'

// Hebcal's visible sunsets for Tel Aviv.
const sunsets = {
  '2027-01-01': '2027-01-01T16:47:48+02:00',
  '2027-01-02': '2027-01-02T16:48:32+02:00',
}

describe('shabbatTime', () => {
  it('lights candles 20 minutes before the visible sunset', () => {
    const item = { category: 'candles', date: '2027-01-01T16:27:00+02:00' }
    expect(shabbatTime(item, sunsets)).toBe('16:28')
  })

  it('ends Shabbat 30 minutes after it, plus the extra minute', () => {
    const item = { category: 'havdalah', date: '2027-01-02T17:28:00+02:00' }
    expect(shabbatTime(item, sunsets)).toBe('17:20')
  })

  it('never lights before nightfall when a chag follows Shabbat', () => {
    const item = { category: 'candles', date: '2027-01-02T17:28:00+02:00' }
    expect(shabbatTime(item, sunsets)).toBe('17:20')
  })

  it("falls back to Hebcal's own time without that day's sunset", () => {
    const item = { category: 'havdalah', date: '2027-01-09T17:33:00+02:00' }
    expect(shabbatTime(item, sunsets)).toBe('17:33')
    expect(shabbatTime(undefined, sunsets)).toBe('')
  })
})
