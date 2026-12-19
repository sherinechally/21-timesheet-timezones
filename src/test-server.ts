import { vi } from 'vitest'
import { createHandler } from './server/handlers'
import type { Store } from './server/store'

// Sends the page's fetch calls to the real handlers, as the signed-in user, the way the HTTP
// server does in production. Returns every request made, to check what the page asked for.
export function installTestServer(store: Store, userId: string) {
  const handle = createHandler(store)
  const requests: string[] = []
  vi.stubGlobal('fetch', async (input: string, init: RequestInit = {}) => {
    requests.push(input)
    const response = handle({ method: init.method ?? 'GET', url: input, userId })
    return new Response(JSON.stringify(response.body), {
      status: response.status,
      headers: { 'content-type': 'application/json' }
    })
  })
  return { requests }
}
