import { HttpError } from './errors'

const DAY_MS = 24 * 60 * 60 * 1000

// The ISO week's Monday, as a date (YYYY-MM-DD). Week 1 is the one with the year's first
// Thursday.
export function mondayOf(week: string) {
  const match = /^(\d{4})-W(\d{2})$/.exec(week)
  if (!match) throw new HttpError(400, 'A week looks like 2026-W47')
  const [year, number] = [Number(match[1]), Number(match[2])]
  const jan4 = Date.UTC(year, 0, 4)
  const jan4Weekday = (new Date(jan4).getUTCDay() + 6) % 7
  const monday = jan4 - jan4Weekday * DAY_MS + (number - 1) * 7 * DAY_MS
  return new Date(monday).toISOString().slice(0, 10)
}

// The week's seven days, Monday to Sunday
export function daysOf(week: string) {
  const monday = Date.parse(`${mondayOf(week)}T00:00:00Z`)
  return Array.from({ length: 7 }, (_, i) => new Date(monday + i * DAY_MS).toISOString().slice(0, 10))
}

// The day an instant falls on where someone lives (`timeZone` is an IANA name), as YYYY-MM-DD
export function dayOf(instant: string, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date(instant))
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return `${part('year')}-${part('month')}-${part('day')}`
}
