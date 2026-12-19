import { HttpError } from './errors'
import type { Store } from './store'
import { getTimesheet, requireUser } from './timesheets'

export type ApiRequest = {
  method: string
  // Path with its query string, e.g. /api/timesheets/reni?week=2026-W47
  url: string
  // Set by the authentication middleware from the session; missing when signed out
  userId?: string
}

export type ApiResponse = { status: number; body: unknown }

// The API's routes. Each one parses the request, calls a rule and shapes the response.
export function createHandler(store: Store) {
  return function handle(request: ApiRequest): ApiResponse {
    try {
      const url = new URL(request.url, 'http://api.local')
      const user = requireUser(store, request.userId)
      const timesheet = url.pathname.match(/^\/api\/timesheets\/([^/]+)$/)

      if (request.method === 'GET' && url.pathname === '/api/me') {
        return { status: 200, body: user }
      }
      if (request.method === 'GET' && url.pathname === '/api/people') {
        if (user.role !== 'manager') throw new HttpError(403, 'Only managers see everyone')
        return { status: 200, body: [...store.users.values()] }
      }
      if (request.method === 'GET' && timesheet) {
        const week = url.searchParams.get('week') ?? ''
        return { status: 200, body: getTimesheet(store, user, decodeURIComponent(timesheet[1] ?? ''), week) }
      }
      return { status: 404, body: { error: 'Not found' } }
    } catch (error) {
      if (error instanceof HttpError) return { status: error.status, body: { error: error.message } }
      throw error
    }
  }
}
