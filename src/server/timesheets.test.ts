import { describe, expect, it } from 'vitest'
import { createHandler } from './handlers'
import { Store } from './store'

function setup() {
  const store = new Store()
  store.addUser({ id: 'tom', name: 'Tom', role: 'employee', timeZone: 'Europe/London' })
  store.addUser({ id: 'reni', name: 'Reni', role: 'employee', timeZone: 'Europe/Sofia' })
  store.addUser({ id: 'max', name: 'Max', role: 'manager', timeZone: 'America/New_York' })
  return { store, handle: createHandler(store) }
}

const dayMinutes = (body: unknown) =>
  Object.fromEntries((body as { days: { date: string; minutes: number }[] }).days.map((day) => [day.date, day.minutes]))

describe('GET /api/timesheets/:userId', () => {
  it('adds up each day of the week, Monday to Sunday', () => {
    const { store, handle } = setup()
    store.addEntry({ userId: 'tom', startedAt: '2026-11-16T09:00:00Z', minutes: 120, note: 'Inventory' })
    store.addEntry({ userId: 'tom', startedAt: '2026-11-16T14:00:00Z', minutes: 60, note: 'Calls' })
    store.addEntry({ userId: 'tom', startedAt: '2026-11-20T09:00:00Z', minutes: 30, note: 'Review' })
    const response = handle({ method: 'GET', url: '/api/timesheets/tom?week=2026-W47', userId: 'tom' })
    expect(response.status).toBe(200)
    const days = dayMinutes(response.body)
    expect(Object.keys(days)).toEqual([
      '2026-11-16',
      '2026-11-17',
      '2026-11-18',
      '2026-11-19',
      '2026-11-20',
      '2026-11-21',
      '2026-11-22'
    ])
    expect(days['2026-11-16']).toBe(180)
    expect(days['2026-11-20']).toBe(30)
    expect((response.body as { totalMinutes: number }).totalMinutes).toBe(210)
  })

  it("shows employees only their own, and managers anyone's", () => {
    const { handle } = setup()
    expect(handle({ method: 'GET', url: '/api/timesheets/reni?week=2026-W47', userId: 'tom' }).status).toBe(404)
    expect(handle({ method: 'GET', url: '/api/timesheets/reni?week=2026-W47', userId: 'max' }).status).toBe(200)
  })

  it('refuses a week it can’t read', () => {
    const { handle } = setup()
    expect(handle({ method: 'GET', url: '/api/timesheets/tom?week=47', userId: 'tom' }).status).toBe(400)
  })

  // The bug report: Reni, in Sofia, started at 00:15 on Wednesday 18 November
  it('counts an entry on the day it starts where the employee lives', () => {
    const { store, handle } = setup()
    store.addEntry({ userId: 'reni', startedAt: '2026-11-17T22:15:00Z', minutes: 90, note: 'Night shift handover' })
    const days = dayMinutes(handle({ method: 'GET', url: '/api/timesheets/reni?week=2026-W47', userId: 'reni' }).body)
    expect(days['2026-11-18']).toBe(90)
    expect(days['2026-11-17']).toBe(0)
  })

  // Reni's Monday 16 November, 00:30 to 02:30 in Sofia: Sunday night in UTC, the week before
  it('counts an early Monday in its own week, not the Sunday before', () => {
    const { store, handle } = setup()
    store.addEntry({ userId: 'reni', startedAt: '2026-11-15T22:30:00Z', minutes: 120, note: 'Early start' })
    const thisWeek = handle({ method: 'GET', url: '/api/timesheets/reni?week=2026-W47', userId: 'reni' }).body
    expect(dayMinutes(thisWeek)['2026-11-16']).toBe(120)
    expect((thisWeek as { totalMinutes: number }).totalMinutes).toBe(120)
    const lastWeek = handle({ method: 'GET', url: '/api/timesheets/reni?week=2026-W46', userId: 'reni' }).body
    expect((lastWeek as { totalMinutes: number }).totalMinutes).toBe(0)
  })

  it("uses the employee's time zone, not the manager's", () => {
    const { store, handle } = setup()
    store.addEntry({ userId: 'reni', startedAt: '2026-11-17T22:15:00Z', minutes: 90, note: 'Night shift handover' })
    const days = dayMinutes(handle({ method: 'GET', url: '/api/timesheets/reni?week=2026-W47', userId: 'max' }).body)
    expect(days['2026-11-18']).toBe(90)
  })

  it('counts a Sydney morning on its own day', () => {
    const { store, handle } = setup()
    store.addUser({ id: 'ava', name: 'Ava', role: 'employee', timeZone: 'Australia/Sydney' })
    // 08:00 on Friday 20 November in Sydney (UTC+11)
    store.addEntry({ userId: 'ava', startedAt: '2026-11-19T21:00:00Z', minutes: 60, note: 'Stand-up' })
    const days = dayMinutes(handle({ method: 'GET', url: '/api/timesheets/ava?week=2026-W47', userId: 'ava' }).body)
    expect(days['2026-11-20']).toBe(60)
    expect(days['2026-11-19']).toBe(0)
  })

  // Sofia moves its clocks back on Sunday 25 October 2026 (UTC+3 to UTC+2), so 21:30 UTC is
  // 00:30 the next day before the change and 23:30 the same day after it
  it('keeps the days right across a clock change', () => {
    const { store, handle } = setup()
    store.addEntry({ userId: 'reni', startedAt: '2026-10-18T21:30:00Z', minutes: 45, note: 'Before the change' })
    store.addEntry({ userId: 'reni', startedAt: '2026-10-25T21:30:00Z', minutes: 30, note: 'After the change' })
    const days = dayMinutes(handle({ method: 'GET', url: '/api/timesheets/reni?week=2026-W43', userId: 'reni' }).body)
    expect(days['2026-10-19']).toBe(45)
    expect(days['2026-10-25']).toBe(30)
    const nextWeek = handle({ method: 'GET', url: '/api/timesheets/reni?week=2026-W44', userId: 'reni' }).body
    expect((nextWeek as { totalMinutes: number }).totalMinutes).toBe(0)
  })
})
