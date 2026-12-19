# My Monday hours show up on Sunday

**Reported by:** Reni (Operations, Sofia office)
**Where:** Timesheet page

I start early: on Monday 16 November I logged 2 hours from 00:30 to 02:30 (I'm in Sofia).
On my timesheet they show under Sunday 15, in the week before, and my Monday says 0:00.
The same happened on Wednesday: my 00:15 start is under Tuesday.

Payroll uses these totals, so my week looks short and the week before looks like I worked
on a Sunday. Colleagues in the Sydney office say their mornings are a day off too.

Our manager, Max, is in New York, and sees the same wrong days when he opens my timesheet.

There's a failing test reproducing my Wednesday in `src/server/timesheets.test.ts`.
