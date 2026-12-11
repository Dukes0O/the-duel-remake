# WATCHER-IDLE-LAPTOP

Status: ready to merge

Kyle, 10 December 2026: when the laptop is free before the next booking, the Director sees it and decides whether to move bookings earlier.

- `tools/watcher-checks.mjs` `idleGap(state, {now, director, sessions})`: when no turn is held, no closed window is open, and the next approved booking starts
  20 minutes or more away, it returns one report for the Director: the free minutes, the time of the next booking, and the next four bookings in order with
  seat, job, time, length, `alone` and `browser`, each marked "could move up" when it fits before every closed window and its seat has a known session.
  The key is the booking the gap ends at, so one gap is reported once. The Watcher moves nothing: the Director runs `laptop-turn.mjs approve <n> <HH:MM>`,
  and `bookingWakes` already follows the new time (its key carries the time).
- `tools/test-watcher-checks.mjs` grows to 34 checks: a 45 minute gap is reported; movable and unmovable bookings are marked; the same gap is the same key;
  under 20 minutes, a held turn, no booking and an open closed window report nothing; a booking that would run into a closed window is not movable; a moved
  booking's wake-up follows its new time.

**Outside the repository** (`~/.claude/scheduled-tasks/duel-alarm-clock/line-watch.mjs`): three lines in the block added for WATCHER-WAKE-BOOKINGS call
`checks.idleGap` and `tell` its report. Nothing runs until this is in the integration folder; the Watcher's next real run after the merge is the proof.
