# WATCHER-IDLE-LAPTOP

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 10 December 2026: when the laptop is free before the next booking, the Director should see it and decide whether
to move bookings earlier; the Watcher then carries out the schedule as it stands.

On each run, `line-watch.mjs` (through `tools/watcher-checks.mjs`) reports to the Director, once per gap, when the
laptop holds no turn, no booking is running, and the next booking starts 20 minutes or more from now. The report names
the free time, the next bookings in order with their seats, and which could move up (the laptop limits allow it, and its
session is idle). The Watcher moves nothing: the Director moves bookings with `laptop-turn.mjs approve <n> <HH:MM>`,
and the Watcher's wake-up for a moved booking follows the new time.

Checks: `test-watcher-checks` for a gap reported once, no report when the gap is under 20 minutes or a turn is held,
and a moved booking's wake-up following its new time; the board and hygiene suites.
