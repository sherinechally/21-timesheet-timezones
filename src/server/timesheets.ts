import type { Timesheet, User } from '../shared/types'
import { HttpError } from './errors'
import type { Store } from './store'
import { dayOf, daysOf } from './weeks'

export function requireUser(store: Store, userId: string | undefined): User {
  const user = userId ? store.users.get(userId) : undefined
  if (!user) throw new HttpError(403, 'Sign in first')
  return user
}

// Employees see their own timesheet; managers see everyone's
export function requireTimesheetOf(store: Store, viewer: User, userId: string) {
  const owner = store.users.get(userId)
  if (!owner || (viewer.role !== 'manager' && viewer.id !== owner.id)) {
    throw new HttpError(404, 'No such person')
  }
  return owner
}

// A week of someone's time, day by day. An entry counts on the day it starts, in the
// owner's time zone: payroll pays by the employee's own days, whoever is looking.
export function getTimesheet(store: Store, viewer: User, userId: string, week: string): Timesheet {
  const owner = requireTimesheetOf(store, viewer, userId)
  const dates = daysOf(week)
  const entries = store.entries
    .filter((entry) => entry.userId === owner.id)
    .map((entry) => ({ entry, date: dayOf(entry.startedAt, owner.timeZone) }))
    .filter(({ date }) => dates.includes(date))
    .sort((a, b) => a.entry.startedAt.localeCompare(b.entry.startedAt))
  const days = dates.map((date) => {
    const ofDay = entries.filter((e) => e.date === date).map((e) => e.entry)
    return { date, minutes: ofDay.reduce((sum, entry) => sum + entry.minutes, 0), entries: ofDay }
  })
  // use the owner's time zone for the timesheet
  return {
    userId: owner.id,
    week,
    timeZone: owner.timeZone,
    days,
    totalMinutes: days.reduce((sum, day) => sum + day.minutes, 0)
  }
}
