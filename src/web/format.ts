// A day (YYYY-MM-DD) as the page heads its column: "Mon 16 Nov"
export function formatDay(date: string) {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC'
  }).format(new Date(`${date}T00:00:00Z`))
}

// Minutes as hours and minutes: 135 → "2:15"
export function formatMinutes(minutes: number) {
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`
}

// When an entry started, as the page lists it, in the timesheet owner's time zone: "00:30"
export function formatTime(instant: string, timeZone: string) {
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone }).format(new Date(instant))
}
