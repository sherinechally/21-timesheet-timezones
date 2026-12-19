import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Store } from '../server/store'
import { installTestServer } from '../test-server'
import { TimesheetPage } from './TimesheetPage'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function setup(userId: string) {
  const store = new Store()
  store.addUser({ id: 'tom', name: 'Tom Hardy', role: 'employee', timeZone: 'Europe/London' })
  store.addUser({ id: 'max', name: 'Max Planck', role: 'manager', timeZone: 'America/New_York' })
  store.addEntry({ userId: 'tom', startedAt: '2026-11-17T09:00:00Z', minutes: 135, note: 'Stock count' })
  installTestServer(store, userId)
  return store
}

describe('TimesheetPage', () => {
  it('shows the week day by day, with the total', async () => {
    setup('tom')
    render(<TimesheetPage week="2026-W47" />)
    const tuesday = await screen.findByRole('region', { name: 'Tue 17 Nov' })
    expect(within(tuesday).getByText(/Stock count/)).toBeTruthy()
    expect(within(tuesday).getByRole('heading').textContent).toBe('Tue 17 Nov: 2:15')
    expect(screen.getByText('Week total: 2:15')).toBeTruthy()
  })

  it("lets a manager open someone else's week", async () => {
    setup('max')
    render(<TimesheetPage week="2026-W47" />)
    await userEvent.selectOptions(await screen.findByRole('combobox'), 'tom')
    expect(await screen.findByText('Week total: 2:15')).toBeTruthy()
  })
})
