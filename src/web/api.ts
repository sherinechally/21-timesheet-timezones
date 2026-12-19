import type { Timesheet, User } from '../shared/types'

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message)
  }
}

async function call<T>(path: string): Promise<T> {
  const response = await fetch(path)
  const body = await response.json()
  if (!response.ok) throw new ApiError(response.status, body?.error ?? 'Something went wrong')
  return body as T
}

export const getMe = () => call<User>('/api/me')

export const getPeople = () => call<User[]>('/api/people')

export const getTimesheet = (userId: string, week: string) =>
  call<Timesheet>(`/api/timesheets/${encodeURIComponent(userId)}?week=${encodeURIComponent(week)}`)
