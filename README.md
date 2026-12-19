# Timesheets

A small timesheet app: people log the time they work, and managers look at anyone's week.
A Node API (`src/server/`) and the React page that uses it (`src/web/`), sharing their types
(`src/shared/`). Everything is in memory; the HTTP server and the database aren't part of
this repository.

How to run (Node 22.22.2+, or 24.15+): `npm install`, then `npm test` and `npm run typecheck`

## How time is counted

- Payroll pays by the employee's own days: a timesheet day is a day where the employee
  lives, in the time zone of their profile (`User.timeZone`).
- Weeks are ISO weeks, Monday to Sunday (`2026-W47`).
- An entry counts on the day it starts.
- Times are stored and sent in UTC (`startedAt`, ISO 8601 with `Z`).

## Files

| File | What it holds |
| --- | --- |
| `src/shared/types.ts` | Users, time entries and timesheets, as the API sends them |
| `src/server/store.ts` | The in-memory data |
| `src/server/weeks.ts` | ISO weeks and their days |
| `src/server/timesheets.ts` | Who sees whose timesheet, and a week of it |
| `src/server/handlers.ts` | The API routes |
| `src/web/api.ts` | The page's client for the API |
| `src/web/TimesheetPage.tsx` | The week of one person's time, day by day |
| `src/web/format.ts` | Days and durations as the page shows them |
| `src/test-server.ts` | Routes the page's `fetch` calls to the handlers, for tests |

## The API

| Route | What it does |
| --- | --- |
| `GET /api/me` | The signed-in user |
| `GET /api/people` | Everyone, for managers |
| `GET /api/timesheets/:userId?week=2026-W47` | A week of someone's time, day by day: the employee's own, or anyone's for managers |
