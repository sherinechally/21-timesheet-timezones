// What the API sends and the page reads

export type Role = 'employee' | 'manager'

// `timeZone` is an IANA name, e.g. "Europe/Sofia": where the employee lives and is paid
export type User = { id: string; name: string; role: Role; timeZone: string }

export type TimeEntry = {
  id: string
  userId: string
  // When it started, in UTC (ISO 8601 with Z)
  startedAt: string
  minutes: number
  note: string
}

// A day of a timesheet: `date` is YYYY-MM-DD
export type TimesheetDay = { date: string; minutes: number; entries: TimeEntry[] }

export type Timesheet = {
  userId: string
  // ISO week, e.g. 2026-W47
  week: string
  // The owner's time zone (IANA name): the days are theirs, and so are the times shown
  timeZone: string
  // Monday to Sunday
  days: TimesheetDay[]
  totalMinutes: number
}
