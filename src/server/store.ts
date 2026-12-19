import type { TimeEntry, User } from '../shared/types'

export class Store {
  readonly users = new Map<string, User>()
  readonly entries: TimeEntry[] = []
  private nextId = 1

  addUser(user: User) {
    this.users.set(user.id, user)
    return user
  }

  addEntry(entry: Omit<TimeEntry, 'id'>) {
    const stored = { ...entry, id: `t_${this.nextId++}` }
    this.entries.push(stored)
    return stored
  }
}
