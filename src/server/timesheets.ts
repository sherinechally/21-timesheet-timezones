import type { Timesheet, User } from '../shared/types'
import { HttpError } from './errors'
import type { Store } from './store'
import { dayOf, daysOf, weekRange } from './weeks'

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

// A week of someone's time, day by day. An entry counts on the day it starts.
export function getTimesheet(store: Store, viewer: User, userId: string, week: string): Timesheet {
  const owner = requireTimesheetOf(store, viewer, userId)
  const { start, end } = weekRange(week)
  const entries = store.entries
    .filter((entry) => entry.userId === owner.id)
    .filter((entry) => {
      const at = new Date(entry.startedAt)
      return at >= start && at < end
    })
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
  const days = daysOf(week).map((date) => {
    const ofDay = entries.filter((entry) => dayOf(entry.startedAt) === date)
    return { date, minutes: ofDay.reduce((sum, entry) => sum + entry.minutes, 0), entries: ofDay }
  })
  return {
    userId: owner.id,
    week,
    days,
    totalMinutes: days.reduce((sum, day) => sum + day.minutes, 0)
  }
}
