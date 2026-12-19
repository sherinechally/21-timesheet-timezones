import { useEffect, useState } from 'react'
import type { Timesheet, User } from '../shared/types'
import { getMe, getPeople, getTimesheet } from './api'
import { formatDay, formatMinutes, formatTime } from './format'

// One person's week, day by day: the signed-in user's own, or, for managers, anyone's.
// `week` is the ISO week to open (e.g. 2026-W47).
export function TimesheetPage({ week }: { week: string }) {
  const [me, setMe] = useState<User | null>(null)
  const [people, setPeople] = useState<User[]>([])
  const [personId, setPersonId] = useState<string | null>(null)
  const [timesheet, setTimesheet] = useState<Timesheet | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getMe()
      .then(async (user) => {
        setMe(user)
        setPersonId(user.id)
        if (user.role === 'manager') setPeople(await getPeople())
      })
      .catch(() => setError('Your timesheet could not be loaded. Reload the page.'))
  }, [])

  useEffect(() => {
    if (!personId) return
    // An answer for a person or week no longer shown is dropped
    let current = true
    setTimesheet(null)
    setError(null)
    getTimesheet(personId, week)
      .then((loaded) => current && setTimesheet(loaded))
      .catch(() => current && setError('This timesheet could not be loaded. Try again.'))
    return () => {
      current = false
    }
  }, [personId, week])

  if (!me) return <p>{error ?? 'Loading…'}</p>

  return (
    <main>
      <h1>Timesheet, {week}</h1>
      {people.length > 0 && (
        <label>
          Person{' '}
          <select value={personId ?? ''} onChange={(event) => setPersonId(event.target.value)}>
            {people.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      {timesheet && (
        <>
          <p>Week total: {formatMinutes(timesheet.totalMinutes)}</p>
          {timesheet.days.map((day) => (
            <section key={day.date} aria-label={formatDay(day.date)}>
              <h2>
                {formatDay(day.date)}: {formatMinutes(day.minutes)}
              </h2>
              <ul>
                {day.entries.map((entry) => (
                  <li key={entry.id}>
                    {formatTime(entry.startedAt, timesheet.timeZone)} {formatMinutes(entry.minutes)} {entry.note}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </main>
  )
}
