# Notes

> **Status:** the code changes below were reverted on 18 December 2026, so they can be
> reapplied and reviewed step by step. The code is back to its original state, with the one
> original failing test. The observations and planned fixes below still stand.

## The bug

Reni (Sofia) reported that her early-morning hours showed up on the wrong day: her Monday
16 November, 00:30–02:30, appeared under Sunday 15 in the week before, and her Wednesday
00:15 start appeared under Tuesday. Sydney colleagues saw their mornings a day off too, and
Max (manager, New York) saw the same wrong days on her timesheet. Payroll uses these totals.

The README's rule is that a timesheet day is a day in the employee's own time zone
(`User.timeZone`), and an entry counts on the day it starts.

## Observations

- `src/server/weeks.ts` did everything in UTC:
  - `weekRange` ran from Monday 00:00 UTC to the next Monday 00:00 UTC, so an entry before
    local midnight-in-UTC on a Monday was cut out of the week entirely (Reni's Monday fell
    into the previous week).
  - `dayOf` took the UTC date of an instant, so in Sofia (UTC+2/+3) anything before
    02:00–03:00 local time landed on the previous day; in Sydney (UTC+10/+11) anything
    before 10:00–11:00.
- `src/server/timesheets.ts` used both, and never looked at the owner's `timeZone`.
- `src/web/format.ts` → `formatTime` showed start times in the browser's time zone. Even with
  the days fixed, Max in New York would have seen Reni's 00:30 Monday start listed as 17:30
  under Monday. The page had no way to know the owner's time zone: `Timesheet` didn't carry it.
- `formatDay` was fine: it formats a plain YYYY-MM-DD date and pins `timeZone: 'UTC'` only to
  avoid shifting it.
- The existing failing test (`counts an entry on the day it starts where the employee lives`)
  reproduced the Wednesday case: expected 90 minutes on 2026-11-18, got 0.
- A fixed UTC offset per zone would not be enough: Sofia moves from UTC+3 to UTC+2 on Sunday
  25 October 2026, so the conversion has to go through the IANA time zone (`Intl`).

## Changes and fixes

- `src/server/weeks.ts`
  - `dayOf(instant, timeZone)` now returns the local date (YYYY-MM-DD) in the given IANA time
    zone, using `Intl.DateTimeFormat('en-CA', { timeZone, ... }).formatToParts`.
  - Removed `weekRange`. Instead of computing the week's boundaries as instants, an entry is
    in the week when its local date is one of the week's seven days (`daysOf`). This avoids
    working out local midnight as an instant and stays right across clock changes.
- `src/server/timesheets.ts`
  - `getTimesheet` computes each entry's day in the owner's time zone (`owner.timeZone`),
    whoever is viewing, keeps the entries whose day is in the week, and groups them by it.
  - The response now includes the owner's `timeZone`.
- `src/shared/types.ts`
  - `Timesheet` gained `timeZone: string` (the owner's IANA time zone).
- `src/web/format.ts`
  - `formatTime(instant, timeZone)` shows the start time in the given time zone.
- `src/web/TimesheetPage.tsx`
  - Passes `timesheet.timeZone` to `formatTime`, so times match the days they're listed under.

## Tests added

- `src/server/timesheets.test.ts`
  - Reni's early Monday (2026-11-15T22:30Z = Mon 16 Nov 00:30 Sofia) counts on Monday in
    W47, and W46 shows nothing.
  - A manager in New York sees Reni's Wednesday on Wednesday (the employee's zone, not the
    viewer's).
  - A Sydney morning (2026-11-19T21:00Z = Fri 20 Nov 08:00) counts on Friday.
  - Across Sofia's clock change: 21:30 UTC is Monday 00:30 before the change (18→19 Oct) and
    Sunday 23:30 after it (25 Oct); both land in W43 on the right days, and W44 stays empty.
- `src/web/TimesheetPage.test.tsx`
  - A manager opening Reni's week sees her 2:00 under Mon 16 Nov, listed as
    "00:30 2:00 Early start".

## Verification

- `npm test`: 11 tests pass (8 server, 3 page), including the originally failing one.
- `npm run typecheck`: clean.
- Run on a copy of the project with a fresh `npm ci` (Linux), since the project's
  `node_modules` holds macOS builds.

## Corrections made along the way

- The first version of the clock-change test asked for W44, but Sunday 25 October 2026 is in
  W43 (W44 starts Monday 26 October). The test was wrong, not the code; it now checks W43 for
  both entries and that W44 is empty.
