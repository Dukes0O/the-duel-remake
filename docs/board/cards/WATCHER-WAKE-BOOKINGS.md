# WATCHER-WAKE-BOOKINGS

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 10 December 2026: bookings lapse because the booked session is asleep when its time comes (the play-tester's
booking 37 at 22:15; the clear-out line's booking 22 at 16:30). A session only acts when something wakes it, and nothing
wakes it for a booking. This belongs in code.

1. `laptop-turn.mjs assign` and `approve` record which session holds a booking: an optional `--session <id>`, and
   otherwise the session id the Watcher's `lines.json` gives for the seat's line (a small seat-to-line table, for
   example `play-tester` to "Play-tester", `claude-day3-burn` to "Clear-out", `claude-tools` to "Tools and saves",
   `integrator` to Tamsin).
2. On every run, `line-watch.mjs` reads the schedule. For each booking that starts within the next 35 minutes, whose
   seat holds no turn and has no `wait --booking` running, it messages that session once: "Booking N starts at HH:MM:
   run `node tools/laptop-turn.mjs wait <seat> --booking N` in the background now, and start your job when it grants."
   Because `wait` blocks until the booking's time, an early wake costs nothing.
3. A booking that lapses unused is reported to the Director once, with the seat and the session.

The Watcher still builds nothing; it only sends the wake. Checks: `test-laptop-turn` for the new session field and the
seat table, a `line-watch` test for a booking inside and outside the 35 minutes, a seat already waiting, and a lapsed
booking; the board and hygiene suites.
